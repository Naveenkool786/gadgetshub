import Phaser from 'phaser';
import { playSfx } from '../../audio/sfx';
import type { LevelConfig } from '../../data/levels';
import type { Cell, ClearStep, Effect, FallStep, PlacedTile, ShuffleStep, Tile, UpgradeStep } from '../logic/Board';
import { LevelSession, type PlayedStep, type SessionSnapshot } from '../logic/LevelSession';
import type { GameBus } from '../events';
import { createBoardTextures, tileTextureKey, wrapTextureKey } from '../textures';

export const CELL = 80;
export const BOARD_PAD = 16;

export interface Match3SceneData {
  level: LevelConfig;
  bus: GameBus;
}

const SWAP_MS = 150;
const POP_MS = 180;
const FALL_MS_PER_ROW = 65;
const HINT_DELAY_MS = 5000;
const TILE_FILL = 0.92;

/**
 * Renders a LevelSession and turns pointer input into swaps. All rules live
 * in the pure engine (Board/LevelSession); this scene replays the steps it
 * returns as animations and reports progress via the GameBus.
 */
export class Match3Scene extends Phaser.Scene {
  private level!: LevelConfig;
  private bus!: GameBus;
  private session!: LevelSession;
  private sprites = new Map<number, Phaser.GameObjects.Image>();
  private wrapSprites: (Phaser.GameObjects.Image | null)[][] = [];
  private selection!: Phaser.GameObjects.Graphics;
  private sparks!: Phaser.GameObjects.Particles.ParticleEmitter;
  private fx!: Phaser.GameObjects.Graphics;
  private last!: SessionSnapshot;

  private busy = false;
  private ended = false;
  private selected: Cell | null = null;
  private dragStart: { cell: Cell; x: number; y: number } | null = null;
  private hintTimer?: Phaser.Time.TimerEvent;
  private hintTweens: Phaser.Tweens.Tween[] = [];

  constructor() {
    super('Match3');
  }

  init(data: Match3SceneData): void {
    this.level = data.level;
    this.bus = data.bus;
    this.busy = false;
    this.ended = false;
    this.selected = null;
    this.dragStart = null;
    this.sprites = new Map();
  }

  create(): void {
    createBoardTextures(this, this.level.colors);
    this.session = new LevelSession(this.level);

    this.drawBoardBackground();
    this.buildWraps();
    this.fx = this.add.graphics().setDepth(15);
    this.selection = this.add.graphics().setDepth(12);
    this.sparks = this.add
      .particles(0, 0, 'spark', {
        speed: { min: 80, max: 280 },
        scale: { start: 0.9, end: 0 },
        lifespan: 480,
        blendMode: 'ADD',
        emitting: false,
      })
      .setDepth(20);

    this.buildSprites(this.session.board.allTiles(), true);

    this.input.on('pointerdown', this.onPointerDown, this);
    this.input.on('pointermove', this.onPointerMove, this);
    this.input.on('pointerup', this.onPointerUp, this);

    this.last = this.session.snapshot();
    this.bus.emit('state', this.last);
    this.scheduleHint();

    // Dev-only hook for automated browser tests; stripped from production builds.
    if (import.meta.env.DEV) {
      (window as unknown as { __match3?: unknown }).__match3 = {
        findMove: () => this.session.board.findPossibleMove(),
        // Best move by immediate value (points + wrap hits), for testing wins.
        smartMove: () => {
          let best: [Cell, Cell] | null = null;
          let bestValue = -1;
          for (const mv of this.session.board.allPossibleMoves()) {
            const steps = this.session.board.clone().playSwap(mv[0], mv[1]) ?? [];
            const value = steps.reduce((v, st) => (st.kind === 'clear' ? v + st.points + st.wrapsHit.length * 150 : v), 0);
            if (value > bestValue) {
              bestValue = value;
              best = mv;
            }
          }
          return best;
        },
        cell: CELL,
        pad: BOARD_PAD,
        busy: () => this.busy,
      };
    }
  }

  // ================= layout =================

  private cellCenter({ r, c }: Cell): { x: number; y: number } {
    return { x: BOARD_PAD + c * CELL + CELL / 2, y: BOARD_PAD + r * CELL + CELL / 2 };
  }

  private cellAt(x: number, y: number): Cell | null {
    const c = Math.floor((x - BOARD_PAD) / CELL);
    const r = Math.floor((y - BOARD_PAD) / CELL);
    return this.session.board.inBounds({ r, c }) ? { r, c } : null;
  }

  private drawBoardBackground(): void {
    const { rows, cols } = this.level;
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 0.18);
    g.fillRoundedRect(4, 4, cols * CELL + BOARD_PAD * 2 - 8, rows * CELL + BOARD_PAD * 2 - 8, 28);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        g.fillStyle(0xffffff, (r + c) % 2 === 0 ? 0.16 : 0.08);
        g.fillRoundedRect(BOARD_PAD + c * CELL + 2, BOARD_PAD + r * CELL + 2, CELL - 4, CELL - 4, 14);
      }
    }
  }

  private buildWraps(): void {
    const b = this.session.board;
    this.wrapSprites = [];
    for (let r = 0; r < b.rows; r++) {
      const row: (Phaser.GameObjects.Image | null)[] = [];
      for (let c = 0; c < b.cols; c++) {
        const layers = b.wrapAt(r, c);
        if (!layers) {
          row.push(null);
          continue;
        }
        const { x, y } = this.cellCenter({ r, c });
        row.push(this.add.image(x, y, wrapTextureKey(layers)).setDisplaySize(CELL, CELL).setDepth(10));
      }
      this.wrapSprites.push(row);
    }
  }

  private makeSprite(tile: Tile, cell: Cell): Phaser.GameObjects.Image {
    const { x, y } = this.cellCenter(cell);
    const img = this.add.image(x, y, tileTextureKey(tile)).setDepth(5);
    img.setDisplaySize(CELL * TILE_FILL, CELL * TILE_FILL);
    img.setData('baseScale', img.scaleX);
    this.sprites.set(tile.id, img);
    return img;
  }

  private buildSprites(tiles: PlacedTile[], intro: boolean): void {
    for (const s of this.sprites.values()) s.destroy();
    this.sprites.clear();
    for (const { tile, cell } of tiles) {
      const img = this.makeSprite(tile, cell);
      if (intro) {
        const base = img.getData('baseScale') as number;
        img.setScale(0);
        this.tweens.add({ targets: img, scale: base, duration: 280, delay: (cell.r + cell.c) * 25, ease: 'Back.Out' });
      }
    }
  }

  // ================= input =================

  private onPointerDown(p: Phaser.Input.Pointer): void {
    if (this.busy || this.ended) return;
    const cell = this.cellAt(p.x, p.y);
    if (cell) this.dragStart = { cell, x: p.x, y: p.y };
  }

  private onPointerMove(p: Phaser.Input.Pointer): void {
    if (!this.dragStart || this.busy || this.ended || !p.isDown) return;
    const dx = p.x - this.dragStart.x;
    const dy = p.y - this.dragStart.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < CELL * 0.35) return;
    const from = this.dragStart.cell;
    const to = Math.abs(dx) > Math.abs(dy) ? { r: from.r, c: from.c + Math.sign(dx) } : { r: from.r + Math.sign(dy), c: from.c };
    this.dragStart = null;
    this.setSelected(null);
    if (this.session.board.inBounds(to)) void this.trySwap(from, to);
  }

  private onPointerUp(): void {
    if (!this.dragStart) return;
    const cell = this.dragStart.cell;
    this.dragStart = null;
    if (this.selected && this.session.board.isAdjacent(this.selected, cell)) {
      const from = this.selected;
      this.setSelected(null);
      void this.trySwap(from, cell);
    } else if (this.selected && this.selected.r === cell.r && this.selected.c === cell.c) {
      this.setSelected(null);
    } else {
      this.setSelected(cell);
      playSfx('click');
    }
  }

  private setSelected(cell: Cell | null): void {
    this.selected = cell;
    this.selection.clear();
    if (!cell) return;
    const { x, y } = this.cellCenter(cell);
    this.selection.lineStyle(5, 0xffffff, 1);
    this.selection.strokeRoundedRect(x - CELL / 2 + 3, y - CELL / 2 + 3, CELL - 6, CELL - 6, 16);
  }

  // ================= helpers =================

  private tween(config: Phaser.Types.Tweens.TweenBuilderConfig): Promise<void> {
    return new Promise((resolve) => {
      this.tweens.add({ ...config, onComplete: () => resolve() });
    });
  }

  private wait(ms: number): Promise<void> {
    return new Promise((resolve) => this.time.delayedCall(ms, resolve));
  }

  private emit(snapshot: SessionSnapshot): void {
    this.last = snapshot;
    this.bus.emit('state', snapshot);
  }

  // ================= game flow =================

  private async trySwap(a: Cell, b: Cell): Promise<void> {
    if (this.busy || this.ended) return;
    this.busy = true;
    this.clearHint();

    const board = this.session.board;
    const sa = this.sprites.get(board.at(a)!.id)!;
    const sb = this.sprites.get(board.at(b)!.id)!;
    const pa = this.cellCenter(a);
    const pb = this.cellCenter(b);

    const played = this.session.trySwap(a, b);

    await Promise.all([
      this.tween({ targets: sa, x: pb.x, y: pb.y, duration: SWAP_MS, ease: 'Quad.Out' }),
      this.tween({ targets: sb, x: pa.x, y: pa.y, duration: SWAP_MS, ease: 'Quad.Out' }),
    ]);

    if (!played) {
      playSfx('invalid');
      await Promise.all([
        this.tween({ targets: sa, x: pa.x, y: pa.y, duration: SWAP_MS, ease: 'Quad.In' }),
        this.tween({ targets: sb, x: pb.x, y: pb.y, duration: SWAP_MS, ease: 'Quad.In' }),
      ]);
      this.cameras.main.shake(90, 0.004);
      this.busy = false;
      this.scheduleHint();
      return;
    }

    playSfx('swap');
    this.emit({ ...this.last, movesLeft: this.session.movesLeft });
    await this.playSteps(played);
    await this.afterMove();
  }

  private async afterMove(): Promise<void> {
    if (this.session.goalsMet) {
      if (this.session.movesLeft > 0) {
        await this.banner('Sale Rush!');
        await this.playSteps(this.session.playBonus());
      }
      this.finish();
    } else if (this.session.movesLeft <= 0) {
      this.finish();
    } else {
      this.busy = false;
      this.scheduleHint();
    }
  }

  private async playSteps(played: PlayedStep[]): Promise<void> {
    for (const { step, snapshot } of played) {
      switch (step.kind) {
        case 'clear':
          await this.animateClear(step);
          break;
        case 'fall':
          await this.animateFall(step);
          break;
        case 'upgrade':
          await this.animateUpgrade(step);
          break;
        case 'shuffle':
          await this.animateShuffle(step);
          break;
      }
      this.emit(snapshot);
    }
  }

  private async animateClear(step: ClearStep): Promise<void> {
    if (step.effects.length) {
      this.playEffectSounds(step.effects);
      this.drawEffects(step.effects, step.cleared);
      await this.wait(120);
    } else {
      playSfx('match', step.chain);
    }

    let sx = 0;
    let sy = 0;
    const pops = step.cleared.map(({ tile, cell }) => {
      const { x, y } = this.cellCenter(cell);
      sx += x;
      sy += y;
      const s = this.sprites.get(tile.id);
      this.sprites.delete(tile.id);
      if (!s) return Promise.resolve();
      this.sparks.explode(tile.special !== 'none' ? 12 : 5, x, y);
      return this.tween({ targets: s, scale: 0, alpha: 0, angle: 25, duration: POP_MS, ease: 'Back.In' }).then(() => s.destroy());
    });

    for (const { tile } of step.upgraded) {
      const s = this.sprites.get(tile.id);
      if (!s) continue;
      s.setTexture(tileTextureKey(tile));
      const base = s.getData('baseScale') as number;
      s.setScale(base);
      this.tweens.add({ targets: s, scale: base * 1.25, duration: 150, yoyo: true, ease: 'Sine.Out' });
    }
    if (step.upgraded.length) playSfx('upgrade');

    if (step.wrapsHit.length) {
      playSfx('wrap');
      for (const { cell, remaining } of step.wrapsHit) this.updateWrap(cell, remaining);
    }

    if (step.cleared.length) this.floatText(`+${step.points}`, sx / step.cleared.length, sy / step.cleared.length, step.chain);
    if (step.chain >= 3) this.floatText(`Combo x${step.chain}!`, this.scale.width / 2, this.scale.height / 2, step.chain, true);
    await Promise.all(pops);
  }

  private updateWrap(cell: Cell, remaining: number): void {
    const w = this.wrapSprites[cell.r][cell.c];
    if (!w) return;
    const { x, y } = this.cellCenter(cell);
    this.sparks.explode(8, x, y);
    if (remaining > 0) {
      w.setTexture(wrapTextureKey(remaining));
      this.tweens.add({ targets: w, scale: w.scaleX * 1.1, duration: 100, yoyo: true });
      return;
    }
    this.wrapSprites[cell.r][cell.c] = null;
    this.tweens.add({ targets: w, alpha: 0, scale: w.scaleX * 1.4, duration: 260, onComplete: () => w.destroy() });
  }

  private playEffectSounds(effects: Effect[]): void {
    if (effects.some((e) => e.kind === 'board' || e.kind === 'color')) playSfx('rainbow');
    if (effects.some((e) => e.kind === 'area')) playSfx('bomb');
    if (effects.some((e) => e.kind === 'row' || e.kind === 'col')) playSfx('line');
  }

  private drawEffects(effects: Effect[], cleared: PlacedTile[]): void {
    const w = this.scale.width;
    const h = this.scale.height;
    for (const e of effects) {
      if (e.kind === 'row' || e.kind === 'col') {
        const isRow = e.kind === 'row';
        const pos = this.cellCenter(isRow ? { r: e.r, c: 0 } : { r: 0, c: e.c });
        const beam = this.add
          .rectangle(isRow ? w / 2 : pos.x, isRow ? pos.y : h / 2, isRow ? w : CELL * 0.55, isRow ? CELL * 0.55 : h, 0xfef9c3, 0.9)
          .setDepth(16)
          .setBlendMode(Phaser.BlendModes.ADD);
        if (isRow) beam.setScale(0.05, 1);
        else beam.setScale(1, 0.05);
        this.tweens.add({ targets: beam, scaleX: 1, scaleY: 1, duration: 140, ease: 'Cubic.Out' });
        this.tweens.add({ targets: beam, alpha: 0, delay: 140, duration: 260, onComplete: () => beam.destroy() });
      } else if (e.kind === 'area') {
        const { x, y } = this.cellCenter({ r: e.r, c: e.c });
        const ring = this.add.circle(x, y, (e.radius + 0.6) * CELL, 0xfde68a, 0.75).setDepth(16).setScale(0.2).setBlendMode(Phaser.BlendModes.ADD);
        this.tweens.add({ targets: ring, scale: 1, alpha: 0, duration: 380, ease: 'Cubic.Out', onComplete: () => ring.destroy() });
        this.cameras.main.shake(180, 0.008 * e.radius);
      } else if (e.kind === 'color') {
        const from = this.cellCenter(e.origin);
        this.fx.clear();
        this.fx.lineStyle(4, 0xffffff, 0.9);
        // Lightning from the Power Core to every tile of the chosen colour.
        for (const { tile, cell } of cleared) {
          if (tile.type !== e.type) continue;
          const to = this.cellCenter(cell);
          this.fx.lineBetween(from.x, from.y, to.x, to.y);
        }
        this.tweens.add({ targets: this.fx, alpha: { from: 1, to: 0 }, duration: 420, onComplete: () => this.fx.clear().setAlpha(1) });
      } else if (e.kind === 'board') {
        this.cameras.main.flash(350, 255, 255, 255);
        this.cameras.main.shake(300, 0.012);
      }
    }
  }

  private async animateFall(step: FallStep): Promise<void> {
    const anims: Promise<void>[] = [];
    for (const m of step.falls) {
      const s = this.sprites.get(m.tile.id);
      if (!s) continue;
      const { y } = this.cellCenter(m.to);
      anims.push(this.tween({ targets: s, y, duration: (m.to.r - m.from.r) * FALL_MS_PER_ROW + 90, ease: 'Bounce.Out' }));
    }
    for (const sp of step.spawns) {
      const s = this.makeSprite(sp.tile, sp.to);
      const { y } = this.cellCenter(sp.to);
      s.y = y - sp.dropRows * CELL;
      anims.push(this.tween({ targets: s, y, duration: sp.dropRows * FALL_MS_PER_ROW + 120, ease: 'Bounce.Out' }));
    }
    await Promise.all(anims);
  }

  private async animateUpgrade(step: UpgradeStep): Promise<void> {
    playSfx('upgrade');
    for (const { tile, cell } of step.upgraded) {
      const s = this.sprites.get(tile.id);
      if (!s) continue;
      const { x, y } = this.cellCenter(cell);
      s.setTexture(tileTextureKey(tile));
      this.sparks.explode(6, x, y);
      const base = s.getData('baseScale') as number;
      this.tweens.add({ targets: s, scale: base * 1.25, duration: 160, yoyo: true });
    }
    await this.wait(380);
  }

  private async animateShuffle(step: ShuffleStep): Promise<void> {
    playSfx('shuffle');
    this.floatText('Shuffle!', this.scale.width / 2, this.scale.height / 2, 3, true);
    const all = [...this.sprites.values()];
    await this.tween({ targets: all, scale: 0, duration: 220, ease: 'Back.In' });
    this.buildSprites(step.tiles, true);
    await this.wait(450);
  }

  private async banner(text: string): Promise<void> {
    this.bus.emit('banner', text);
    playSfx('coin');
    this.floatText(text, this.scale.width / 2, this.scale.height / 2, 4, true);
    await this.wait(900);
  }

  private floatText(text: string, x: number, y: number, chain: number, big = false): void {
    const t = this.add
      .text(x, y, text, {
        fontFamily: '"Baloo 2", "Nunito", system-ui, sans-serif',
        fontSize: big ? '56px' : `${30 + Math.min(chain, 4) * 4}px`,
        fontStyle: '800',
        color: big ? '#fde047' : '#ffffff',
        stroke: '#1e1b4b',
        strokeThickness: big ? 10 : 7,
      })
      .setOrigin(0.5)
      .setDepth(30);
    this.tweens.add({
      targets: t,
      y: y - (big ? 40 : 60),
      alpha: 0,
      scale: big ? 1.25 : 1.1,
      duration: big ? 1000 : 700,
      ease: 'Cubic.Out',
      onComplete: () => t.destroy(),
    });
  }

  private finish(): void {
    if (this.ended) return;
    this.ended = true;
    this.busy = true;
    this.clearHint();
    const result = this.session.result();
    playSfx(result.won ? 'win' : 'lose');
    this.bus.emit('end', result);
  }

  // ================= hints =================

  private scheduleHint(): void {
    this.hintTimer?.remove();
    this.hintTimer = this.time.delayedCall(HINT_DELAY_MS, () => this.showHint());
  }

  private showHint(): void {
    if (this.busy || this.ended) return;
    const move = this.session.board.findPossibleMove();
    if (!move) return;
    for (const cell of move) {
      const tile = this.session.board.at(cell);
      const s = tile && this.sprites.get(tile.id);
      if (!s) continue;
      const base = s.getData('baseScale') as number;
      this.hintTweens.push(this.tweens.add({ targets: s, scale: base * 1.12, duration: 380, yoyo: true, repeat: -1, ease: 'Sine.InOut' }));
    }
  }

  private clearHint(): void {
    this.hintTimer?.remove();
    for (const t of this.hintTweens) {
      const targets = t.targets as Phaser.GameObjects.Image[];
      t.stop();
      for (const s of targets) if (s.active) s.setScale(s.getData('baseScale') as number);
    }
    this.hintTweens = [];
  }
}

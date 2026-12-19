/**
 * Pure match-3 engine. No Phaser or DOM imports: it runs in Node for tests
 * and simulations, and any renderer can animate its output.
 *
 * A move returns a list of Steps (clear → fall → clear → fall …). The board
 * is already in its final state when playSwap() returns; the steps describe
 * how it got there so the renderer can replay them.
 *
 * Grid convention: grid[row][col], row 0 is the top. Every tile has a stable
 * `id` so the renderer can track its sprite across moves.
 */

export interface Cell {
  r: number;
  c: number;
}

export type Special = 'none' | 'lineH' | 'lineV' | 'bomb' | 'rainbow';

/** Type value used by Power Core tiles; never matches a colour. */
export const RAINBOW_TYPE = 99;

export interface Tile {
  id: number;
  type: number;
  special: Special;
}

export interface PlacedTile {
  tile: Tile;
  cell: Cell;
}

export type Effect =
  | { kind: 'row'; r: number }
  | { kind: 'col'; c: number }
  | { kind: 'area'; r: number; c: number; radius: number }
  | { kind: 'color'; type: number; origin: Cell }
  | { kind: 'board' };

export interface ClearStep {
  kind: 'clear';
  chain: number;
  cleared: PlacedTile[];
  /** Tiles that stayed in place and became special. */
  upgraded: PlacedTile[];
  effects: Effect[];
  wrapsHit: { cell: Cell; remaining: number }[];
  specialsTriggered: number;
  points: number;
}

export interface FallStep {
  kind: 'fall';
  falls: { tile: Tile; from: Cell; to: Cell }[];
  spawns: { tile: Tile; to: Cell; dropRows: number }[];
}

export interface UpgradeStep {
  kind: 'upgrade';
  upgraded: PlacedTile[];
}

export interface ShuffleStep {
  kind: 'shuffle';
  tiles: PlacedTile[];
}

export type Step = ClearStep | FallStep | UpgradeStep | ShuffleStep;

export interface MatchGroup {
  cells: Cell[];
  type: number;
  dir: 'h' | 'v';
}

export type Rng = () => number;

export interface BoardOptions {
  rows: number;
  cols: number;
  colors: number;
  rng?: Rng;
  /** Bubble-wrap layers per cell (0 = none). */
  wraps?: number[][];
}

// ---- scoring constants (exported for tests/UI) ----
export const POINTS_PER_TILE = 10;
export const CREATE_BONUS: Record<Special, number> = { none: 0, lineH: 20, lineV: 20, bomb: 40, rainbow: 60 };
export const TRIGGER_BONUS = 25;
export const BONUS_PER_MOVE = 60;

export class Board {
  readonly rows: number;
  readonly cols: number;
  readonly colors: number;
  private grid: (Tile | null)[][] = [];
  private wraps: number[][];
  private rng: Rng;
  private nextId = 1;

  constructor(opts: BoardOptions) {
    if (opts.colors < 3) throw new Error('Board needs at least 3 tile colors');
    this.rows = opts.rows;
    this.cols = opts.cols;
    this.colors = opts.colors;
    this.rng = opts.rng ?? Math.random;
    this.wraps = opts.wraps
      ? opts.wraps.map((row) => [...row])
      : Array.from({ length: this.rows }, () => Array<number>(this.cols).fill(0));
    this.generate();
  }

  // ================= inspection =================

  get(r: number, c: number): Tile | null {
    return this.grid[r][c];
  }

  at(cell: Cell): Tile | null {
    return this.grid[cell.r][cell.c];
  }

  wrapAt(r: number, c: number): number {
    return this.wraps[r][c];
  }

  wrapsRemaining(): number {
    let n = 0;
    for (const row of this.wraps) for (const w of row) n += w;
    return n;
  }

  /** Tile types as numbers (handy for tests). */
  types(): number[][] {
    return this.grid.map((row) => row.map((t) => (t ? t.type : -1)));
  }

  allTiles(): PlacedTile[] {
    const out: PlacedTile[] = [];
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const t = this.grid[r][c];
        if (t) out.push({ tile: { ...t }, cell: { r, c } });
      }
    }
    return out;
  }

  inBounds({ r, c }: Cell): boolean {
    return r >= 0 && r < this.rows && c >= 0 && c < this.cols;
  }

  isAdjacent(a: Cell, b: Cell): boolean {
    return Math.abs(a.r - b.r) + Math.abs(a.c - b.c) === 1;
  }

  /** Independent copy (used by bots to evaluate moves without touching the real board). */
  clone(): Board {
    const copy = Object.create(Board.prototype) as Board;
    Object.assign(copy, this);
    copy.grid = this.grid.map((row) => row.map((t) => (t ? { ...t } : null)));
    copy.wraps = this.wraps.map((row) => [...row]);
    return copy;
  }

  // ================= test helpers =================

  /** Replace all tiles with plain tiles of the given types. */
  loadTypes(types: number[][]): void {
    if (types.length !== this.rows || types.some((row) => row.length !== this.cols)) {
      throw new Error('Grid size does not match board');
    }
    this.grid = types.map((row) => row.map((type) => this.newTile(type)));
  }

  setSpecial(cell: Cell, special: Special): void {
    const t = this.at(cell);
    if (!t) return;
    t.special = special;
    if (special === 'rainbow') t.type = RAINBOW_TYPE;
  }

  // ================= swaps =================

  /** Raw swap with no validation. */
  swap(a: Cell, b: Cell): void {
    const t = this.grid[a.r][a.c];
    this.grid[a.r][a.c] = this.grid[b.r][b.c];
    this.grid[b.r][b.c] = t;
  }

  /** Two specials, or a Power Core with anything, activate on swap without a match. */
  isSpecialPair(a: Cell, b: Cell): boolean {
    const ta = this.at(a);
    const tb = this.at(b);
    if (!ta || !tb) return false;
    if (ta.special === 'rainbow' || tb.special === 'rainbow') return true;
    return ta.special !== 'none' && tb.special !== 'none';
  }

  isValidSwap(a: Cell, b: Cell): boolean {
    if (!this.inBounds(a) || !this.inBounds(b) || !this.isAdjacent(a, b)) return false;
    if (this.isSpecialPair(a, b)) return true;
    this.swap(a, b);
    const ok = this.hasMatchAt(a) || this.hasMatchAt(b);
    this.swap(a, b);
    return ok;
  }

  /**
   * Play a move. Returns null (board untouched) if the swap is not allowed,
   * otherwise every step the move caused, ending in a settled board.
   */
  playSwap(a: Cell, b: Cell): Step[] | null {
    if (!this.isValidSwap(a, b)) return null;
    this.swap(a, b);
    const steps: Step[] = [];
    let chain = 1;
    if (this.isSpecialPair(a, b)) {
      steps.push(...this.combo(a, b));
      steps.push(this.gravityAndRefill());
      chain = 2;
    }
    // The moved tile landed on b: prefer it as the spot for a new special.
    steps.push(...this.resolve(chain, [b, a]));
    if (!this.hasPossibleMove()) steps.push(this.shuffle());
    return steps;
  }

  /**
   * End-of-level bonus: up to `n` random tiles become Line Blasters and fire.
   */
  bonusRound(n: number): Step[] {
    const candidates = this.allTiles().filter((p) => p.tile.special === 'none');
    this.shuffleArray(candidates);
    const picked = candidates.slice(0, Math.max(0, n));
    if (!picked.length) return [];

    const upgraded: PlacedTile[] = [];
    for (const p of picked) {
      const t = this.at(p.cell)!;
      t.special = this.rng() < 0.5 ? 'lineH' : 'lineV';
      upgraded.push({ tile: { ...t }, cell: p.cell });
    }
    const steps: Step[] = [{ kind: 'upgrade', upgraded }];
    const clear = new Set(picked.map((p) => this.key(p.cell)));
    const effects: Effect[] = [];
    const triggered = this.expand(clear, new Set(), effects);
    steps.push(this.applyClear(clear, new Map(), 1, effects, triggered, picked.length * BONUS_PER_MOVE));
    steps.push(this.gravityAndRefill());
    steps.push(...this.resolve(2, []));
    return steps;
  }

  // ================= matching =================

  findMatches(): MatchGroup[] {
    const groups: MatchGroup[] = [];
    const typeAt = (r: number, c: number) => {
      const t = this.grid[r][c];
      return t && t.type !== RAINBOW_TYPE ? t.type : -1;
    };

    for (let r = 0; r < this.rows; r++) {
      let start = 0;
      for (let c = 1; c <= this.cols; c++) {
        if (c < this.cols && typeAt(r, c) !== -1 && typeAt(r, c) === typeAt(r, start)) continue;
        if (c - start >= 3 && typeAt(r, start) !== -1) {
          const cells: Cell[] = [];
          for (let k = start; k < c; k++) cells.push({ r, c: k });
          groups.push({ cells, type: typeAt(r, start), dir: 'h' });
        }
        start = c;
      }
    }
    for (let c = 0; c < this.cols; c++) {
      let start = 0;
      for (let r = 1; r <= this.rows; r++) {
        if (r < this.rows && typeAt(r, c) !== -1 && typeAt(r, c) === typeAt(start, c)) continue;
        if (r - start >= 3 && typeAt(start, c) !== -1) {
          const cells: Cell[] = [];
          for (let k = start; k < r; k++) cells.push({ r: k, c });
          groups.push({ cells, type: typeAt(start, c), dir: 'v' });
        }
        start = r;
      }
    }
    return groups;
  }

  /** Returns a valid swap if one exists (hints and deadlock checks). */
  findPossibleMove(): [Cell, Cell] | null {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const a = { r, c };
        const right = { r, c: c + 1 };
        const down = { r: r + 1, c };
        if (this.inBounds(right) && this.isValidSwap(a, right)) return [a, right];
        if (this.inBounds(down) && this.isValidSwap(a, down)) return [a, down];
      }
    }
    return null;
  }

  hasPossibleMove(): boolean {
    return this.findPossibleMove() !== null;
  }

  /** Every valid swap on the board (used by the balancing simulation). */
  allPossibleMoves(): [Cell, Cell][] {
    const out: [Cell, Cell][] = [];
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const a = { r, c };
        const right = { r, c: c + 1 };
        const down = { r: r + 1, c };
        if (this.inBounds(right) && this.isValidSwap(a, right)) out.push([a, right]);
        if (this.inBounds(down) && this.isValidSwap(a, down)) out.push([a, down]);
      }
    }
    return out;
  }

  // ================= resolution internals =================

  private resolve(startChain: number, preferred: Cell[]): Step[] {
    const steps: Step[] = [];
    let chain = startChain;
    let pref = preferred;
    for (let guard = 0; guard < 100; guard++) {
      const groups = this.findMatches();
      if (!groups.length) break;
      const { clear, upgrades } = this.planMatches(groups, pref);
      const effects: Effect[] = [];
      const triggered = this.expand(clear, new Set(upgrades.keys()), effects);
      steps.push(this.applyClear(clear, upgrades, chain, effects, triggered, 0));
      steps.push(this.gravityAndRefill());
      chain++;
      pref = [];
    }
    return steps;
  }

  /**
   * Turn match groups into cells to clear plus specials to create.
   * Overlapping runs of the same colour form one shape (L/T → Bomb).
   */
  private planMatches(groups: MatchGroup[], preferred: Cell[]): { clear: Set<number>; upgrades: Map<number, Special> } {
    // Union groups that share a cell.
    const parent = groups.map((_, i) => i);
    const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
    const owner = new Map<number, number>();
    groups.forEach((g, i) => {
      for (const cell of g.cells) {
        const k = this.key(cell);
        const o = owner.get(k);
        if (o === undefined) owner.set(k, i);
        else parent[find(i)] = find(o);
      }
    });
    const shapes = new Map<number, MatchGroup[]>();
    groups.forEach((g, i) => {
      const root = find(i);
      shapes.set(root, [...(shapes.get(root) ?? []), g]);
    });

    const clear = new Set<number>();
    const upgrades = new Map<number, Special>();

    for (const runs of shapes.values()) {
      const keys = new Set<number>();
      for (const g of runs) for (const cell of g.cells) keys.add(this.key(cell));

      const longest = runs.reduce((a, b) => (b.cells.length > a.cells.length ? b : a));
      const hasH = runs.some((g) => g.dir === 'h');
      const hasV = runs.some((g) => g.dir === 'v');
      let special: Special = 'none';
      if (longest.cells.length >= 5) special = 'rainbow';
      else if (hasH && hasV) special = 'bomb';
      else if (longest.cells.length === 4) special = longest.dir === 'h' ? 'lineH' : 'lineV';

      let pos: number | undefined;
      if (special !== 'none') {
        const free = (k: number) => keys.has(k) && !upgrades.has(k) && this.tileAtKey(k)?.special === 'none';
        const candidates: number[] = [];
        for (const p of preferred) candidates.push(this.key(p));
        if (special === 'bomb') {
          // Intersection of a horizontal and vertical run.
          const hKeys = new Set(runs.filter((g) => g.dir === 'h').flatMap((g) => g.cells.map((c) => this.key(c))));
          for (const g of runs) if (g.dir === 'v') for (const cell of g.cells) if (hKeys.has(this.key(cell))) candidates.push(this.key(cell));
        }
        candidates.push(this.key(longest.cells[Math.floor(longest.cells.length / 2)]));
        candidates.push(...keys);
        pos = candidates.find(free);
        if (pos !== undefined) upgrades.set(pos, special);
      }
      for (const k of keys) if (k !== pos) clear.add(k);
    }
    return { clear, upgrades };
  }

  /**
   * Grow the clear set with the blast area of every special inside it,
   * recursively (specials hit by specials also fire). Returns how many fired.
   */
  private expand(clear: Set<number>, exclude: Set<number>, effects: Effect[]): number {
    const queue = [...clear];
    const fired = new Set<number>();
    while (queue.length) {
      const k = queue.pop()!;
      const tile = this.tileAtKey(k);
      if (!tile || tile.special === 'none' || fired.has(k)) continue;
      fired.add(k);
      for (const hit of this.blastCells(tile, this.cellOf(k), effects)) {
        if (exclude.has(hit) || clear.has(hit)) continue;
        clear.add(hit);
        queue.push(hit);
      }
    }
    return fired.size;
  }

  private blastCells(tile: Tile, cell: Cell, effects: Effect[]): number[] {
    const out: number[] = [];
    switch (tile.special) {
      case 'lineH':
        effects.push({ kind: 'row', r: cell.r });
        for (let c = 0; c < this.cols; c++) out.push(this.key({ r: cell.r, c }));
        break;
      case 'lineV':
        effects.push({ kind: 'col', c: cell.c });
        for (let r = 0; r < this.rows; r++) out.push(this.key({ r, c: cell.c }));
        break;
      case 'bomb':
        effects.push({ kind: 'area', r: cell.r, c: cell.c, radius: 1 });
        out.push(...this.areaKeys(cell, 1));
        break;
      case 'rainbow': {
        const type = this.mostCommonType();
        effects.push({ kind: 'color', type, origin: cell });
        out.push(...this.keysOfType(type));
        break;
      }
      default:
        break;
    }
    return out;
  }

  /** Effects of swapping two specials (or a Power Core with any tile). */
  private combo(a: Cell, b: Cell): Step[] {
    const ta = this.at(a)!;
    const tb = this.at(b)!;
    const steps: Step[] = [];
    const effects: Effect[] = [];
    const clear = new Set([this.key(a), this.key(b)]);

    if (ta.special === 'rainbow' && tb.special === 'rainbow') {
      ta.special = tb.special = 'none';
      effects.push({ kind: 'board' });
      for (let k = 0; k < this.rows * this.cols; k++) clear.add(k);
    } else if (ta.special === 'rainbow' || tb.special === 'rainbow') {
      const [core, other] = ta.special === 'rainbow' ? [a, b] : [b, a];
      const coreTile = this.at(core)!;
      const otherTile = this.at(other)!;
      coreTile.special = 'none';
      const type = otherTile.type;
      effects.push({ kind: 'color', type, origin: core });
      const targets = this.keysOfType(type);
      if (otherTile.special !== 'none') {
        // Colour-convert: every tile of that colour becomes the same kind of special.
        const upgraded: PlacedTile[] = [];
        for (const k of targets) {
          const t = this.tileAtKey(k)!;
          if (t.special !== 'none') continue;
          t.special = otherTile.special === 'bomb' ? 'bomb' : this.rng() < 0.5 ? 'lineH' : 'lineV';
          upgraded.push({ tile: { ...t }, cell: this.cellOf(k) });
        }
        if (upgraded.length) steps.push({ kind: 'upgrade', upgraded });
      }
      for (const k of targets) clear.add(k);
    } else {
      const kinds = [ta.special, tb.special];
      ta.special = tb.special = 'none';
      const bombs = kinds.filter((s) => s === 'bomb').length;
      if (bombs === 2) {
        effects.push({ kind: 'area', r: b.r, c: b.c, radius: 2 });
        for (const k of this.areaKeys(b, 2)) clear.add(k);
      } else {
        const span = bombs === 1 ? 1 : 0;
        for (let d = -span; d <= span; d++) {
          const r = b.r + d;
          const c = b.c + d;
          if (r >= 0 && r < this.rows) {
            effects.push({ kind: 'row', r });
            for (let cc = 0; cc < this.cols; cc++) clear.add(this.key({ r, c: cc }));
          }
          if (c >= 0 && c < this.cols) {
            effects.push({ kind: 'col', c });
            for (let rr = 0; rr < this.rows; rr++) clear.add(this.key({ r: rr, c }));
          }
        }
      }
    }

    const fired = this.expand(clear, new Set(), effects);
    steps.push(this.applyClear(clear, new Map(), 1, effects, fired + 2, 0));
    return steps;
  }

  private applyClear(
    clear: Set<number>,
    upgrades: Map<number, Special>,
    chain: number,
    effects: Effect[],
    specialsTriggered: number,
    bonusPoints: number,
  ): ClearStep {
    const cleared: PlacedTile[] = [];
    const wrapsHit: { cell: Cell; remaining: number }[] = [];
    const hitWrap = (cell: Cell) => {
      if (this.wraps[cell.r][cell.c] > 0) {
        this.wraps[cell.r][cell.c]--;
        wrapsHit.push({ cell, remaining: this.wraps[cell.r][cell.c] });
      }
    };

    for (const k of clear) {
      const cell = this.cellOf(k);
      const tile = this.at(cell);
      if (!tile) continue;
      cleared.push({ tile: { ...tile }, cell });
      this.grid[cell.r][cell.c] = null;
      hitWrap(cell);
    }

    const upgraded: PlacedTile[] = [];
    let createBonus = 0;
    for (const [k, special] of upgrades) {
      const cell = this.cellOf(k);
      const tile = this.at(cell);
      if (!tile) continue;
      tile.special = special;
      if (special === 'rainbow') tile.type = RAINBOW_TYPE;
      upgraded.push({ tile: { ...tile }, cell });
      createBonus += CREATE_BONUS[special];
      hitWrap(cell);
    }

    const points = (cleared.length * POINTS_PER_TILE + createBonus + specialsTriggered * TRIGGER_BONUS + bonusPoints) * chain;
    return { kind: 'clear', chain, cleared, upgraded, effects, wrapsHit, specialsTriggered, points };
  }

  private gravityAndRefill(): FallStep {
    const falls: FallStep['falls'] = [];
    const spawns: FallStep['spawns'] = [];
    for (let c = 0; c < this.cols; c++) {
      let write = this.rows - 1;
      for (let r = this.rows - 1; r >= 0; r--) {
        const t = this.grid[r][c];
        if (!t) continue;
        if (r !== write) {
          this.grid[write][c] = t;
          this.grid[r][c] = null;
          falls.push({ tile: { ...t }, from: { r, c }, to: { r: write, c } });
        }
        write--;
      }
      const empty = write + 1;
      for (let r = 0; r < empty; r++) {
        const t = this.newTile(this.randomType());
        this.grid[r][c] = t;
        spawns.push({ tile: { ...t }, to: { r, c }, dropRows: empty });
      }
    }
    return { kind: 'fall', falls, spawns };
  }

  /** Rearrange existing tiles until there are no matches and a move exists. */
  shuffle(): ShuffleStep {
    const tiles = this.grid.flat().filter((t): t is Tile => !!t);
    for (let attempt = 0; attempt < 300; attempt++) {
      this.shuffleArray(tiles);
      let i = 0;
      for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) this.grid[r][c] = tiles[i++];
      if (this.findMatches().length === 0 && this.hasPossibleMove()) break;
      if (attempt === 299) this.generate();
    }
    return { kind: 'shuffle', tiles: this.allTiles() };
  }

  // ================= generation & utils =================

  /** Build a grid with no starting matches and at least one valid move. */
  private generate(): void {
    for (let attempt = 0; attempt < 100; attempt++) {
      this.grid = [];
      for (let r = 0; r < this.rows; r++) {
        const row: Tile[] = [];
        for (let c = 0; c < this.cols; c++) {
          let t: number;
          do {
            t = this.randomType();
          } while (
            (c >= 2 && row[c - 1].type === t && row[c - 2].type === t) ||
            (r >= 2 && this.grid[r - 1][c]!.type === t && this.grid[r - 2][c]!.type === t)
          );
          row.push(this.newTile(t));
        }
        this.grid.push(row);
      }
      if (this.hasPossibleMove()) return;
    }
  }

  private hasMatchAt({ r, c }: Cell): boolean {
    const t = this.grid[r][c];
    if (!t || t.type === RAINBOW_TYPE) return false;
    const same = (rr: number, cc: number) => this.grid[rr][cc]?.type === t.type;
    let h = 1;
    for (let k = c - 1; k >= 0 && same(r, k); k--) h++;
    for (let k = c + 1; k < this.cols && same(r, k); k++) h++;
    if (h >= 3) return true;
    let v = 1;
    for (let k = r - 1; k >= 0 && same(k, c); k--) v++;
    for (let k = r + 1; k < this.rows && same(k, c); k++) v++;
    return v >= 3;
  }

  private mostCommonType(): number {
    const counts = new Array<number>(this.colors).fill(0);
    for (const row of this.grid) for (const t of row) if (t && t.type < this.colors) counts[t.type]++;
    let best = 0;
    for (let i = 1; i < counts.length; i++) if (counts[i] > counts[best]) best = i;
    return best;
  }

  private keysOfType(type: number): number[] {
    const out: number[] = [];
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) if (this.grid[r][c]?.type === type) out.push(this.key({ r, c }));
    return out;
  }

  private areaKeys(center: Cell, radius: number): number[] {
    const out: number[] = [];
    for (let r = center.r - radius; r <= center.r + radius; r++) {
      for (let c = center.c - radius; c <= center.c + radius; c++) if (this.inBounds({ r, c })) out.push(this.key({ r, c }));
    }
    return out;
  }

  private newTile(type: number): Tile {
    return { id: this.nextId++, type, special: 'none' };
  }

  private randomType(): number {
    return Math.floor(this.rng() * this.colors);
  }

  private shuffleArray<T>(arr: T[]): void {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  }

  private key({ r, c }: Cell): number {
    return r * this.cols + c;
  }

  private cellOf(k: number): Cell {
    return { r: Math.floor(k / this.cols), c: k % this.cols };
  }

  private tileAtKey(k: number): Tile | null {
    const { r, c } = this.cellOf(k);
    return this.grid[r][c];
  }
}

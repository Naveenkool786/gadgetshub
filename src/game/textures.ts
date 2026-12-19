import Phaser from 'phaser';
import { drawTile, drawWrap } from './art/tileArt';
import type { Special, Tile } from './logic/Board';

/** Rendered at 2× the on-screen cell size so tiles stay crisp when scaled. */
export const TILE_TEXTURE_SIZE = 160;

export function tileTextureKey(tile: Pick<Tile, 'type' | 'special'>): string {
  return tile.special === 'rainbow' ? 'tile-core' : `tile-${tile.type}-${tile.special}`;
}

export function wrapTextureKey(layers: number): string {
  return `wrap-${Math.min(layers, 2)}`;
}

function canvasTexture(scene: Phaser.Scene, key: string, size: number, draw: (g: CanvasRenderingContext2D, s: number) => void) {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, size, size);
  if (!tex) return;
  draw(tex.getContext(), size);
  tex.refresh();
}

/** Register every texture the board needs (idempotent per game). */
export function createBoardTextures(scene: Phaser.Scene, colors: number): void {
  const s = TILE_TEXTURE_SIZE;
  const specials: Special[] = ['none', 'lineH', 'lineV', 'bomb'];
  for (let type = 0; type < colors; type++) {
    for (const special of specials) canvasTexture(scene, tileTextureKey({ type, special }), s, (g, size) => drawTile(g, size, type, special));
  }
  canvasTexture(scene, 'tile-core', s, (g, size) => drawTile(g, size, 0, 'rainbow'));
  canvasTexture(scene, wrapTextureKey(1), s, (g, size) => drawWrap(g, size, 1));
  canvasTexture(scene, wrapTextureKey(2), s, (g, size) => drawWrap(g, size, 2));

  canvasTexture(scene, 'spark', 32, (g) => {
    const rg = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    rg.addColorStop(0, 'rgba(255,255,255,1)');
    rg.addColorStop(0.4, 'rgba(255,240,180,0.8)');
    rg.addColorStop(1, 'rgba(255,240,180,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, 32, 32);
  });
}

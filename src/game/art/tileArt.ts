/**
 * Original gadget artwork drawn with Canvas 2D. No Phaser import, so React
 * can also use it (goal icons) without pulling Phaser into the main bundle.
 */
import type { Special } from '../logic/Board';

type Ctx = CanvasRenderingContext2D;

interface TileStyle {
  name: string;
  top: string;
  bottom: string;
  icon: (g: Ctx, s: number) => void;
}

export function roundRect(g: Ctx, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

const WHITE = '#ffffff';

export const TILE_STYLES: TileStyle[] = [
  {
    name: 'Smartphone',
    top: '#60a5fa',
    bottom: '#1d4ed8',
    icon: (g, s) => {
      const w = s * 0.34;
      const h = s * 0.56;
      const x = (s - w) / 2;
      const y = (s - h) / 2;
      g.fillStyle = WHITE;
      roundRect(g, x, y, w, h, s * 0.06);
      g.fill();
      g.fillStyle = '#1e3a8a';
      roundRect(g, x + s * 0.03, y + s * 0.06, w - s * 0.06, h - s * 0.14, s * 0.025);
      g.fill();
      g.fillStyle = '#93c5fd';
      g.fillRect(x + s * 0.06, y + s * 0.1, w * 0.45, s * 0.03);
      g.fillStyle = WHITE;
      g.beginPath();
      g.arc(s / 2, y + h - s * 0.04, s * 0.018, 0, Math.PI * 2);
      g.fill();
    },
  },
  {
    name: 'Laptop',
    top: '#c084fc',
    bottom: '#6d28d9',
    icon: (g, s) => {
      const w = s * 0.52;
      const h = s * 0.32;
      const x = (s - w) / 2;
      const y = s * 0.28;
      g.fillStyle = WHITE;
      roundRect(g, x, y, w, h, s * 0.03);
      g.fill();
      g.fillStyle = '#4c1d95';
      roundRect(g, x + s * 0.025, y + s * 0.025, w - s * 0.05, h - s * 0.05, s * 0.015);
      g.fill();
      g.fillStyle = WHITE;
      g.beginPath();
      g.moveTo(x - s * 0.07, y + h + s * 0.02);
      g.lineTo(x + w + s * 0.07, y + h + s * 0.02);
      g.lineTo(x + w + s * 0.03, y + h + s * 0.09);
      g.lineTo(x - s * 0.03, y + h + s * 0.09);
      g.closePath();
      g.fill();
    },
  },
  {
    name: 'Headphones',
    top: '#f472b6',
    bottom: '#be185d',
    icon: (g, s) => {
      g.strokeStyle = WHITE;
      g.lineWidth = s * 0.06;
      g.lineCap = 'round';
      g.beginPath();
      g.arc(s / 2, s * 0.54, s * 0.22, Math.PI * 1.05, Math.PI * 1.95);
      g.stroke();
      g.fillStyle = WHITE;
      roundRect(g, s * 0.24, s * 0.5, s * 0.13, s * 0.2, s * 0.05);
      g.fill();
      roundRect(g, s * 0.63, s * 0.5, s * 0.13, s * 0.2, s * 0.05);
      g.fill();
    },
  },
  {
    name: 'Smartwatch',
    top: '#4ade80',
    bottom: '#15803d',
    icon: (g, s) => {
      g.fillStyle = WHITE;
      roundRect(g, s * 0.4, s * 0.18, s * 0.2, s * 0.64, s * 0.05);
      g.fill();
      g.beginPath();
      g.arc(s / 2, s / 2, s * 0.17, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#14532d';
      g.beginPath();
      g.arc(s / 2, s / 2, s * 0.13, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#86efac';
      g.lineWidth = s * 0.022;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(s / 2, s / 2);
      g.lineTo(s / 2, s * 0.41);
      g.moveTo(s / 2, s / 2);
      g.lineTo(s * 0.57, s * 0.53);
      g.stroke();
    },
  },
  {
    name: 'Smart TV',
    top: '#fdba74',
    bottom: '#ea580c',
    icon: (g, s) => {
      const w = s * 0.58;
      const h = s * 0.36;
      const x = (s - w) / 2;
      const y = s * 0.25;
      g.fillStyle = WHITE;
      roundRect(g, x, y, w, h, s * 0.035);
      g.fill();
      g.fillStyle = '#7c2d12';
      roundRect(g, x + s * 0.025, y + s * 0.025, w - s * 0.05, h - s * 0.05, s * 0.015);
      g.fill();
      g.fillStyle = WHITE;
      g.fillRect(s / 2 - s * 0.02, y + h, s * 0.04, s * 0.07);
      roundRect(g, s / 2 - s * 0.13, y + h + s * 0.07, s * 0.26, s * 0.04, s * 0.02);
      g.fill();
    },
  },
  {
    name: 'Camera',
    top: '#fde047',
    bottom: '#ca8a04',
    icon: (g, s) => {
      g.fillStyle = WHITE;
      roundRect(g, s * 0.37, s * 0.27, s * 0.16, s * 0.08, s * 0.02);
      g.fill();
      roundRect(g, s * 0.22, s * 0.33, s * 0.56, s * 0.38, s * 0.07);
      g.fill();
      g.fillStyle = '#713f12';
      g.beginPath();
      g.arc(s / 2, s * 0.52, s * 0.13, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#fef08a';
      g.beginPath();
      g.arc(s / 2, s * 0.52, s * 0.07, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ca8a04';
      g.beginPath();
      g.arc(s * 0.69, s * 0.41, s * 0.025, 0, Math.PI * 2);
      g.fill();
    },
  },
];

function body(g: Ctx, s: number, top: string, bottom: string) {
  const pad = s * 0.05;
  g.fillStyle = 'rgba(15, 23, 42, 0.28)';
  roundRect(g, pad, pad + s * 0.04, s - pad * 2, s - pad * 2, s * 0.2);
  g.fill();
  const grad = g.createLinearGradient(0, pad, 0, s - pad);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  g.fillStyle = grad;
  roundRect(g, pad, pad, s - pad * 2, s - pad * 2, s * 0.2);
  g.fill();
}

function gloss(g: Ctx, s: number) {
  const pad = s * 0.05;
  const grad = g.createLinearGradient(0, pad, 0, s * 0.5);
  grad.addColorStop(0, 'rgba(255,255,255,0.55)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  roundRect(g, pad + s * 0.04, pad + s * 0.03, s - pad * 2 - s * 0.08, s * 0.38, s * 0.16);
  g.fill();
}

/** Line Blaster: energy stripes plus arrowheads pointing along the blast. */
function lineOverlay(g: Ctx, s: number, horizontal: boolean) {
  g.save();
  if (!horizontal) {
    g.translate(s / 2, s / 2);
    g.rotate(Math.PI / 2);
    g.translate(-s / 2, -s / 2);
  }
  g.fillStyle = 'rgba(255,255,255,0.5)';
  for (const y of [0.22, 0.47, 0.72]) g.fillRect(s * 0.09, s * y, s * 0.82, s * 0.065);
  g.fillStyle = WHITE;
  g.strokeStyle = 'rgba(30,27,75,0.55)';
  g.lineWidth = s * 0.015;
  for (const dir of [-1, 1]) {
    const x = s / 2 + dir * s * 0.4;
    g.beginPath();
    g.moveTo(x, s / 2);
    g.lineTo(x - dir * s * 0.14, s / 2 - s * 0.12);
    g.lineTo(x - dir * s * 0.14, s / 2 + s * 0.12);
    g.closePath();
    g.fill();
    g.stroke();
  }
  g.restore();
}

/** Bomb: glowing ring and sparks around the gadget. */
function bombOverlay(g: Ctx, s: number) {
  const glow = g.createRadialGradient(s / 2, s / 2, s * 0.1, s / 2, s / 2, s * 0.45);
  glow.addColorStop(0, 'rgba(255,255,255,0.45)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, s, s);
  g.strokeStyle = WHITE;
  g.lineWidth = s * 0.045;
  g.setLineDash([s * 0.07, s * 0.05]);
  g.beginPath();
  g.arc(s / 2, s / 2, s * 0.36, 0, Math.PI * 2);
  g.stroke();
  g.setLineDash([]);
  g.fillStyle = '#fde047';
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    star(g, s / 2 + Math.cos(a) * s * 0.36, s / 2 + Math.sin(a) * s * 0.36, s * 0.07);
  }
}

function star(g: Ctx, x: number, y: number, r: number) {
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const rr = i % 2 === 0 ? r : r * 0.4;
    const a = (i * Math.PI) / 4;
    g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath();
  g.fill();
}

/** Power Core: multicoloured energy disc with a lightning core. */
export function drawPowerCore(g: Ctx, s: number) {
  body(g, s, '#334155', '#0f172a');
  const cx = s / 2;
  const cy = s / 2;
  const r = s * 0.33;
  TILE_STYLES.forEach((st, i) => {
    const a0 = (i / TILE_STYLES.length) * Math.PI * 2 - Math.PI / 2;
    const a1 = ((i + 1) / TILE_STYLES.length) * Math.PI * 2 - Math.PI / 2;
    g.fillStyle = st.top;
    g.beginPath();
    g.moveTo(cx, cy);
    g.arc(cx, cy, r, a0, a1);
    g.closePath();
    g.fill();
  });
  const core = g.createRadialGradient(cx, cy, 0, cx, cy, r * 0.6);
  core.addColorStop(0, WHITE);
  core.addColorStop(1, 'rgba(255,255,255,0.75)');
  g.fillStyle = core;
  g.beginPath();
  g.arc(cx, cy, r * 0.55, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#f59e0b';
  g.beginPath();
  g.moveTo(cx + s * 0.03, cy - s * 0.13);
  g.lineTo(cx - s * 0.08, cy + s * 0.02);
  g.lineTo(cx, cy + s * 0.02);
  g.lineTo(cx - s * 0.03, cy + s * 0.13);
  g.lineTo(cx + s * 0.08, cy - s * 0.02);
  g.lineTo(cx, cy - s * 0.02);
  g.closePath();
  g.fill();
  gloss(g, s);
}

export function drawTile(g: Ctx, s: number, type: number, special: Special = 'none') {
  if (special === 'rainbow') {
    drawPowerCore(g, s);
    return;
  }
  const style = TILE_STYLES[type];
  body(g, s, style.top, style.bottom);
  gloss(g, s);
  if (special === 'lineH' || special === 'lineV') lineOverlay(g, s, special === 'lineH');
  if (special === 'bomb') bombOverlay(g, s);
  style.icon(g, s);
}

/** Bubble-wrap packaging over a cell. Two layers add a strip of packing tape. */
export function drawWrap(g: Ctx, s: number, layers: number) {
  const pad = s * 0.02;
  g.fillStyle = layers >= 2 ? 'rgba(224, 242, 254, 0.62)' : 'rgba(224, 242, 254, 0.42)';
  roundRect(g, pad, pad, s - pad * 2, s - pad * 2, s * 0.18);
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.85)';
  g.lineWidth = s * 0.03;
  g.stroke();
  const n = 4;
  const step = (s - pad * 2) / n;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const x = pad + step * (i + 0.5) + (j % 2 ? step * 0.15 : -step * 0.15);
      const y = pad + step * (j + 0.5);
      g.fillStyle = 'rgba(255,255,255,0.5)';
      g.beginPath();
      g.arc(x, y, step * 0.28, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.95)';
      g.beginPath();
      g.arc(x - step * 0.09, y - step * 0.09, step * 0.08, 0, Math.PI * 2);
      g.fill();
    }
  }
  if (layers >= 2) {
    g.save();
    g.translate(s / 2, s / 2);
    g.rotate(-Math.PI / 4);
    g.fillStyle = 'rgba(217, 119, 6, 0.85)';
    g.fillRect(-s * 0.75, -s * 0.09, s * 1.5, s * 0.18);
    g.fillStyle = 'rgba(255, 237, 213, 0.5)';
    g.fillRect(-s * 0.75, -s * 0.09, s * 1.5, s * 0.04);
    g.restore();
  }
}

// ---------- data URLs for React icons ----------

const urlCache = new Map<string, string>();

function toDataUrl(key: string, size: number, draw: (g: Ctx, s: number) => void): string {
  const cached = urlCache.get(key);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d');
  if (!g) return '';
  draw(g, size);
  const url = canvas.toDataURL('image/png');
  urlCache.set(key, url);
  return url;
}

export function tileIconUrl(type: number, special: Special = 'none', size = 96): string {
  return toDataUrl(`t${type}${special}${size}`, size, (g, s) => drawTile(g, s, type, special));
}

export function wrapIconUrl(size = 96): string {
  return toDataUrl(`w${size}`, size, (g, s) => {
    body(g, s, '#94a3b8', '#475569');
    drawWrap(g, s, 2);
  });
}

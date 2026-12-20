/**
 * Smartphone Gallery living scene artwork: flat illustrated SVG in a 1000 × 600 space.
 * Every piece is original. Each built spot has three designs (index 0–2).
 */
import type { ReactNode } from 'react';

interface Palette {
  wall: string;
  wallLow: string;
  trim: string;
  base: string;
  floor: string;
  floorLine: string;
  ceiling: string;
  signBg: string;
  signText: string;
  signGlow?: string;
}

const BASE: Palette = {
  wall: '#efe6d4',
  wallLow: '#ddcfb4',
  trim: '#c4b08c',
  base: '#a88d66',
  floor: '#c99d6c',
  floorLine: '#a77e52',
  ceiling: '#d8caae',
  signBg: '#b08a5a',
  signText: '#3b2a18',
};

const MAKEOVERS: Palette[] = [
  // Ocean Blue
  { wall: '#d6ecf7', wallLow: '#8cc5e3', trim: '#ffffff', base: '#4f8fb8', floor: '#eef4f8', floorLine: '#c9d8e3', ceiling: '#bcdcee', signBg: '#1e3a8a', signText: '#ffffff', signGlow: '#60a5fa' },
  // Sunset Coral
  { wall: '#ffe8dc', wallLow: '#f7a98f', trim: '#fff7f2', base: '#d9785c', floor: '#ecc9a4', floorLine: '#cfa47c', ceiling: '#ffd5c2', signBg: '#e8596b', signText: '#fff7ed', signGlow: '#fda4af' },
  // Midnight Tech
  { wall: '#262a52', wallLow: '#353d7c', trim: '#22d3ee', base: '#111327', floor: '#1b1d38', floorLine: '#2c3060', ceiling: '#1a1c3a', signBg: '#0b0c1d', signText: '#67e8f9', signGlow: '#e879f9' },
];

const SCREEN_COLORS = ['#60a5fa', '#f472b6', '#34d399', '#fbbf24', '#a78bfa', '#fb7185'];

/** Shared gradients and glows. Render once per <svg>. */
export function SceneDefs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#9fd6ff" />
        <stop offset="1" stopColor="#e6f6ff" />
      </linearGradient>
      <linearGradient id={`${id}-cone`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff7d6" stopOpacity="0.75" />
        <stop offset="1" stopColor="#fff7d6" stopOpacity="0" />
      </linearGradient>
      <radialGradient id={`${id}-warm`}>
        <stop offset="0" stopColor="#ffe9a8" stopOpacity="0.9" />
        <stop offset="1" stopColor="#ffe9a8" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${id}-chrome`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f1f5f9" />
        <stop offset="1" stopColor="#94a3b8" />
      </linearGradient>
      <linearGradient id={`${id}-screen`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#818cf8" />
        <stop offset="0.5" stopColor="#ec4899" />
        <stop offset="1" stopColor="#f97316" />
      </linearGradient>
      <filter id={`${id}-glow`} x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="4" />
      </filter>
    </defs>
  );
}

/** Walls, floor, door, sign. `makeover` = chosen makeover design, or null before that upgrade. */
export function Room({ id, makeover, cleared }: { id: string; makeover: number | null; cleared: boolean }) {
  const p = makeover === null ? BASE : MAKEOVERS[makeover];
  const planks: ReactNode[] = [];
  for (let row = 0; row < 8; row++) {
    const y = 346 + row * 33;
    planks.push(<line key={`r${row}`} x1="0" y1={y} x2="1000" y2={y} stroke={p.floorLine} strokeWidth="2" opacity="0.55" />);
    for (let k = 0; k < 6; k++) {
      const x = ((row % 2) * 90 + k * 180) % 1000;
      planks.push(<line key={`j${row}-${k}`} x1={x} y1={y} x2={x} y2={y + 33} stroke={p.floorLine} strokeWidth="2" opacity="0.45" />);
    }
  }
  const midnight = makeover === 2;
  return (
    <g>
      <rect x="0" y="0" width="1000" height="346" fill={p.wall} />
      <rect x="0" y="250" width="1000" height="90" fill={p.wallLow} />
      <rect x="0" y="246" width="1000" height="6" fill={p.trim} />
      <rect x="0" y="0" width="1000" height="22" fill={p.ceiling} />
      <rect x="0" y="334" width="1000" height="14" fill={p.base} />
      <rect x="0" y="346" width="1000" height="254" fill={p.floor} />
      {planks}
      {midnight && <rect x="0" y="246" width="1000" height="4" fill="#22d3ee" filter={`url(#${id}-glow)`} opacity="0.9" />}

      {/* Shop door with the street outside */}
      <rect x="22" y="104" width="132" height="240" rx="6" fill={midnight ? '#0f1024' : '#6b5137'} />
      <rect x="34" y="116" width="108" height="222" rx="3" fill={`url(#${id}-sky)`} />
      <rect x="40" y="232" width="34" height="106" fill="#c7d2fe" opacity="0.8" />
      <rect x="82" y="210" width="28" height="128" fill="#a5b4fc" opacity="0.8" />
      <rect x="112" y="250" width="26" height="88" fill="#c7d2fe" opacity="0.7" />
      <circle cx="58" cy="226" r="16" fill="#86efac" opacity="0.85" />
      <rect x="56" y="236" width="4" height="22" fill="#78716c" />
      <rect x="34" y="116" width="108" height="222" rx="3" fill="#ffffff" opacity="0.18" />
      <line x1="88" y1="116" x2="88" y2="338" stroke={midnight ? '#1f2347' : '#6b5137'} strokeWidth="4" />
      <circle cx="80" cy="236" r="4" fill="#facc15" />
      <rect x="54" y="140" width="68" height="24" rx="5" fill={cleared ? '#16a34a' : '#dc2626'} />
      <text x="88" y="157" textAnchor="middle" fontSize="13" fontWeight="800" fill="#fff" fontFamily="Arial, sans-serif">
        {cleared ? 'OPEN' : 'CLOSED'}
      </text>

      {/* Poster and clock */}
      <g transform="translate(372 128)">
        <rect width="104" height="100" rx="6" fill={midnight ? '#13152e' : '#ffffff'} stroke={p.trim} strokeWidth="4" />
        <rect x="38" y="14" width="28" height="56" rx="6" fill="#111827" />
        <rect x="41" y="19" width="22" height="46" rx="3" fill={`url(#${id}-screen)`} />
        <rect x="16" y="78" width="72" height="8" rx="4" fill={midnight ? '#67e8f9' : '#ec4899'} opacity="0.8" />
      </g>
      <g transform="translate(560 178)">
        <circle r="26" fill={midnight ? '#13152e' : '#ffffff'} stroke={p.trim} strokeWidth="5" />
        <line x1="0" y1="0" x2="0" y2="-15" stroke={midnight ? '#e0f2fe' : '#334155'} strokeWidth="3" strokeLinecap="round" />
        <line x1="0" y1="0" x2="11" y2="5" stroke={midnight ? '#e0f2fe' : '#334155'} strokeWidth="3" strokeLinecap="round" />
      </g>

      {/* Shop sign */}
      <g transform={cleared ? undefined : 'rotate(-4 500 68)'}>
        {p.signGlow && <rect x="330" y="30" width="340" height="74" rx="16" fill={p.signGlow} filter={`url(#${id}-glow)`} opacity="0.7" />}
        <rect x="336" y="36" width="328" height="62" rx="14" fill={p.signBg} />
        <text x="500" y="77" textAnchor="middle" fontSize="26" fontWeight="900" textLength="290" lengthAdjust="spacingAndGlyphs" fill={p.signText} fontFamily="Arial, sans-serif" opacity={cleared ? 1 : 0.55}>
          SMARTPHONE GALLERY
        </text>
      </g>

      {/* Before the clean-up: stains, cobwebs, a crack */}
      {!cleared && (
        <g opacity="0.75">
          <ellipse cx="250" cy="170" rx="46" ry="28" fill="#8b6b43" opacity="0.18" />
          <ellipse cx="860" cy="210" rx="60" ry="34" fill="#8b6b43" opacity="0.16" />
          <path d="M700 40 l18 40 l-10 24 l22 46" stroke="#8b7355" strokeWidth="3" fill="none" />
          <path d="M1000 22 l-70 0 M1000 22 l-60 40 M1000 22 l-20 70 M960 22 q-6 22 -40 24 M990 52 q-20 0 -30 30" stroke="#ffffff" strokeWidth="2" fill="none" opacity="0.8" />
          <path d="M160 22 l60 0 M160 22 l50 34 M190 22 q-4 18 -24 22" stroke="#ffffff" strokeWidth="2" fill="none" opacity="0.7" />
        </g>
      )}
    </g>
  );
}

/** Boxes, a tarp, a ladder and dust: what "Clear the space" removes. */
export function Clutter() {
  const box = (x: number, y: number, w: number, h: number, key: string, shade = '#c8915b') => (
    <g key={key}>
      <rect x={x} y={y} width={w} height={h} rx="4" fill={shade} stroke="#8a5a2e" strokeWidth="3" />
      <rect x={x + w / 2 - 7} y={y} width="14" height={h} fill="#e8c38f" opacity="0.8" />
      <path d={`M${x + 10} ${y + h - 18} h22`} stroke="#8a5a2e" strokeWidth="3" />
    </g>
  );
  return (
    <g>
      {box(396, 440, 92, 70, 'b1')}
      {box(484, 452, 76, 58, 'b2', '#d39c64')}
      {box(420, 384, 70, 58, 'b3', '#d6a46d')}
      {box(498, 408, 52, 46, 'b4')}
      <path d="M660 510 q10 -96 70 -100 q80 -6 96 100 z" fill="#64748b" />
      <path d="M690 470 q40 -30 100 6" stroke="#475569" strokeWidth="4" fill="none" />
      <g transform="rotate(14 900 340)">
        <rect x="880" y="200" width="8" height="300" fill="#a16207" />
        <rect x="930" y="200" width="8" height="300" fill="#a16207" />
        {[240, 290, 340, 390, 440].map((y) => (
          <rect key={y} x="880" y={y} width="58" height="7" fill="#ca8a04" />
        ))}
      </g>
      <g transform="translate(286 440)">
        <rect x="0" y="0" width="46" height="8" fill="#7c4a2a" transform="rotate(-18)" />
        <rect x="6" y="6" width="6" height="58" fill="#7c4a2a" />
        <rect x="34" y="-6" width="6" height="40" fill="#7c4a2a" transform="rotate(24 37 14)" />
      </g>
      {[
        [360, 548, 18],
        [610, 556, 14],
        [820, 560, 20],
        [250, 566, 12],
      ].map(([x, y, r]) => (
        <g key={`${x}`} opacity="0.65">
          <circle cx={x} cy={y} r={r} fill="#b8ab98" />
          <circle cx={x + r} cy={y + 2} r={r * 0.7} fill="#c7bba9" />
        </g>
      ))}
      <rect x="580" y="540" width="26" height="18" fill="#fefce8" transform="rotate(12 593 549)" />
      <rect x="720" y="566" width="22" height="16" fill="#fef9c3" transform="rotate(-20 731 574)" />
    </g>
  );
}

const phonesRow = (x: number, y: number, count: number, gap: number, keyBase: string, dark = false) =>
  Array.from({ length: count }, (_, i) => (
    <g key={`${keyBase}${i}`} transform={`translate(${x + i * gap} ${y})`}>
      <rect x="-9" y="-30" width="18" height="30" rx="4" fill={dark ? '#e5e7eb' : '#111827'} />
      <rect x="-7" y="-27" width="14" height="23" rx="2" fill={SCREEN_COLORS[(i + keyBase.length) % SCREEN_COLORS.length]} />
      <rect x="-6" y="0" width="12" height="3" rx="1" fill={dark ? '#94a3b8' : '#475569'} />
    </g>
  ));

/** Two glass display tables with phones. */
export function Tables({ id, design }: { id: string; design: number }) {
  const table = (x: number, key: string) => {
    if (design === 1) {
      // Studio White plinths
      return (
        <g key={key}>
          <rect x={x} y="428" width="128" height="66" rx="16" fill="#ffffff" />
          <rect x={x} y="470" width="128" height="24" rx="12" fill="#e2e8f0" />
          <rect x={x + 6} y="430" width="116" height="6" rx="3" fill="#f8fafc" />
          {phonesRow(x + 26, 428, 4, 26, `${key}s`)}
        </g>
      );
    }
    if (design === 2) {
      // Neon Edge
      return (
        <g key={key}>
          <rect x={x + 12} y="436" width="104" height="58" rx="6" fill="#111827" />
          <rect x={x} y="426" width="128" height="12" rx="5" fill="#1f2937" />
          <rect x={x} y="436" width="128" height="4" fill="#e879f9" filter={`url(#${id}-glow)`} />
          <rect x={x} y="436" width="128" height="3" fill="#f0abfc" />
          <rect x={x + 12} y="490" width="104" height="3" fill="#22d3ee" />
          {phonesRow(x + 26, 426, 4, 26, `${key}n`)}
        </g>
      );
    }
    // Classic Oak with a glass top
    return (
      <g key={key}>
        <rect x={x + 8} y="436" width="10" height="58" fill="#8b5a2b" />
        <rect x={x + 110} y="436" width="10" height="58" fill="#8b5a2b" />
        <rect x={x + 8} y="470" width="112" height="8" fill="#a0693a" />
        <rect x={x} y="426" width="128" height="12" rx="3" fill="#bfe9ff" opacity="0.85" stroke="#ffffff" strokeWidth="2" />
        {phonesRow(x + 26, 426, 4, 26, `${key}o`)}
      </g>
    );
  };
  return (
    <g>
      <ellipse cx="300" cy="496" rx="74" ry="6" fill="#000" opacity="0.12" />
      <ellipse cx="450" cy="496" rx="74" ry="6" fill="#000" opacity="0.12" />
      {table(236, 'ta')}
      {table(386, 'tb')}
    </g>
  );
}

/** Comparison bar: counter with tablets and a wall screen. */
export function CompareBar({ id, design }: { id: string; design: number }) {
  const body = ['#5b3a29', '#5eead4', `url(#${id}-chrome)`][design];
  const top = ['#7a4f36', '#f0fdfa', '#e2e8f0'][design];
  const accent = ['#d4a24c', '#14b8a6', '#38bdf8'][design];
  const frame = ['#1f2937', '#ffffff', '#cbd5e1'][design];
  return (
    <g>
      {/* Wall screen comparing two phones */}
      <rect x="682" y="140" width="232" height="140" rx="10" fill={frame} />
      <rect x="692" y="150" width="212" height="120" rx="6" fill="#0f172a" />
      <rect x="716" y="166" width="40" height="78" rx="8" fill="#334155" />
      <rect x="720" y="171" width="32" height="64" rx="5" fill="#60a5fa" />
      <rect x="840" y="166" width="40" height="78" rx="8" fill="#334155" />
      <rect x="844" y="171" width="32" height="64" rx="5" fill="#f472b6" />
      <text x="798" y="214" textAnchor="middle" fontSize="24" fontWeight="900" fill="#facc15" fontFamily="Arial, sans-serif">
        VS
      </text>
      <rect x="770" y="236" width="56" height="6" rx="3" fill="#34d399" />
      <rect x="770" y="248" width="40" height="6" rx="3" fill="#fbbf24" />
      {/* Counter */}
      <ellipse cx="790" cy="497" rx="150" ry="7" fill="#000" opacity="0.12" />
      <rect x="652" y="420" width="276" height="74" rx={design === 1 ? 26 : 6} fill={body} />
      <rect x="642" y="406" width="296" height="18" rx={design === 1 ? 9 : 4} fill={top} />
      <rect x="652" y="440" width="276" height="5" fill={accent} opacity="0.9" />
      {design === 2 && <rect x="652" y="440" width="276" height="5" fill={accent} filter={`url(#${id}-glow)`} />}
      {[700, 790, 880].map((x, i) => (
        <g key={x} transform={`translate(${x} 406)`}>
          <rect x="-4" y="-6" width="8" height="6" fill="#475569" />
          <rect x="-26" y="-44" width="52" height="38" rx="5" fill="#111827" transform="rotate(-8)" />
          <rect x="-22" y="-40" width="44" height="30" rx="3" fill={SCREEN_COLORS[(i + 2) % SCREEN_COLORS.length]} transform="rotate(-8)" />
        </g>
      ))}
    </g>
  );
}

/** Featured product stand by the door. */
export function FeatureStand({ id, design }: { id: string; design: number }) {
  const bigPhone = (y: number) => (
    <g>
      <rect x="192" y={y} width="48" height="88" rx="10" fill="#0f172a" />
      <rect x="196" y={y + 5} width="40" height="76" rx="6" fill={`url(#${id}-screen)`} />
      <circle cx="216" cy={y + 18} r="6" fill="#ffffff" opacity="0.5" />
    </g>
  );
  if (design === 1) {
    // Floating Ring
    return (
      <g>
        <ellipse cx="216" cy="496" rx="44" ry="8" fill="#000" opacity="0.15" />
        <ellipse cx="216" cy="490" rx="38" ry="10" fill="#1f2937" />
        <ellipse cx="216" cy="486" rx="30" ry="7" fill="#22d3ee" opacity="0.6" filter={`url(#${id}-glow)`} />
        <g className="living-float">{bigPhone(350)}</g>
        <ellipse cx="216" cy="396" rx="62" ry="16" fill="none" stroke="#22d3ee" strokeWidth="5" opacity="0.9" />
        <ellipse cx="216" cy="396" rx="62" ry="16" fill="none" stroke="#67e8f9" strokeWidth="8" filter={`url(#${id}-glow)`} />
        {[
          [170, 360],
          [262, 372],
          [244, 336],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="3" fill="#a5f3fc" />
        ))}
      </g>
    );
  }
  if (design === 2) {
    // Crystal Tower
    return (
      <g>
        <ellipse cx="216" cy="497" rx="48" ry="7" fill="#000" opacity="0.15" />
        <rect x="174" y="470" width="84" height="26" rx="4" fill="#e0e7ff" />
        <rect x="178" y="326" width="76" height="146" rx="6" fill="#c7d2fe" opacity="0.45" stroke="#ffffff" strokeWidth="3" />
        <rect x="204" y="444" width="24" height="26" fill="#a5b4fc" />
        {bigPhone(356)}
        <path d="M186 334 l18 0 l-14 120 l-10 0 z" fill="#ffffff" opacity="0.4" />
      </g>
    );
  }
  // Spotlight Pedestal
  return (
    <g>
      <polygon points="196,22 236,22 286,500 146,500" fill={`url(#${id}-cone)`} opacity="0.7" />
      <ellipse cx="216" cy="497" rx="50" ry="8" fill="#000" opacity="0.15" />
      <rect x="180" y="424" width="72" height="72" fill="#f8fafc" />
      <ellipse cx="216" cy="496" rx="36" ry="7" fill="#e2e8f0" />
      <ellipse cx="216" cy="424" rx="36" ry="8" fill="#ffffff" />
      <rect x="184" y="444" width="64" height="6" fill="#facc15" />
      {bigPhone(332)}
    </g>
  );
}

/** Ceiling lights. `design` null = the old bare bulb. */
export function Lights({ id, design }: { id: string; design: number | null }) {
  if (design === null) {
    return (
      <g>
        <line x1="520" y1="22" x2="520" y2="74" stroke="#57534e" strokeWidth="3" />
        <circle cx="520" cy="84" r="34" fill={`url(#${id}-warm)`} opacity="0.5" />
        <circle cx="520" cy="84" r="11" fill="#fef9c3" stroke="#a8a29e" strokeWidth="2" />
      </g>
    );
  }
  if (design === 1) {
    // LED strips
    return (
      <g>
        <rect x="0" y="22" width="1000" height="5" fill="#67e8f9" filter={`url(#${id}-glow)`} />
        <rect x="0" y="22" width="1000" height="3" fill="#cffafe" />
        <rect x="326" y="108" width="348" height="4" rx="2" fill="#a5f3fc" filter={`url(#${id}-glow)`} />
        <rect x="326" y="108" width="348" height="3" rx="2" fill="#ecfeff" />
        <rect x="0" y="340" width="1000" height="4" fill="#67e8f9" opacity="0.7" filter={`url(#${id}-glow)`} />
      </g>
    );
  }
  if (design === 2) {
    // Pendant lamps
    return (
      <g>
        {[300, 520, 760].map((x) => (
          <g key={x}>
            <line x1={x} y1="22" x2={x} y2="96" stroke="#334155" strokeWidth="2" />
            <circle cx={x} cy="112" r="64" fill={`url(#${id}-warm)`} opacity="0.75" />
            <path d={`M${x - 24} 112 a24 24 0 0 1 48 0 z`} fill="#f59e0b" />
            <ellipse cx={x} cy="113" rx="16" ry="5" fill="#fef3c7" />
          </g>
        ))}
      </g>
    );
  }
  // Warm spotlights
  return (
    <g>
      {[300, 520, 780].map((x) => (
        <g key={x}>
          <polygon points={`${x - 12},34 ${x + 12},34 ${x + 90},500 ${x - 90},500`} fill={`url(#${id}-cone)`} opacity="0.55" />
          <rect x={x - 16} y="22" width="32" height="16" rx="4" fill="#1f2937" />
          <ellipse cx={x} cy="38" rx="12" ry="4" fill="#fef9c3" />
        </g>
      ))}
    </g>
  );
}

/** Dimness over the whole room: dark before the clean-up, softer until better lights. */
export function Dimmer({ cleared, lit }: { cleared: boolean; lit: boolean }) {
  const opacity = !cleared ? 0.2 : lit ? 0 : 0.07;
  return opacity ? <rect x="0" y="0" width="1000" height="600" fill="#0b0820" opacity={opacity} pointerEvents="none" /> : null;
}

/* ---------------- Characters ---------------- */

export type Pose = 'idle' | 'walk' | 'work' | 'cheer';

/** Tara, the shopkeeper. Drawn around her feet at (0, 0), facing right. */
export function Shopkeeper({ pose }: { pose: Pose }) {
  return (
    <g className={`living-tara pose-${pose}`}>
      <ellipse cx="0" cy="0" rx="28" ry="6" fill="#000" opacity="0.18" />
      <g className="living-tara__body">
        <g className="living-tara__leg living-tara__leg--back">
          <rect x="-11" y="-64" width="10" height="60" rx="4" fill="#1e3a5f" />
          <ellipse cx="-5" cy="-3" rx="9" ry="5" fill="#f8fafc" />
        </g>
        <g className="living-tara__leg living-tara__leg--front">
          <rect x="1" y="-64" width="10" height="60" rx="4" fill="#27476f" />
          <ellipse cx="8" cy="-3" rx="9" ry="5" fill="#ffffff" />
        </g>
        <g className="living-tara__arm living-tara__arm--back">
          <rect x="-24" y="-110" width="10" height="26" rx="5" fill="#0f9e8f" />
          <rect x="-23" y="-88" width="8" height="24" rx="4" fill="#8d5a3b" />
          <circle cx="-19" cy="-62" r="5" fill="#8d5a3b" />
        </g>
        <rect x="-20" y="-114" width="40" height="56" rx="12" fill="#14b8a6" />
        <path d="M-9 -114 L0 -100 L9 -114 Z" fill="#0f766e" />
        <rect x="-20" y="-66" width="40" height="8" rx="3" fill="#1e3a5f" />
        <path d="M-6 -112 L0 -84 L6 -112" stroke="#f97316" strokeWidth="2" fill="none" />
        <rect x="-6" y="-86" width="12" height="15" rx="2" fill="#ffffff" />
        <circle cx="0" cy="-80" r="3.5" fill="#ec4899" />
        <rect x="-3" y="-124" width="8" height="12" fill="#7a4b30" />
        <circle cx="1" cy="-138" r="19" fill="#8d5a3b" />
        <path d="M-19 -140 q2 -22 22 -21 q18 1 18 18 q-8 -9 -22 -8 q-10 1 -18 11 z" fill="#1c1917" />
        <circle cx="-12" cy="-158" r="9" fill="#1c1917" />
        <g className="living-tara__eyes">
          <circle cx="7" cy="-139" r="2.2" fill="#1c1917" />
          <circle cx="15" cy="-139" r="2.2" fill="#1c1917" />
        </g>
        <rect x="2" y="-144" width="9" height="8" rx="3" fill="none" stroke="#1e293b" strokeWidth="1.8" />
        <rect x="12" y="-144" width="8" height="8" rx="3" fill="none" stroke="#1e293b" strokeWidth="1.8" />
        <path d="M8 -128 q5 4 10 0" stroke="#5b2c16" strokeWidth="2" fill="none" strokeLinecap="round" />
        <circle cx="0" cy="-132" r="3" fill="#f472b6" opacity="0.35" />
        <g className="living-tara__arm living-tara__arm--front">
          <rect x="13" y="-110" width="10" height="26" rx="5" fill="#14b8a6" />
          <rect x="14" y="-88" width="8" height="24" rx="4" fill="#9a6543" />
          <circle cx="18" cy="-62" r="5" fill="#9a6543" />
          <g className="living-tara__tool">
            <rect x="16" y="-82" width="5" height="22" rx="2" fill="#64748b" />
            <rect x="10" y="-86" width="17" height="8" rx="2" fill="#f59e0b" />
          </g>
        </g>
      </g>
    </g>
  );
}

/** Bolt, the robot pet. Drawn around the floor point under it. */
export function RobotPet({ happy }: { happy: boolean }) {
  return (
    <g className={`living-bolt${happy ? ' is-happy' : ''}`}>
      <ellipse className="living-bolt__shadow" cx="0" cy="0" rx="18" ry="4" fill="#000" opacity="0.18" />
      <g className="living-bolt__body">
        <ellipse cx="0" cy="-28" rx="9" ry="4" fill="#67e8f9" opacity="0.7" />
        <rect className="living-bolt__fin living-bolt__fin--l" x="-29" y="-64" width="9" height="18" rx="4" fill="#cbd5e1" />
        <rect className="living-bolt__fin living-bolt__fin--r" x="20" y="-64" width="9" height="18" rx="4" fill="#cbd5e1" />
        <rect x="-22" y="-76" width="44" height="44" rx="16" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
        <rect x="-16" y="-70" width="32" height="22" rx="8" fill="#0f172a" />
        {happy ? (
          <g stroke="#67e8f9" strokeWidth="3" fill="none" strokeLinecap="round">
            <path d="M-11 -57 l4 -5 l4 5" />
            <path d="M3 -57 l4 -5 l4 5" />
          </g>
        ) : (
          <g className="living-bolt__eyes" fill="#67e8f9">
            <rect x="-11" y="-64" width="6" height="9" rx="3" />
            <rect x="5" y="-64" width="6" height="9" rx="3" />
          </g>
        )}
        <line x1="0" y1="-76" x2="0" y2="-88" stroke="#94a3b8" strokeWidth="3" />
        <circle className="living-bolt__tip" cx="0" cy="-90" r="4.5" fill="#f97316" />
        <rect x="-8" y="-42" width="16" height="4" rx="2" fill="#38bdf8" opacity="0.8" />
      </g>
    </g>
  );
}

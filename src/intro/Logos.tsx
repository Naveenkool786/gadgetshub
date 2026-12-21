/**
 * GadgetsHub logos (original artwork). Three styles shown in turn by the intro.
 * Each is a 620 × 440 SVG; CSS classes drive their animations (see intro.css).
 */
const FONT = "'Lilita One', 'Baloo 2', sans-serif";

/** A · Circuit G: app-icon badge whose G turns into a circuit trace. */
export function LogoCircuit() {
  return (
    <svg className="logo logo--circuit" viewBox="0 0 620 440" role="img" aria-label="GadgetsHub">
      <defs>
        <linearGradient id="lg-a-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fb923c" />
          <stop offset=".5" stopColor="#ec4899" />
          <stop offset="1" stopColor="#8b5cf6" />
        </linearGradient>
        <linearGradient id="lg-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fef08a" />
          <stop offset=".55" stopColor="#facc15" />
          <stop offset="1" stopColor="#f59e0b" />
        </linearGradient>
        <filter id="lg-sh" x="-20%" y="-20%" width="140%" height="160%">
          <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#000" floodOpacity=".45" />
        </filter>
      </defs>
      <g className="logo__icon" filter="url(#lg-sh)">
        <g transform="translate(230 40)">
          <rect width="160" height="160" rx="40" fill="url(#lg-a-bg)" />
          <path d="M14 52 Q14 14 52 14 H108 Q146 14 146 52" fill="#fff" opacity=".22" />
          <text x="76" y="122" textAnchor="middle" fontFamily={FONT} fontSize="118" fill="#fff">
            G
          </text>
          <path className="logo__trace" d="M96 92 H132 V60" stroke="#fff" strokeWidth="7" fill="none" strokeLinecap="round" />
          <circle className="logo__node" cx="132" cy="56" r="9" fill="#fde047" stroke="#fff" strokeWidth="4" />
          <circle cx="30" cy="130" r="6" fill="#fde047" />
          <path d="M30 130 H46" stroke="#fde047" strokeWidth="4" />
        </g>
      </g>
      <g className="logo__word" filter="url(#lg-sh)">
        <text x="310" y="300" textAnchor="middle" fontFamily={FONT} fontSize="84" stroke="#3b0764" strokeWidth="14" paintOrder="stroke" strokeLinejoin="round" fill="#fff">
          Gadgets<tspan fill="url(#lg-gold)">Hub</tspan>
        </text>
      </g>
      <text className="logo__tag" x="310" y="360" textAnchor="middle" fontWeight="800" fontSize="22" letterSpacing="5" fill="#c4b5fd">
        MATCH · COLLECT · BUILD
      </text>
    </svg>
  );
}

/** B · Candy Banner: smiling phone mascot over arched candy lettering and a ribbon. */
export function LogoCandy({ id = 'b' }: { id?: string }) {
  return (
    <svg className="logo logo--candy" viewBox="0 0 620 440" role="img" aria-label="GadgetsHub">
      <defs>
        <linearGradient id={`lg-${id}-candy`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff7ae" />
          <stop offset=".45" stopColor="#fbbf24" />
          <stop offset="1" stopColor="#f97316" />
        </linearGradient>
        <linearGradient id={`lg-${id}-ph`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#22d3ee" />
          <stop offset="1" stopColor="#6366f1" />
        </linearGradient>
        <linearGradient id={`lg-${id}-rib`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f472b6" />
          <stop offset="1" stopColor="#be185d" />
        </linearGradient>
        <path id={`lg-${id}-arc`} d="M70 276 Q310 186 550 276" />
        <filter id={`lg-${id}-sh`} x="-20%" y="-20%" width="140%" height="160%">
          <feDropShadow dx="0" dy="7" stdDeviation="5" floodColor="#000" floodOpacity=".5" />
        </filter>
      </defs>
      <g className="logo__mascot" filter={`url(#lg-${id}-sh)`}>
        <g transform="translate(310 96) scale(0.9)">
          <rect x="-44" y="-74" width="88" height="140" rx="20" fill="#1e1b4b" stroke="#fff" strokeWidth="6" />
          <rect x="-34" y="-62" width="68" height="112" rx="12" fill={`url(#lg-${id}-ph)`} />
          <g className="logo__eyes">
            <circle cx="-14" cy="-14" r="8" fill="#fff" />
            <circle cx="14" cy="-14" r="8" fill="#fff" />
            <circle cx="-12" cy="-12" r="4" fill="#1e1b4b" />
            <circle cx="16" cy="-12" r="4" fill="#1e1b4b" />
          </g>
          <path d="M-14 12 Q0 26 14 12" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path className="logo__sparks" d="M-70 -40 l10 -10 M70 -40 l-10 -10 M-78 0 h-14 M78 0 h14" stroke="#fde047" strokeWidth="6" strokeLinecap="round" />
        </g>
      </g>
      <g className="logo__word" filter={`url(#lg-${id}-sh)`}>
        <text fontFamily={FONT} fontSize="82" stroke="#4c1d95" strokeWidth="16" paintOrder="stroke" strokeLinejoin="round" fill={`url(#lg-${id}-candy)`}>
          <textPath href={`#lg-${id}-arc`} startOffset="50%" textAnchor="middle">
            GadgetsHub
          </textPath>
        </text>
      </g>
      <g className="logo__ribbon" filter={`url(#lg-${id}-sh)`}>
        <g transform="translate(310 350)">
          <path d="M-210 -26 H210 L190 0 L210 26 H-210 L-190 0 Z" fill={`url(#lg-${id}-rib)`} stroke="#831843" strokeWidth="4" />
          <text y="10" textAnchor="middle" fontWeight="800" fontSize="26" letterSpacing="3" fill="#fff">
            MATCH · COLLECT · BUILD
          </text>
        </g>
      </g>
    </svg>
  );
}

/** C · Orbit Hub: a phone with gadgets orbiting, stacked GADGETS / HUB. */
export function LogoOrbit() {
  return (
    <svg className="logo logo--orbit" viewBox="0 0 620 440" role="img" aria-label="GadgetsHub">
      <defs>
        <radialGradient id="lg-c-glow">
          <stop offset="0" stopColor="#67e8f9" stopOpacity=".9" />
          <stop offset="1" stopColor="#67e8f9" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="lg-c-scr" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a78bfa" />
          <stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
        <linearGradient id="lg-c-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fef3c7" />
          <stop offset=".5" stopColor="#fbbf24" />
          <stop offset="1" stopColor="#d97706" />
        </linearGradient>
        <filter id="lg-c-sh" x="-20%" y="-20%" width="140%" height="160%">
          <feDropShadow dx="0" dy="7" stdDeviation="5" floodColor="#000" floodOpacity=".5" />
        </filter>
      </defs>
      <circle className="logo__glow" cx="310" cy="120" r="110" fill="url(#lg-c-glow)" opacity=".5" />
      <g transform="rotate(-12 310 124)">
        <ellipse cx="310" cy="124" rx="150" ry="44" fill="none" stroke="#67e8f9" strokeWidth="5" opacity=".9" />
        {/* Gadgets travel along the ring */}
        <g className="logo__orbiter logo__orbiter--1" filter="url(#lg-c-sh)">
          <animateMotion dur="3s" repeatCount="indefinite" begin="0s" path="M160 124 a150 44 0 1 0 300 0 a150 44 0 1 0 -300 0" />
          <g transform="translate(-18 -10)">
            <path d="M-18 6 a18 18 0 0 1 36 0" stroke="#f472b6" strokeWidth="6" fill="none" />
            <rect x="-22" y="2" width="10" height="16" rx="4" fill="#f472b6" />
            <rect x="12" y="2" width="10" height="16" rx="4" fill="#f472b6" />
          </g>
        </g>
        <g className="logo__orbiter logo__orbiter--2" filter="url(#lg-c-sh)">
          <animateMotion dur="3s" repeatCount="indefinite" begin="-1s" path="M160 124 a150 44 0 1 0 300 0 a150 44 0 1 0 -300 0" />
          <rect x="-6" y="-22" width="12" height="44" rx="4" fill="#fbbf24" />
          <rect x="-14" y="-14" width="28" height="28" rx="8" fill="#1e293b" stroke="#fbbf24" strokeWidth="4" />
        </g>
        <g className="logo__orbiter logo__orbiter--3" filter="url(#lg-c-sh)">
          <animateMotion dur="3s" repeatCount="indefinite" begin="-2s" path="M160 124 a150 44 0 1 0 300 0 a150 44 0 1 0 -300 0" />
          <rect x="-22" y="-12" width="44" height="24" rx="12" fill="#34d399" />
          <circle cx="10" cy="-2" r="3.5" fill="#064e3b" />
          <path d="M-14 0 h10 M-9 -5 v10" stroke="#064e3b" strokeWidth="3" />
        </g>
      </g>
      <g className="logo__phone" filter="url(#lg-c-sh)">
        <rect x="276" y="48" width="68" height="124" rx="16" fill="#0f172a" stroke="#e0f2fe" strokeWidth="4" />
        <rect x="284" y="58" width="52" height="100" rx="9" fill="url(#lg-c-scr)" />
        <path d="M296 108 l14 -22 l14 22 z" fill="#fff" opacity=".9" />
      </g>
      <g className="logo__word" filter="url(#lg-c-sh)">
        <text x="310" y="272" textAnchor="middle" fontFamily={FONT} fontSize="58" letterSpacing="6" stroke="#0e7490" strokeWidth="12" paintOrder="stroke" strokeLinejoin="round" fill="#fff">
          GADGETS
        </text>
      </g>
      <g className="logo__hub" filter="url(#lg-c-sh)">
        <text x="310" y="364" textAnchor="middle" fontFamily={FONT} fontSize="104" letterSpacing="8" stroke="#78350f" strokeWidth="16" paintOrder="stroke" strokeLinejoin="round" fill="url(#lg-c-gold)">
          HUB
        </text>
      </g>
    </svg>
  );
}

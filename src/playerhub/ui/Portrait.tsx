import { useId } from 'react';
import { getDivision } from '../characters/roster';
import type { CharacterProfile, Costume } from '../characters/types';

const SHOULDER: Record<CharacterProfile['appearance']['build'], number> = { lean: 56, athletic: 64, muscular: 74, powerhouse: 86 };

/**
 * Original stylised portrait drawn in SVG from the character's data (build,
 * skin, hair, costume colours, division). Stands in until rendered key art
 * exists; it never depicts any existing franchise character.
 */
export function Portrait({ profile, costume, size = 160, locked = false }: { profile: CharacterProfile; costume?: Costume; size?: number; locked?: boolean }) {
  const uid = useId().replace(/:/g, '');
  const a = profile.appearance;
  const c = (costume ?? profile.costumes[0]).palette;
  const div = getDivision(profile.division)!;
  const sw = SHOULDER[a.build] * a.proportions.shoulders;
  const hs = a.proportions.head;
  const rx = 30 * hs;
  const ry = 36 * hs;
  const hair = a.hair.color;

  const behind = () => {
    switch (a.hair.style) {
      case 'long':
        return <path d={`M${100 - rx - 4} 100 Q${100 - rx - 10} 170 ${100 - rx + 4} 186 L${100 + rx - 4} 186 Q${100 + rx + 10} 170 ${100 + rx + 4} 100 Z`} fill={hair} />;
      case 'ponytail':
        return <path d={`M${100 + rx - 6} 92 q30 10 22 70 q-10 -24 -26 -40 Z`} fill={hair} />;
      case 'braids':
        return (
          <>
            <rect x={100 - rx - 2} y={100} width={10} height={80} rx={5} fill={hair} />
            <rect x={100 + rx - 8} y={100} width={10} height={80} rx={5} fill={hair} />
          </>
        );
      default:
        return null;
    }
  };

  const top = () => {
    const capY = 105 - ry;
    switch (a.hair.style) {
      case 'buzz':
        return <path d={`M${100 - rx + 2} ${105 - ry * 0.35} Q100 ${capY - 6} ${100 + rx - 2} ${105 - ry * 0.35} Q100 ${capY + 8} ${100 - rx + 2} ${105 - ry * 0.35}Z`} fill={hair} opacity={0.85} />;
      case 'mohawk':
        return <path d={`M92 ${capY + 10} Q100 ${capY - 26} 108 ${capY + 10} Z`} fill={hair} />;
      case 'curls':
        return (
          <g fill={hair}>
            {[-24, -12, 0, 12, 24].map((dx, i) => (
              <circle key={dx} cx={100 + dx} cy={capY + 8 + (i % 2) * 4} r={13} />
            ))}
          </g>
        );
      case 'bun':
        return (
          <>
            <circle cx={100} cy={capY - 6} r={14} fill={hair} />
            <path d={`M${100 - rx} ${105 - ry * 0.25} Q100 ${capY - 10} ${100 + rx} ${105 - ry * 0.25} Q100 ${capY + 12} ${100 - rx} ${105 - ry * 0.25}Z`} fill={hair} />
          </>
        );
      default:
        // short, long, ponytail, braids: cap with a side-swept fringe
        return <path d={`M${100 - rx - 2} ${105 - ry * 0.15} Q${100 - rx} ${capY - 8} 100 ${capY - 6} Q${100 + rx} ${capY - 8} ${100 + rx + 2} ${105 - ry * 0.15} Q112 ${capY + 14} 86 ${capY + 22} Q${100 - rx + 6} ${capY + 26} ${100 - rx - 2} ${105 - ry * 0.15}Z`} fill={hair} />;
    }
  };

  const emblem = () => {
    const cx = 100;
    const cy = 205;
    switch (profile.division) {
      case 'superheroes':
        return <polygon points={`${cx},${cy - 12} ${cx + 4},${cy - 3} ${cx + 13},${cy - 3} ${cx + 6},${cy + 3} ${cx + 9},${cy + 12} ${cx},${cy + 6} ${cx - 9},${cy + 12} ${cx - 6},${cy + 3} ${cx - 13},${cy - 3} ${cx - 4},${cy - 3}`} fill={c.accent} />;
      case 'sci-fi':
        return <rect x={cx - 10} y={cy - 10} width={20} height={20} transform={`rotate(45 ${cx} ${cy})`} fill={c.accent} />;
      case 'fantasy':
        return <path d={`M${cx} ${cy - 13} Q${cx + 9} ${cy} ${cx} ${cy + 13} Q${cx - 9} ${cy} ${cx} ${cy - 13}Z`} fill={c.accent} />;
      default:
        return <circle cx={cx} cy={cy} r={9} fill={c.accent} />;
    }
  };

  return (
    <svg className={`portrait${locked ? ' is-locked' : ''}`} width={size} height={size * 1.2} viewBox="0 0 200 240" role="img" aria-label={`${profile.name} portrait`}>
      <defs>
        <radialGradient id={`bg${uid}`} cx="50%" cy="35%" r="75%">
          <stop offset="0" stopColor={div.color} />
          <stop offset="1" stopColor="#0b0820" />
        </radialGradient>
        <linearGradient id={`suit${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c.primary} />
          <stop offset="1" stopColor={c.secondary} />
        </linearGradient>
        <linearGradient id={`face${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={a.skin} />
          <stop offset="1" stopColor={a.skin} stopOpacity="0.82" />
        </linearGradient>
      </defs>
      <rect width="200" height="240" rx="22" fill={`url(#bg${uid})`} />
      <circle cx="100" cy="112" r="84" fill={div.color} opacity="0.18" />
      {behind()}
      {/* Shoulders and costume */}
      <path d={`M${100 - sw} 240 C${100 - sw} 180 ${100 - sw * 0.55} 162 100 160 C${100 + sw * 0.55} 162 ${100 + sw} 180 ${100 + sw} 240 Z`} fill={`url(#suit${uid})`} />
      <path d={`M84 162 L100 196 L116 162`} fill="none" stroke={c.accent} strokeWidth="6" strokeLinejoin="round" />
      {emblem()}
      {/* Neck and head */}
      <rect x="88" y="126" width="24" height="40" rx="11" fill={a.skin} />
      <ellipse cx="100" cy="105" rx={rx} ry={ry} fill={`url(#face${uid})`} />
      {top()}
      {/* Face */}
      <path d={`M${100 - rx * 0.55} ${98 - 6} q8 -5 16 0 M${100 + rx * 0.55} ${98 - 6} q-8 -5 -16 0`} stroke={hair} strokeWidth="3" fill="none" strokeLinecap="round" />
      <ellipse cx={100 - rx * 0.35} cy="100" rx="4" ry="3.2" fill="#1f1611" />
      <ellipse cx={100 + rx * 0.35} cy="100" rx="4" ry="3.2" fill="#1f1611" />
      {profile.division === 'sci-fi' && <rect x={100 - rx + 2} y="93" width={rx * 2 - 4} height="13" rx="6" fill={c.accent} opacity="0.55" />}
      <path d="M93 122 q7 4 14 0" stroke="#7a3e2a" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      {locked && <rect width="200" height="240" rx="22" fill="#0b0820" opacity="0.55" />}
    </svg>
  );
}

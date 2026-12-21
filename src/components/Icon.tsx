import { useId } from 'react';

/** Original line icons (24×24, stroke-based) so the UI needs no icon library. */

export type IconName =
  | 'home'
  | 'map'
  | 'store'
  | 'grid'
  | 'quiz'
  | 'target'
  | 'trophy'
  | 'gift'
  | 'user'
  | 'play'
  | 'back'
  | 'lock'
  | 'bolt'
  | 'refresh'
  | 'edit'
  | 'sound'
  | 'mute'
  | 'globe'
  | 'chip'
  | 'phone'
  | 'laptop'
  | 'tv'
  | 'kitchen'
  | 'watch'
  | 'plane'
  | 'train'
  | 'bus'
  | 'car'
  | 'flag'
  | 'bike'
  | 'siren'
  | 'fist'
  | 'shield'
  | 'sparkle'
  | 'users'
  | 'gear';

const PATHS: Record<IconName, string> = {
  home: 'M3 11.5 12 4l9 7.5M5.5 9.5V20h5v-5.5h3V20h5V9.5',
  map: 'M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4Zm0 0v14m6-12v14',
  store: 'M4 9h16l-1.5-5h-13L4 9Zm0 0v11h16V9M4 9c0 1.7 1.3 3 3 3s2.7-1.3 2.7-3c0 1.7 1.3 3 2.3 3s2.3-1.3 2.3-3c0 1.7 1.3 3 2.7 3s3-1.3 3-3M9.5 20v-5h5v5',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  quiz: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-2.5-11.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1.9-1.1 1.7v.6M12 17h.01',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-4a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0-4a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z',
  trophy: 'M8 4h8v5a4 4 0 0 1-8 0V4Zm0 2H4.5c0 3 1.5 4.5 3.7 4.8M16 6h3.5c0 3-1.5 4.5-3.7 4.8M12 13v4m-4 3h8l-1-3H9l-1 3Z',
  gift: 'M4 10h16v3H4zM5.5 13H18.5v7h-13zM12 10v10M12 10S10.5 5 8 5.5C6 6 6.7 9 9 10m3 0s1.5-5 4-4.5c2 .5 1.3 3.5-1 4.5',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7.5 8c.8-3.4 3.8-5.5 7.5-5.5s6.7 2.1 7.5 5.5',
  play: 'M8 5.5v13l10.5-6.5L8 5.5Z',
  back: 'M15 5 8 12l7 7',
  lock: 'M6.5 11h11v9h-11zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  bolt: 'M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z',
  refresh: 'M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4v4.5H15',
  edit: 'M4 20h4L19 9l-4-4L4 16v4Zm9-13 4 4',
  sound: 'M4 9.5h3.5L12 5.5v13l-4.5-4H4v-5Zm12 .2a3.5 3.5 0 0 1 0 4.6m2.5-7.1a7 7 0 0 1 0 9.6',
  mute: 'M4 9.5h3.5L12 5.5v13l-4.5-4H4v-5Zm12 0 4.5 5m0-5-4.5 5',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-9-9h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3Z',
  chip: 'M7 7h10v10H7zM10 10h4v4h-4zM9.5 3v4m5-4v4m-5 10v4m5-4v4M3 9.5h4m-4 5h4m10-5h4m-4 5h4',
  phone: 'M8 3h8a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 16 21H8a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 8 3Zm3 15h2',
  laptop: 'M5 5.5h14v10H5zM2.5 18.5h19',
  tv: 'M3.5 5h17v11h-17zM9 20h6m-3-4v4',
  kitchen: 'M6 3v7a2 2 0 0 0 4 0V3M8 10v11m8-18c-1.7 0-3 2-3 5.5V13h3v8m0-18v18',
  watch: 'M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12Zm0-8.5V12l1.8 1.2M9 6.6 9.6 3h4.8l.6 3.6M9 17.4l.6 3.6h4.8l.6-3.6',
  plane: 'M21 15.5 13.5 11V5.5a1.5 1.5 0 0 0-3 0V11L3 15.5V17l7.5-2.2V19L8 20.5V22l4-1 4 1v-1.5L13.5 19v-4.2L21 17v-1.5Z',
  train: 'M7 3.5h10a2 2 0 0 1 2 2V15a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V5.5a2 2 0 0 1 2-2ZM5 10.5h14M8.5 14.5h.01m7 0h.01M8 18l-2 3m10-3 2 3',
  bus: 'M6 3.5h12a2 2 0 0 1 2 2V17H4V5.5a2 2 0 0 1 2-2ZM4 11h16M7.5 14h.01m9 0h.01M6.5 17v2.5M17.5 17v2.5M4 7H2.5m19 0H20',
  car: 'M4 16.5V12l2-5h12l2 5v4.5H4Zm0-4.5h16M7 16.5V19m10-2.5V19M7.5 14h.01m9 0h.01',
  flag: 'M5 21V4m0 0h13l-2.5 4.5L18 13H5m4-9v4.5m4-4.5v4.5m-4 0v4.5m4-4.5v4.5',
  bike: 'M5.5 19a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm13 0a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM5.5 15.5 9 8.5h6l3.5 7M12 15.5 9 8.5M8 6h3m4 2.5L14 5h2.5',
  siren: 'M7 17v-5a5 5 0 0 1 10 0v5M5 17h14v3H5zM12 3v2M4.5 6l1.4 1.4M19.5 6l-1.4 1.4M2.5 12h2m15 0h2',
  fist: 'M7 11V7.5a1.5 1.5 0 0 1 3 0V10m0-3.5V6a1.5 1.5 0 0 1 3 0v4m0-3a1.5 1.5 0 0 1 3 0v3m0-1.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-1a6 6 0 0 1-6-6v-1.5A2.5 2.5 0 0 1 7.5 11H10a2 2 0 0 1 0 4H8',
  shield: 'M12 3 4.5 6v6c0 4.5 3.2 7.9 7.5 9 4.3-1.1 7.5-4.5 7.5-9V6L12 3Zm-3 9 2 2 4-4',
  sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Zm6.5 11 .8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3c0-.4 0-.8-.1-1.2l2-1.6-2-3.4-2.4 1a7.5 7.5 0 0 0-2-1.2L14.5 3h-5l-.4 2.6a7.5 7.5 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7.5 7.5 0 0 0 2 1.2l.4 2.6h5l.4-2.6a7.5 7.5 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z',
  users: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6 9c.6-3.2 3-5 6-5s5.4 1.8 6 5m1-9a3 3 0 1 0-1.5-5.6M17 15.2c2.3.4 3.7 2 4 4.8',
};

interface Props {
  name: IconName;
  size?: number;
  className?: string;
  strokeWidth?: number;
}

export function Icon({ name, size = 24, className, strokeWidth = 2 }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

/** Gold coin currency icon. */
export function CoinIcon({ size = 22 }: { size?: number }) {
  const gid = `coinG${useId().replace(/:/g, '')}`;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fde68a" />
          <stop offset="1" stopColor="#f59e0b" />
        </linearGradient>
      </defs>
      <circle cx="12" cy="12" r="10" fill={`url(#${gid})`} stroke="#b45309" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="6.5" fill="none" stroke="#b45309" strokeWidth="1.2" opacity=".6" />
      <path d="M12.8 8.2 9.6 12.6h2.6l-.9 3.2 3.2-4.4h-2.6l.9-3.2Z" fill="#92400e" />
    </svg>
  );
}

/** Star currency / rating icon. `filled={false}` shows an empty slot. */
export function StarIcon({ size = 22, filled = true }: { size?: number; filled?: boolean }) {
  const gid = `starG${useId().replace(/:/g, '')}`;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fef08a" />
          <stop offset="1" stopColor="#facc15" />
        </linearGradient>
      </defs>
      <path
        d="m12 2.8 2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3-4.6-4.4 6.3-.9L12 2.8Z"
        fill={filled ? `url(#${gid})` : 'rgba(255,255,255,0.25)'}
        stroke={filled ? '#ca8a04' : 'rgba(255,255,255,0.45)'}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Life heart icon. */
export function HeartIcon({ size = 22, filled = true }: { size?: number; filled?: boolean }) {
  const gid = `heartG${useId().replace(/:/g, '')}`;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fb7185" />
          <stop offset="1" stopColor="#e11d48" />
        </linearGradient>
      </defs>
      <path
        d="M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.6 3.9 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.8 1.2-1.7 2.8-2.8 4.8-2.8 3.3 0 5.6 3.1 4.4 6.6-1.7 4.8-9.2 9.4-9.2 9.4Z"
        fill={filled ? `url(#${gid})` : 'rgba(255,255,255,0.25)'}
        stroke={filled ? '#9f1239' : 'rgba(255,255,255,0.45)'}
        strokeWidth="1.4"
      />
      {filled && <path d="M6.5 7.5c-1 .4-1.6 1.4-1.5 2.6" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" fill="none" opacity=".7" />}
    </svg>
  );
}

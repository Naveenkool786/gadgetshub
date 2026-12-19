import { useSyncExternalStore } from 'react';
import { isMuted, setMuted, subscribeMuted } from '../audio/sfx';

export function useSound(): { muted: boolean; toggle: () => void } {
  const muted = useSyncExternalStore(subscribeMuted, isMuted);
  return { muted, toggle: () => setMuted(!muted) };
}

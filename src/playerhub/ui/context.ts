import { createContext, useContext } from 'react';

/** Navigation inside the PlayerHub module (passed in from the generic module host). */
export interface PHNav {
  worldId: string;
  moduleId: string;
  go: (view: string, itemId?: string) => void;
}

export const PHContext = createContext<PHNav | null>(null);

export function usePH(): PHNav {
  const ctx = useContext(PHContext);
  if (!ctx) throw new Error('usePH must be used inside the PlayerHub module');
  return ctx;
}

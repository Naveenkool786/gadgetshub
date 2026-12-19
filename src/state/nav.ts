import { createContext, useContext } from 'react';
import type { ScreenId } from '../data/modules';

export interface RouteParams {
  levelId?: number;
  worldId?: string;
  venueId?: string;
  categoryId?: string;
  itemId?: string;
  moduleId?: string;
  view?: string;
}

export interface Route extends RouteParams {
  screen: ScreenId;
}

export interface NavContextValue {
  route: Route;
  navigate: (screen: ScreenId, params?: RouteParams) => void;
}

export const NavContext = createContext<NavContextValue | null>(null);

export function useNav(): NavContextValue {
  const ctx = useContext(NavContext);
  if (!ctx) throw new Error('useNav must be used inside NavProvider');
  return ctx;
}

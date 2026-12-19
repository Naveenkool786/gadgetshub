import { useCallback, useMemo, useState, type ReactNode } from 'react';
import type { ScreenId } from '../data/modules';
import { NavContext, type Route, type RouteParams } from './nav';

/**
 * Minimal screen navigation. A router library is unnecessary for a game
 * with a handful of full-screen views, and this keeps packaging for mobile
 * (no URL handling) simple.
 */
export function NavProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<Route>({ screen: 'home' });

  const navigate = useCallback((screen: ScreenId, params?: RouteParams) => {
    setRoute({ screen, ...params });
    window.scrollTo({ top: 0 });
  }, []);

  const value = useMemo(() => ({ route, navigate }), [route, navigate]);
  return <NavContext.Provider value={value}>{children}</NavContext.Provider>;
}


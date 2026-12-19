import { Suspense } from 'react';
import { ScreenHeader } from '../components/ui';
import { MODULE_SCREENS, moduleKey } from '../modules/registry';

/** Generic host for any world module (see src/modules/registry.ts). */
export function ModuleScreen({ worldId, moduleId, view, itemId }: { worldId?: string; moduleId?: string; view?: string; itemId?: string }) {
  const Screen = worldId && moduleId ? MODULE_SCREENS[moduleKey(worldId, moduleId)] : undefined;
  if (!Screen || !worldId || !moduleId) {
    return (
      <div className="screen">
        <ScreenHeader title="Not available" back="world" />
        <p className="muted">This mode isn't available.</p>
      </div>
    );
  }
  return (
    <Suspense
      fallback={
        <div className="screen loading" role="status">
          <div className="spinner" />
          <p className="muted">Loading…</p>
        </div>
      }
    >
      <Screen worldId={worldId} moduleId={moduleId} view={view} itemId={itemId} />
    </Suspense>
  );
}

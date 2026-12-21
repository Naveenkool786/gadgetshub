import { lazy, Suspense, type CSSProperties } from 'react';
import { AchievementToast } from './components/AchievementToast';
import { BottomNav } from './components/BottomNav';
import { IntroSplash } from './intro/IntroSplash';
import { TopBar } from './components/TopBar';
import { WorldUnlockNotice } from './components/WorldUnlockNotice';
import { moduleById } from './data/modules';
import { CategoryScreen } from './screens/CategoryScreen';
import { CollectionScreen } from './screens/CollectionScreen';
import { ComingSoonScreen } from './screens/ComingSoonScreen';
import { InventoryScreen } from './screens/InventoryScreen';
import { ItemScreen } from './screens/ItemScreen';
import { ModuleScreen } from './screens/ModuleScreen';
import { HomeScreen } from './screens/HomeScreen';
import { LevelMapScreen } from './screens/LevelMapScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { VenueScreen } from './screens/VenueScreen';
import { WorldHubScreen } from './screens/WorldHubScreen';
import { useNav } from './state/nav';
import { NavProvider } from './state/NavContext';
import { usePlayer } from './state/player';
import { PlayerProvider } from './state/PlayerContext';
import { getWorld } from './worlds/registry';

// Phaser is ~1.2 MB, so the puzzle screen loads on demand. Menus open instantly.
const PuzzleScreen = lazy(() => import('./screens/PuzzleScreen').then((m) => ({ default: m.PuzzleScreen })));

function Loading() {
  return (
    <div className="screen loading" role="status">
      <div className="spinner" />
      <p className="muted">Loading puzzle…</p>
    </div>
  );
}

function CurrentScreen() {
  const { route } = useNav();
  const { player } = usePlayer();

  switch (route.screen) {
    case 'home':
      return <HomeScreen />;
    case 'map':
      return <LevelMapScreen />;
    case 'puzzle': {
      const id = route.levelId ?? player.unlockedLevel;
      // key forces a fresh board when moving to another level.
      return (
        <Suspense fallback={<Loading />}>
          <PuzzleScreen key={id} levelId={id} />
        </Suspense>
      );
    }
    case 'profile':
      return <ProfileScreen />;
    case 'world':
      return <WorldHubScreen key={route.worldId ?? player.activeWorld} worldId={route.worldId} />;
    case 'collection':
      return <CollectionScreen key={route.worldId ?? player.activeWorld} worldId={route.worldId} />;
    case 'category':
      return <CategoryScreen key={`${route.worldId}-${route.categoryId}`} worldId={route.worldId} categoryId={route.categoryId} />;
    case 'item':
      return <ItemScreen key={route.itemId} itemId={route.itemId} />;
    case 'inventory':
      return <InventoryScreen />;
    case 'module':
      return <ModuleScreen key={`${route.worldId}-${route.moduleId}-${route.view}-${route.itemId}`} worldId={route.worldId} moduleId={route.moduleId} view={route.view} itemId={route.itemId} />;
    case 'venue':
      return <VenueScreen key={`${route.worldId}-${route.venueId}`} worldId={route.worldId} venueId={route.venueId} />;
    default: {
      const mod = moduleById(route.screen);
      return mod ? <ComingSoonScreen key={mod.id} module={mod} /> : <HomeScreen />;
    }
  }
}

/** Applies the active world's colours as CSS variables (hero cards, accents). */
function Shell() {
  const { player } = usePlayer();
  const theme = getWorld(player.activeWorld).theme;
  const style = { '--world-from': theme.from, '--world-to': theme.to, '--world-accent': theme.accent } as CSSProperties;
  return (
    <div className="app" style={style} data-world={player.activeWorld}>
      <TopBar />
      <BottomNav />
      <main className="app__main">
        <CurrentScreen />
      </main>
      <WorldUnlockNotice />
      <AchievementToast />
      <IntroSplash />
    </div>
  );
}

export default function App() {
  return (
    <PlayerProvider>
      <NavProvider>
        <Shell />
      </NavProvider>
    </PlayerProvider>
  );
}

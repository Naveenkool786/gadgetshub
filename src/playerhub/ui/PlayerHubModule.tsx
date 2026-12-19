/**
 * PlayerHub module entry (lazy chunk). The generic module host passes
 * `view`; this component routes to the 12 PlayerHub screens.
 */
import { useMemo } from 'react';
import type { ModuleProps } from '../../modules/registry';
import { useNav } from '../../state/nav';
import { PHContext } from './context';
import './playerhub.css';
import { HomeView } from './views/HomeView';
import { ArenaView, ChampionshipView, DuelLobbyView, TeamLobbyView } from './views/ModeViews';
import { CostumesView, ResultsView, TrainingView, UpgradeView } from './views/ProgressViews';
import { CharacterView, RosterView, SelectView } from './views/RosterViews';

export default function PlayerHubModule({ worldId, moduleId, view = 'home', itemId }: ModuleProps) {
  const { navigate } = useNav();
  const nav = useMemo(() => ({ worldId, moduleId, go: (v: string, id?: string) => navigate('module', { worldId, moduleId, view: v, itemId: id }) }), [worldId, moduleId, navigate]);

  const screen = (() => {
    switch (view) {
      case 'roster':
        return <RosterView />;
      case 'character':
        return <CharacterView characterId={itemId} />;
      case 'select':
        return <SelectView returnTo={itemId} />;
      case 'duel':
        return <DuelLobbyView opponentId={itemId} />;
      case 'team':
        return <TeamLobbyView />;
      case 'arena':
        return <ArenaView opponentId={itemId} />;
      case 'training':
        return <TrainingView />;
      case 'upgrade':
        return <UpgradeView characterId={itemId} />;
      case 'costumes':
        return <CostumesView characterId={itemId} />;
      case 'championship':
        return <ChampionshipView />;
      case 'results':
        return <ResultsView />;
      default:
        return <HomeView />;
    }
  })();

  return (
    <PHContext.Provider value={nav}>
      <div className="playerhub">{screen}</div>
    </PHContext.Provider>
  );
}

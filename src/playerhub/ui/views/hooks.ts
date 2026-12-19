import { progressView } from '../../../economy/collection';
import { usePlayer } from '../../../state/player';
import { getWorld } from '../../../worlds/registry';
import { worldStatus } from '../../../worlds/unlocks';
import { getCharacter } from '../../characters/roster';
import { characterProgress } from '../../progression';
import { usePH } from '../context';

/** World lock state for PlayerHub (read from the registry, not hard-coded). */
export function usePlayerHubOpen() {
  const { player } = usePlayer();
  const { worldId } = usePH();
  const world = getWorld(worldId);
  const status = worldStatus(world, progressView(player));
  return { world, status, open: status.state === 'unlocked' };
}

/** The selected fighter if the player still owns it, else their first owned fighter. */
export function useFighter() {
  const { player } = usePlayer();
  const { world } = usePlayerHubOpen();
  const owned = world.items.filter((i) => player.inventory.owned[i.id]).map((i) => getCharacter(i.id)!);
  const selected = player.playerhub.selectedFighter ? getCharacter(player.playerhub.selectedFighter) : undefined;
  const fighter = selected && player.inventory.owned[selected.id] ? selected : owned[0];
  const progress = fighter ? characterProgress(player, fighter.id) : undefined;
  const costume = fighter && progress ? (fighter.costumes.find((c) => c.id === progress.costume) ?? fighter.costumes[0]) : undefined;
  return { owned, fighter, progress, costume };
}


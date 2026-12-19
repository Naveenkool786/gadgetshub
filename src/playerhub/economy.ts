/**
 * PlayerHub transactions, plugged into the central applyAction().
 * Character ownership itself uses the shared 'collect-item' / 'purchase-item'
 * actions; these cover character progression, costumes and PlayerHub choices.
 */
import { fail, finish, isFailure, neg, spend, type TxResult } from '../economy/txCore.ts';
import type { PlayerState } from '../state/types.ts';
import { getCharacter } from './characters/roster.ts';
import { MAX_CHARACTER_LEVEL } from './config.ts';
import { characterProgress, evaluateTraining, ownsCharacter, upgradeCost, xpToNext } from './progression.ts';
import { validateTeam } from './team/team.ts';
import type { TrainingInput } from './types.ts';

export type PlayerHubAction =
  | { type: 'record-training'; result: TrainingInput }
  | { type: 'upgrade-character'; characterId: string }
  | { type: 'buy-costume'; characterId: string; costumeId: string }
  | { type: 'equip-costume'; characterId: string; costumeId: string }
  | { type: 'select-fighter'; characterId: string }
  | { type: 'save-team'; members: string[] };

function requireOwned(state: PlayerState, characterId: string): TxResult | null {
  const profile = getCharacter(characterId);
  if (!profile) return fail('unknown-character', 'That character does not exist.');
  if (!ownsCharacter(state, characterId)) return fail('not-owned', `Unlock ${profile.name} first.`);
  return null;
}

export function applyPlayerHubAction(state: PlayerState, action: PlayerHubAction, now: number): TxResult {
  switch (action.type) {
    case 'record-training': {
      const r = action.result;
      const denied = requireOwned(state, r.characterId);
      if (denied) return denied;
      const verdict = evaluateTraining(r);
      if (!verdict.ok) return fail('invalid-training', verdict.message);
      const profile = getCharacter(r.characterId)!;
      const prog = characterProgress(state, r.characterId);
      // XP stops accruing at max level; it is never converted into shared player XP.
      const xpEarned = prog.level >= MAX_CHARACTER_LEVEL ? 0 : verdict.xp;
      const nextProg = {
        ...prog,
        xp: prog.xp + xpEarned,
        trainingSessions: prog.trainingSessions + (verdict.counts ? 1 : 0),
        bestCombo: Math.max(prog.bestCombo, r.maxCombo),
      };
      const next: PlayerState = {
        ...state,
        characters: { ...state.characters, [r.characterId]: nextProg },
        playerhub: {
          ...state.playerhub,
          lastTraining: { ...r, xpEarned, leveledUpReady: nextProg.level < MAX_CHARACTER_LEVEL && nextProg.xp >= xpToNext(nextProg.level), at: now },
        },
      };
      return finish(next, { kind: 'training', label: `${profile.name} trained (+${xpEarned} XP)`, coins: 0, stars: 0, ref: r.characterId }, now);
    }

    case 'upgrade-character': {
      const denied = requireOwned(state, action.characterId);
      if (denied) return denied;
      const profile = getCharacter(action.characterId)!;
      const prog = characterProgress(state, action.characterId);
      if (prog.level >= MAX_CHARACTER_LEVEL) return fail('max-level', `${profile.name} is already at the maximum level.`);
      const need = xpToNext(prog.level);
      if (prog.xp < need) return fail('insufficient-xp', `${profile.name} needs ${need - prog.xp} more XP. Train to earn it.`);
      const cost = upgradeCost(prog.level);
      const paid = spend(state, cost.coins, cost.stars);
      if (isFailure(paid)) return paid;
      const next: PlayerState = {
        ...paid,
        characters: { ...paid.characters, [action.characterId]: { ...prog, level: prog.level + 1, xp: prog.xp - need } },
      };
      return finish(next, { kind: 'character-upgrade', label: `${profile.name} reached level ${prog.level + 1}`, coins: neg(cost.coins), stars: neg(cost.stars), ref: action.characterId }, now);
    }

    case 'buy-costume':
    case 'equip-costume': {
      const denied = requireOwned(state, action.characterId);
      if (denied) return denied;
      const profile = getCharacter(action.characterId)!;
      const costume = profile.costumes.find((c) => c.id === action.costumeId);
      if (!costume) return fail('unknown-costume', 'That costume does not exist for this character.');
      const prog = characterProgress(state, action.characterId);
      const owned = prog.costumes.includes(costume.id);

      if (action.type === 'equip-costume') {
        if (!owned) return fail('costume-locked', `Unlock ${costume.name} first.`);
        const next: PlayerState = { ...state, characters: { ...state.characters, [action.characterId]: { ...prog, costume: costume.id } } };
        return finish(next, { kind: 'costume', label: `${profile.name} now wears ${costume.name}`, coins: 0, stars: 0, ref: costume.id }, now);
      }

      if (owned) return fail('already-owned', `You already own ${costume.name}.`);
      let paidState: PlayerState = state;
      let price = 0;
      if (costume.unlock.kind === 'character-level') {
        if (prog.level < costume.unlock.level) return fail('costume-locked', `${profile.name} must reach level ${costume.unlock.level} first.`);
      } else if (costume.unlock.kind === 'coins') {
        const paid = spend(state, costume.unlock.coins, 0);
        if (isFailure(paid)) return paid;
        paidState = paid;
        price = costume.unlock.coins;
      }
      const next: PlayerState = {
        ...paidState,
        characters: { ...paidState.characters, [action.characterId]: { ...prog, costumes: [...prog.costumes, costume.id] } },
      };
      return finish(next, { kind: 'costume', label: `${price ? 'Bought' : 'Unlocked'} ${costume.name} for ${profile.name}`, coins: neg(price), stars: 0, ref: costume.id }, now);
    }

    case 'select-fighter': {
      const denied = requireOwned(state, action.characterId);
      if (denied) return denied;
      const next: PlayerState = { ...state, playerhub: { ...state.playerhub, selectedFighter: action.characterId } };
      return finish(next, null, now);
    }

    case 'save-team': {
      const errors = validateTeam(action.members, state.inventory.owned);
      if (errors.length) return fail('invalid-team', errors[0]);
      const next: PlayerState = { ...state, playerhub: { ...state.playerhub, team: [...action.members] } };
      return finish(next, null, now);
    }
  }
}

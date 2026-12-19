import type { CSSProperties, ReactNode } from 'react';
import { ProgressBar, ScreenHeader } from '../../components/ui';
import type { ItemView } from '../../economy/collection';
import { RARITY_LABEL } from '../../worlds/labels';
import { getDivision, getStyle } from '../characters/roster';
import type { CharacterProfile, StatBlock } from '../characters/types';
import { usePH } from './context';
import { Portrait } from './Portrait';

/** Header for PlayerHub views: back goes to PlayerHub Home (or a given view). */
export function PHHeader({ title, subtitle, back = 'home', backItem, children }: { title: string; subtitle?: string; back?: string; backItem?: string; children?: ReactNode }) {
  const { worldId, moduleId } = usePH();
  return (
    <ScreenHeader title={title} subtitle={subtitle} back={back === 'world' ? 'world' : 'module'} backParams={back === 'world' ? { worldId } : { worldId, moduleId, view: back, itemId: backItem }}>
      {children}
    </ScreenHeader>
  );
}

const STAT_LABEL: [keyof StatBlock, string][] = [
  ['strength', 'Strength'],
  ['speed', 'Speed'],
  ['defence', 'Defence'],
  ['energy', 'Energy'],
];

export function StatBars({ stats, compare }: { stats: StatBlock; compare?: StatBlock }) {
  return (
    <dl className="stat-bars">
      <div>
        <dt>Health</dt>
        <dd>
          <b>{stats.health}</b>
          {compare && compare.health !== stats.health && <span className="stat-up">→ {compare.health}</span>}
        </dd>
      </div>
      {STAT_LABEL.map(([k, label]) => (
        <div key={k}>
          <dt>{label}</dt>
          <dd>
            <ProgressBar value={compare ? compare[k] : stats[k]} max={100} label={label} />
            <b>{stats[k]}</b>
            {compare && compare[k] !== stats[k] && <span className="stat-up">→ {compare[k]}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

const STATE_TEXT: Record<ItemView['state'], string> = { owned: 'Owned', ready: 'Collect!', 'for-sale': 'For sale', locked: 'Locked', upcoming: 'Event' };

export function CharacterCard({ profile, view, onClick, selected, level }: { profile: CharacterProfile; view?: ItemView; onClick?: () => void; selected?: boolean; level?: number }) {
  const div = getDivision(profile.division)!;
  const style = getStyle(profile.style)!;
  const locked = view ? view.state !== 'owned' : false;
  return (
    <button className={`ph-card${selected ? ' is-selected' : ''}${view ? ` is-${view.state}` : ''}`} onClick={onClick} style={{ '--div': div.color } as CSSProperties}>
      <Portrait profile={profile} size={120} locked={locked && view?.state !== 'ready'} />
      <span className="ph-card__name">{profile.name}</span>
      <span className="ph-card__alias">“{profile.alias}” · {style.name}</span>
      <span className="ph-card__tags">
        <span className={`rarity-tag rarity--${profile.rarity}`}>{RARITY_LABEL[profile.rarity]}</span>
        {view && <span className={`item-tile__state state--${view.state}`}>{STATE_TEXT[view.state]}</span>}
        {level !== undefined && <span className="ph-level">Lv {level}</span>}
      </span>
    </button>
  );
}

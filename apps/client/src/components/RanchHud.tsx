import React from 'react';
import { Carrot, CookingPot, Droplets, Hand, Heart, MessageCircle, PackageOpen, Sparkles, Users, Wheat, X } from 'lucide-react';
import { RANCH_CARE_MAX, RANCH_FEEDS, RANCH_MAX_PER_PLAYER, RANCH_SPECIES, RANCH_STAGE_NAMES, ranchHarvestsText as harvestsText, type RanchFeedId, type RanchSpeciesId, type RanchStage } from '@moratorium/shared';
import { pictureUrl } from '../game/pictures';
import { animalSheet } from '../game/ranchSprites';
import type { RanchDeed, RanchHudSnapshot, RanchMineState } from '../game/ranchTypes';

export const FeedIcon: React.FC<{ feed: RanchFeedId }> = ({ feed }) => (feed === 'hay' ? <Wheat /> : <Carrot />);

/** The standing picture of an animal, cut from its sheet. Babies have their own sheet; half-grown ones look grown here. */
export const AnimalFace: React.FC<{ species: RanchSpeciesId; coat?: number; stage?: RanchStage }> = ({ species, coat = 0, stage = 'adult' }) => (
  <i
    className={`rn-face is-${species}${stage === 'baby' ? ' is-baby' : ''}`}
    style={{ '--coat': coat, backgroundImage: `url("${pictureUrl(animalSheet(species, stage))}")` } as React.CSSProperties}
    aria-hidden
  />
);

const clockText = (sec: number) => (sec < 60 ? `${sec}초` : sec % 60 ? `${Math.floor(sec / 60)}분 ${sec % 60}초` : `${sec / 60}분`);

const STATE_TEXT: Record<RanchMineState, (sec: number) => string> = {
  sick: (s) => `쓰러짐 · ${clockText(s)} 남음`,
  hungry: () => '배고픔',
  ready: () => '수확할 수 있음',
  wash: () => '씻고 싶어함',
  pet: () => '심심해함',
  growing: (s) => `수확까지 ${clockText(s)}`,
};
const LEVEL_TEXT = { ok: '넉넉함', low: '곧 부족', urgent: '급함', starving: '굶는 중' } as const;

interface PanelProps {
  hud: RanchHudSnapshot | null;
  className?: string;
}

/** Both troughs and one's own animals, readable from anywhere on the ranch. */
export const RanchPanel: React.FC<PanelProps> = ({ hud, className = '' }) => {
  if (!hud) return null;
  return (
    <section className={`rn-panel ui-panel ${className}`} aria-label="목장 상황">
      {hud.paused && <p className="rn-paused">목장 점검 중 · 시간이 멈춰 있어요</p>}
      <ul className="rn-troughs">
        {hud.troughs.map((t) => (
          <li key={t.feed} data-level={t.level}>
            <FeedIcon feed={t.feed} />
            <b>{RANCH_FEEDS[t.feed].name}</b>
            <span>{t.food}/{t.capacity}</span>
            <em>{t.shortInSec ? `${clockText(t.shortInSec)} 뒤 부족` : LEVEL_TEXT[t.level]}</em>
          </li>
        ))}
      </ul>
      <ul className="rn-mine">
        {hud.mine.map((a) => (
          <li key={a.id} data-state={a.state}>
            <b>{a.name}</b>
            {a.stage !== 'adult' && <i className="rn-stage">{RANCH_STAGE_NAMES[a.stage]}</i>}
            <span>{STATE_TEXT[a.state](a.sec)}</span>
          </li>
        ))}
        {hud.mine.length === 0 && <li className="is-empty">내 가축이 없어요. 목장지기 하루에게 살 수 있어요.</li>}
      </ul>
    </section>
  );
};

const DEED_ICON: Record<RanchDeed['kind'], React.ReactNode> = {
  harvest: <Sparkles />, care: <Heart />, pet: <Hand />, pour: <PackageOpen />, sack: <PackageOpen />, keeper: <MessageCircle />, dairy: <CookingPot />,
};

interface DockProps {
  hud: RanchHudSnapshot | null;
  onDeed: () => void;
  onGather: () => void;
  onDropSack: () => void;
  onTakeSack: (feed: RanchFeedId) => void;
  className: string;
}

/** What can be done right here, and the button that calls one's own animals. */
export const RanchDock: React.FC<DockProps> = ({ hud, onDeed, onGather, onDropSack, onTakeSack, className }) => {
  // During a pat the pat overlay has the bottom of the screen.
  if (!hud || hud.petting) return null;
  const { target, sack, deed } = hud;
  const wash = hud.deedLabel.endsWith('씻겨 주기');
  const why = !hud.mine.length ? '내 가축이 있어야 쓸 수 있어요' : !hud.inPen ? '울타리 안에서만 쓸 수 있어요' : hud.gatherWait > 0 ? `${hud.gatherWait}초 뒤에 다시` : '';
  return (
    <div className={`ph-mine-dock rn-dock ${className}`}>
      {hud.recent && <div key={hud.recent.id} className="ph-mine-toast rn-toast ui-panel" role="status">{hud.recent.text}</div>}
      {target && (
        <div className="rn-target ui-panel">
          <b>{target.name}</b>
          <span>{RANCH_SPECIES[target.species].name} {RANCH_STAGE_NAMES[target.stage]}{target.owner ? ` · ${target.owner}` : ' · 내 가축'}</span>
          <span>{harvestsText(target.harvestsLeft)}</span>
          <span>정성 {target.care}/{RANCH_CARE_MAX}</span>
        </div>
      )}
      <div className="rn-actions">
        {sack && (
          <button type="button" className="ui-btn-sub ph-mine-btn" onClick={onDropSack} aria-label={`${RANCH_FEEDS[sack.feed].name} 자루 내려놓기`}>
            <FeedIcon feed={sack.feed} />
            {sack.left}인분
            <X />
          </button>
        )}
        {deed ? (
          <button type="button" className="ui-btn-point ph-mine-btn rn-deed" onClick={onDeed} aria-busy={hud.busy}>
            {deed.kind === 'care' && wash ? <Droplets /> : DEED_ICON[deed.kind]}
            <span>{hud.deedLabel}</span>
            <kbd>Z</kbd>
          </button>
        ) : (
          <div className="ph-mine-hint ui-panel">{sack ? `${RANCH_FEEDS[sack.feed].trough}으로 가져가 부어 주세요` : '동물이나 먹이 창고에 가까이 가 보세요'}</div>
        )}
        {hud.otherSack && (
          <button type="button" className="ui-btn-sub ph-mine-btn" onClick={() => onTakeSack(hud.otherSack!)}>
            <FeedIcon feed={hud.otherSack} />
            {RANCH_FEEDS[hud.otherSack].name} 자루
          </button>
        )}
        <button type="button" className="ui-btn-sub ph-mine-btn rn-gather" onClick={onGather} aria-disabled={why !== ''} title={why || `내 가축을 모두 곁으로 불러요 (최대 ${RANCH_MAX_PER_PLAYER}마리)`}>
          <Users />
          <span>{hud.gatherWait > 0 ? `${hud.gatherWait}초` : '내 동물 모으기'}</span>
          <kbd>X</kbd>
        </button>
      </div>
    </div>
  );
};

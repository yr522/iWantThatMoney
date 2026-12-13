import React, { useEffect, useRef, useState } from 'react';
import {
  CUSTOM_ART_KINDS,
  DUNGEON_SELECT_LIST,
  SEASON_0_MAX_LEVEL,
  getRecommendedDungeonForLevel,
  type DungeonZoneDef,
  PARTY_MAX,
  type DungeonZoneId,
  type EquipSlot,
  type PlazaPlayerSnapshot,
} from '@moratorium/shared';
import { GEAR_ICONS_BY_SLOT } from '../config/iconRegistry';
import { setCustomArt, useArtState } from '../game/customArt';
import { DraggableModalShell } from './DraggableModalShell';

/** Below this share of the recommended power the zone is flagged as a strong warning. */
const POWER_DANGER_RATIO = 0.7;
/** Gear slots shown as drop previews; the "+" slot opens the full drop list. */
const PREVIEW_SLOTS: EquipSlot[] = ['weapon', 'top', 'neck'];

type PowerTier = 'ok' | 'low' | 'danger';

function powerTier(power: number, zone: DungeonZoneDef): PowerTier {
  if (zone.recommendedPower <= 0 || power >= zone.recommendedPower) return 'ok';
  return power >= zone.recommendedPower * POWER_DANGER_RATIO ? 'low' : 'danger';
}

/** url() inside a CSS variable resolves against the stylesheet, so asset paths must be made absolute first. */
const urlVar = (name: '--art' | '--icon', path: string) =>
  ({ [name]: `url('${new URL(path, document.baseURI).href}')` }) as React.CSSProperties;

interface ZoneCardProps {
  zone: DungeonZoneDef;
  selected: boolean;
  pinned?: boolean;
  onSelect: () => void;
}

const ZoneCard: React.FC<ZoneCardProps> = ({ zone, selected, pinned, onSelect }) => (
  <button
    type="button"
    onClick={onSelect}
    aria-pressed={selected}
    style={urlVar('--art', zone.assets.preview)}
    className={`ds-card${pinned ? ' is-pinned' : ''}${selected ? ' is-on' : ''}`}
  >
    <small>
      Lv. {zone.minLevel}–{zone.maxLevel}
    </small>
    <strong>{zone.name}</strong>
    {pinned && <span className="ds-badge">추천</span>}
  </button>
);

export interface MatchWait {
  /** Local clock time at which the room starts. */
  endsAt: number;
  /** Everyone in the room, this player included. Empty until the server answers. */
  members: PlazaPlayerSnapshot[];
}

const MatchPanel: React.FC<{ match: MatchWait; onCancel: () => void }> = ({ match, onCancel }) => {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(timer);
  }, []);
  const left = Math.max(0, Math.ceil((match.endsAt - now) / 1000));
  const names = match.members.map((m) => m.nickname);

  return (
    <div className="ds-wait">
      <div className="ds-wait-head">
        <strong>{left > 0 ? `${left}초 뒤 시작` : '곧 시작해요'}</strong>
        <span>{Math.max(1, names.length)}/{PARTY_MAX}명</span>
      </div>
      <p role="status">{names.length > 1 ? names.join(', ') : '같은 던전을 고른 사람을 찾는 중이에요. 없으면 AI 동료와 시작해요.'}</p>
      <button type="button" className="ds-room is-active" onClick={onCancel}>매칭 취소</button>
    </div>
  );
};

/** Pictures chosen before the server kept them stay in this browser until the player shares them. */
const ShareArtNotice: React.FC = () => {
  const { art, onlyHere } = useArtState();
  const [state, setState] = useState<'idle' | 'sending' | 'failed'>('idle');
  const kinds = CUSTOM_ART_KINDS.filter((kind) => onlyHere[kind] && art[kind]);
  if (!kinds.length) return null;

  const share = async () => {
    setState('sending');
    try {
      for (const kind of kinds) await setCustomArt(kind, art[kind]!);
      setState('idle');
    } catch {
      setState('failed');
    }
  };
  return (
    <div className="ds-share">
      <span role="status">{state === 'failed' ? '올리지 못했어요. 다시 눌러 주세요.' : '내 사진이 아직 나한테만 보여요.'}</span>
      <button type="button" disabled={state === 'sending'} onClick={share}>
        {state === 'sending' ? '올리는 중' : '파티원에게도 보이기'}
      </button>
    </div>
  );
};

interface DungeonSelectModalProps {
  playerLevel: number;
  /** Current combat power (computeCombatPower) — compared with each zone's recommendedPower. */
  combatPower: number;
  gold: number;
  starShards: number;
  /** Set while waiting for others. The zone can't be changed meanwhile. */
  match: MatchWait | null;
  onMatch: (zoneId: DungeonZoneId) => void;
  onCancelMatch: () => void;
  onClose: () => void;
}

export const DungeonSelectModal: React.FC<DungeonSelectModalProps> = ({
  playerLevel,
  combatPower,
  gold,
  starShards,
  match,
  onMatch,
  onCancelMatch,
  onClose,
}) => {
  const recommended = getRecommendedDungeonForLevel(Math.min(playerLevel, SEASON_0_MAX_LEVEL));
  const [activeId, setActiveId] = useState<DungeonZoneId>(recommended.id);
  const [dropsOpen, setDropsOpen] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  const zone = DUNGEON_SELECT_LIST.find((z) => z.id === activeId) ?? recommended;
  const tier = powerTier(combatPower, zone);
  const isUnderLevel = playerLevel < zone.minLevel;

  const syncScroll = () => {
    const el = listRef.current;
    if (el) setHasMore(el.scrollTop + el.clientHeight < el.scrollHeight - 2);
  };
  useEffect(() => {
    syncScroll();
    window.addEventListener('resize', syncScroll);
    return () => window.removeEventListener('resize', syncScroll);
  }, []);

  const select = (id: DungeonZoneId) => {
    setActiveId(id);
    setDropsOpen(false);
  };

  return (
    <DraggableModalShell
      title="던전 선택"
      variant="narrow"
      tone="theme"
      onClose={onClose}
      currencies={{ gold, starShards }}
    >
      <div className="ds">
        <div className="ds-col" inert={!!match}>
          <div className="ds-season">
            <button type="button" disabled aria-label="이전 시즌">‹</button>
            <span>SEASON 0</span>
            <button type="button" disabled aria-label="다음 시즌">›</button>
          </div>
          <ZoneCard pinned zone={recommended} selected={zone.id === recommended.id} onSelect={() => select(recommended.id)} />
          <div className="ds-label">전체 던전</div>
          <div className={`ds-scroll${hasMore ? ' has-more' : ''}`}>
            <div ref={listRef} className="ds-list" onScroll={syncScroll}>
              {DUNGEON_SELECT_LIST.map((z) => (
                <ZoneCard
                  key={z.id}
                  zone={z}
                  selected={z.id === zone.id}
                  onSelect={() => select(z.id)}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="ds-col">
          <div className="ds-art" style={urlVar('--art', zone.assets.preview)}>
            <h3>{zone.name}</h3>
          </div>

          <dl className="ds-info">
            <div className="ds-row">
              <dt>적정 레벨</dt>
              <dd className={isUnderLevel ? 'is-danger' : undefined}>
                {zone.minLevel} – {zone.maxLevel}
              </dd>
            </div>
            <div className="ds-row">
              <dt>적정 전투력</dt>
              <dd className={tier === 'ok' ? undefined : tier === 'low' ? 'is-warn' : 'is-danger'}>
                {tier !== 'ok' && <span className="ds-mine">내 전투력 {combatPower.toLocaleString()}</span>}
                {zone.recommendedPower > 0 ? zone.recommendedPower.toLocaleString() : '제한 없음'}
              </dd>
            </div>
            <div className="ds-row">
              <dt>드롭 아이템</dt>
              <dd className="ds-drops">
                {PREVIEW_SLOTS.map((slot) => {
                  const icon = GEAR_ICONS_BY_SLOT[slot];
                  if (!icon) return null;
                  return (
                    <span key={slot} className="ds-slot">
                      {icon.mode === 'mask' ? (
                        <i style={urlVar('--icon', icon.src)} />
                      ) : (
                        <img src={icon.src} alt="" />
                      )}
                    </span>
                  );
                })}
                <button
                  type="button"
                  className="ds-slot"
                  aria-label="드롭 아이템 전체 보기"
                  aria-expanded={dropsOpen}
                  onClick={() => setDropsOpen((open) => !open)}
                >
                  +
                </button>
                {dropsOpen && (
                  <div className="ds-drop-list">
                    {zone.dropSummary.split(' · ').map((name) => (
                      <div key={name}>{name}</div>
                    ))}
                  </div>
                )}
              </dd>
            </div>
          </dl>

          {/* always rendered: the reserved line keeps the layout still when switching zones */}
          <p className="ds-note" aria-live="polite">
            {isUnderLevel
              ? `권장 레벨 미달 — 처치 보상(EXP·골드)이 ${recommended.name} 수준으로 제한됩니다.`
              : tier === 'danger'
                ? '전투력이 크게 낮아 빠르게 쓰러질 수 있습니다.'
                : null}
          </p>

          <ShareArtNotice />
          <div className="ds-actions">
            {match ? (
              <MatchPanel match={match} onCancel={onCancelMatch} />
            ) : (
              <>
                <button type="button" className="ds-room" disabled>
                  방 만들기<span>준비 중</span>
                </button>
                <button type="button" className="ds-match" onClick={() => onMatch(zone.id)}>
                  자동 매칭
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </DraggableModalShell>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import {
  DUNGEON_ZONE_LIST,
  SEASON_0_MAX_LEVEL,
  getRecommendedZoneForLevel,
  type DungeonZoneDef,
  type DungeonZoneId,
  type EquipSlot,
} from '@moratorium/shared';
import { GEAR_ICONS_BY_SLOT } from '../config/iconRegistry';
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
    style={urlVar('--art', zone.assets.bg)}
    className={`ds-card${pinned ? ' is-pinned' : ''}${selected ? ' is-on' : ''}`}
  >
    <small>
      Lv. {zone.minLevel}–{zone.maxLevel}
    </small>
    <strong>{zone.name}</strong>
    {pinned && <span className="ds-badge">추천</span>}
  </button>
);

interface DungeonSelectModalProps {
  playerLevel: number;
  /** Current combat power (computeCombatPower) — compared with each zone's recommendedPower. */
  combatPower: number;
  gold: number;
  starShards: number;
  onSelectAndEnter: (zoneId: DungeonZoneId) => void;
  onClose: () => void;
}

export const DungeonSelectModal: React.FC<DungeonSelectModalProps> = ({
  playerLevel,
  combatPower,
  gold,
  starShards,
  onSelectAndEnter,
  onClose,
}) => {
  const recommended = getRecommendedZoneForLevel(Math.min(playerLevel, SEASON_0_MAX_LEVEL));
  const [activeId, setActiveId] = useState<DungeonZoneId>(recommended.id);
  const [dropsOpen, setDropsOpen] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  const zone = DUNGEON_ZONE_LIST.find((z) => z.id === activeId) ?? recommended;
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
        <div className="ds-col">
          <div className="ds-season">
            <button type="button" disabled aria-label="이전 시즌">‹</button>
            <span>SEASON 0</span>
            <button type="button" disabled aria-label="다음 시즌">›</button>
          </div>
          <ZoneCard pinned zone={recommended} selected={zone.id === recommended.id} onSelect={() => select(recommended.id)} />
          <div className="ds-label">
            <span>전체 던전</span>
            <span>{DUNGEON_ZONE_LIST.length}</span>
          </div>
          <div className={`ds-scroll${hasMore ? ' has-more' : ''}`}>
            <div ref={listRef} className="ds-list" onScroll={syncScroll}>
              {DUNGEON_ZONE_LIST.map((z) => (
                <ZoneCard
                  key={z.id}
                  zone={z}
                  // the recommended zone is highlighted on its pinned card only
                  selected={z.id === zone.id && z.id !== recommended.id}
                  onSelect={() => select(z.id)}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="ds-col">
          <div className="ds-art" style={urlVar('--art', zone.assets.bg)}>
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

          {(isUnderLevel || tier === 'danger') && (
            <p className="ds-note">
              {isUnderLevel
                ? `권장 레벨 미달 — 처치 보상(EXP·골드)이 ${recommended.name} 수준으로 제한됩니다.`
                : '전투력이 크게 낮아 빠르게 쓰러질 수 있습니다.'}
            </p>
          )}

          <div className="ds-actions">
            <button type="button" className="ds-room" disabled>
              방 만들기<span>준비 중</span>
            </button>
            <button type="button" className="ds-match" onClick={() => onSelectAndEnter(zone.id)}>
              자동 매칭
            </button>
          </div>
        </div>
      </div>
    </DraggableModalShell>
  );
};

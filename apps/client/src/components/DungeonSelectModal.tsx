import React, { useEffect, useRef, useState } from 'react';
import {
  CUSTOM_ART_KINDS,
  DUNGEON_SELECT_LIST,
  SEASON_0_MAX_LEVEL,
  getRecommendedDungeonForLevel,
  type DungeonZoneDef,
  DUNGEON_ZONES,
  PARTY_MAX,
  RAID_REWARD,
  RAID_ZONE_ID,
  STARTER_CLASSES,
  zoneDropNames,
  type DungeonRoom,
  type DungeonZoneId,
  type EquipSlot,
  type PlazaPlayerSnapshot,
} from '@moratorium/shared';
import { GEAR_ICONS_BY_SLOT } from '../config/iconRegistry';
import { setCustomArt, useArtState } from '../game/customArt';
import { loadAhead, pictureUrl } from '../game/pictures';
import { MANUAL_DUNGEON_NAME } from '../config/features';
import { zonePictures } from '../game/scenePictures';
import { DraggableModalShell } from './DraggableModalShell';
import { useNow } from './time';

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
    style={urlVar('--art', pictureUrl(zone.assets.preview))}
    className={`ds-card${pinned ? ' is-pinned' : ''}${selected ? ' is-on' : ''}`}
  >
    <small>
      Lv. {zone.minLevel}–{zone.maxLevel}
    </small>
    <strong>{zone.name}</strong>
    {pinned && <span className="ds-badge">추천</span>}
  </button>
);

const hostName = (room: DungeonRoom) => room.members.find((m) => m.id === room.hostId)?.nickname ?? '누군가';

const RoomCard: React.FC<{ room: DungeonRoom; selected: boolean; onSelect: () => void }> = ({ room, selected, onSelect }) => {
  const zone = DUNGEON_ZONES[room.zoneId];
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      style={urlVar('--art', pictureUrl(zone.assets.preview))}
      className={`ds-card is-room${selected ? ' is-on' : ''}`}
    >
      <small>Lv. {zone.minLevel}–{zone.maxLevel} {zone.name}</small>
      <strong>{hostName(room)}의 방</strong>
      <span className="ds-badge">{room.members.length}/{PARTY_MAX}</span>
    </button>
  );
};

/** Everyone in a room someone made, with the free places. */
const Seats: React.FC<{ members: DungeonRoom['members']; hostId?: string }> = ({ members, hostId }) => (
  <ul className="ds-seats">
    {Array.from({ length: PARTY_MAX }, (_, i) => {
      const m = members[i];
      return m ? (
        <li key={m.id}>
          <strong>{m.nickname}</strong>
          <span>Lv.{m.level} {STARTER_CLASSES[m.classId].name}</span>
          {m.id === hostId && <em>방장</em>}
        </li>
      ) : (
        <li key={i} className="is-free">빈자리</li>
      );
    })}
  </ul>
);

export interface MatchWait {
  zoneId: DungeonZoneId;
  /** Local clock time at which it starts; undefined while a room waits for its host. */
  endsAt?: number;
  /** Everyone gathered, this player included. Empty until the server answers. */
  members: PlazaPlayerSnapshot[];
  /** A room someone made, not automatic matching. */
  made: boolean;
  hostId?: string;
}

/** Waiting in a room someone made. */
const RoomPanel: React.FC<{ manual: boolean; match: MatchWait; selfId: string; onStart: () => void; onLeave: () => void }> = ({ manual, match, selfId, onStart, onLeave }) => {
  const now = useNow(200);
  const hosting = match.hostId === selfId;
  const starting = match.endsAt !== undefined;
  return (
    <div className="ds-wait">
      <p role="status">
        {!match.hostId
          ? '서버의 답을 기다리는 중이에요.'
          : starting
            ? `${Math.max(1, Math.ceil((match.endsAt! - now) / 1000))}초 뒤 시작해요.`
            : hosting
              ? manual ? `${match.members.length}/${PARTY_MAX}명` : '원하는 때에 시작하세요. 혼자면 AI 동료와 함께해요.'
              : manual ? '방장 대기 중' : '방장이 시작하면 같이 출발해요.'}
      </p>
      <div className="ds-pair is-tall">
        <button type="button" className="ds-room is-active" onClick={onLeave}>방 나가기</button>
        {hosting && <button type="button" className="ds-match" disabled={starting} onClick={onStart}>시작하기</button>}
      </div>
    </div>
  );
};

const MatchPanel: React.FC<{ manual: boolean; match: MatchWait; onCancel: () => void }> = ({ manual, match, onCancel }) => {
  const now = useNow(200);
  const left = Math.max(0, Math.ceil(((match.endsAt ?? now) - now) / 1000));
  const names = match.members.map((m) => m.nickname);

  return (
    <div className="ds-wait">
      <div className="ds-wait-head">
        <strong>{left > 0 ? `${left}초 뒤 시작` : '곧 시작해요'}</strong>
        <span>{Math.max(1, names.length)}/{PARTY_MAX}명</span>
      </div>
      <p role="status">{names.length > 1 ? names.join(', ') : manual ? '파티원 찾는 중' : '같은 던전을 고른 사람을 찾는 중이에요. 없으면 AI 동료와 시작해요.'}</p>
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
  /** 수동 던전: only its own trail, and nobody comes along unasked. `weeklyTaken`: this week's reward was paid. */
  manual?: { weeklyTaken: boolean };
  playerLevel: number;
  /** Current combat power (computeCombatPower) — compared with each zone's recommendedPower. */
  combatPower: number;
  gold: number;
  starShards: number;
  selfId: string;
  /** The demo has no server, so there are no rooms to make or join. */
  online: boolean;
  /** Set while waiting for others. The zone can't be changed meanwhile. */
  match: MatchWait | null;
  /** Rooms players made; null until the server answers. */
  rooms: DungeonRoom[] | null;
  /** Why joining a room failed. */
  roomNotice: string | null;
  onMatch: (zoneId: DungeonZoneId) => void;
  onCreateRoom: (zoneId: DungeonZoneId) => void;
  onJoinRoom: (room: DungeonRoom) => void;
  onStartRoom: () => void;
  onCancelMatch: () => void;
  onClose: () => void;
}

export const DungeonSelectModal: React.FC<DungeonSelectModalProps> = ({
  manual,
  playerLevel,
  combatPower,
  gold,
  starShards,
  selfId,
  online,
  match,
  rooms,
  roomNotice,
  onMatch,
  onCreateRoom,
  onJoinRoom,
  onStartRoom,
  onCancelMatch,
  onClose,
}) => {
  const recommended = getRecommendedDungeonForLevel(Math.min(playerLevel, SEASON_0_MAX_LEVEL));
  const [activeId, setActiveId] = useState<DungeonZoneId>(manual ? RAID_ZONE_ID : recommended.id);
  const [listing, setListing] = useState(false);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [dropsOpen, setDropsOpen] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  const room = listing ? (rooms?.find((r) => r.id === roomId) ?? rooms?.[0]) : undefined;
  const zone = DUNGEON_ZONES[match?.zoneId ?? room?.zoneId ?? activeId];
  const full = !!room && room.members.length >= PARTY_MAX;
  const tier = powerTier(combatPower, zone);
  const isUnderLevel = playerLevel < zone.minLevel;

  // Whoever looks at a dungeon may enter it next.
  useEffect(() => loadAhead(zonePictures(zone), true), [zone]);

  const syncScroll = () => {
    const el = listRef.current;
    if (el) setHasMore(el.scrollTop + el.clientHeight < el.scrollHeight - 2);
  };
  useEffect(() => {
    syncScroll();
    window.addEventListener('resize', syncScroll);
    return () => window.removeEventListener('resize', syncScroll);
  }, [listing, rooms?.length]);

  const select = (id: DungeonZoneId) => {
    setActiveId(id);
    setDropsOpen(false);
  };

  return (
    <DraggableModalShell
      title={manual ? MANUAL_DUNGEON_NAME : '던전 선택'}
      variant="narrow"
      tone="theme"
      onClose={onClose}
      currencies={{ gold, starShards }}
    >
      <div className="ds">
        <div className="ds-col" inert={!!match}>
          {listing ? (
            <div className="ds-season is-rooms">방 목록</div>
          ) : manual ? (
            <div className="ds-season is-rooms">던전 목록</div>
          ) : (
            <>
              <div className="ds-season">
                <button type="button" disabled aria-label="이전 시즌">‹</button>
                <span>SEASON 0</span>
                <button type="button" disabled aria-label="다음 시즌">›</button>
              </div>
              <ZoneCard pinned zone={recommended} selected={zone.id === recommended.id} onSelect={() => select(recommended.id)} />
              <div className="ds-label">전체 던전</div>
            </>
          )}
          <div className={`ds-scroll${hasMore ? ' has-more' : ''}`}>
            <div ref={listRef} className="ds-list" onScroll={syncScroll}>
              {listing
                ? rooms?.map((r) => <RoomCard key={r.id} room={r} selected={r === room} onSelect={() => setRoomId(r.id)} />)
                : DUNGEON_SELECT_LIST.filter((z) => !manual || z.id === RAID_ZONE_ID).map((z) => (
                    <ZoneCard
                      key={z.id}
                      zone={z}
                      selected={z.id === zone.id}
                      onSelect={() => select(z.id)}
                    />
                  ))}
              {listing && !rooms?.length && (
                <p className="ds-empty">{rooms ? '지금 열린 방이 없어요. 던전 목록에서 방을 만들 수 있어요.' : '방 목록을 불러오는 중이에요.'}</p>
              )}
            </div>
          </div>
        </div>

        <div className="ds-col">
          <div className="ds-art" style={urlVar('--art', pictureUrl(zone.assets.preview))}>
            <h3>{zone.name}</h3>
          </div>

          {match?.made ? (
            <Seats members={match.members} hostId={match.hostId} />
          ) : room ? (
            <Seats members={room.members} hostId={room.hostId} />
          ) : (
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
            {manual && (
              <div className="ds-row">
                <dt>주간 보상</dt>
                <dd>{manual.weeklyTaken ? '받음' : `영웅 장비 · ${RAID_REWARD.gold}G`}</dd>
              </div>
            )}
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
                    {zoneDropNames(zone).map((name) => (
                      <div key={name}>{name}</div>
                    ))}
                  </div>
                )}
              </dd>
            </div>
          </dl>
          )}

          {/* always rendered: the reserved line keeps the layout still when switching zones */}
          <p className="ds-note" aria-live="polite">
            {roomNotice ? roomNotice : isUnderLevel
              ? `권장 레벨 미달 — 처치 보상(EXP·골드)이 ${recommended.name} 수준으로 제한됩니다.`
              : tier === 'danger'
                ? '전투력이 크게 낮아 빠르게 쓰러질 수 있습니다.'
                : null}
          </p>

          <ShareArtNotice />
          <div className="ds-actions">
            {match?.made ? (
              <RoomPanel manual={!!manual} match={match} selfId={selfId} onStart={onStartRoom} onLeave={onCancelMatch} />
            ) : match ? (
              <MatchPanel manual={!!manual} match={match} onCancel={onCancelMatch} />
            ) : listing ? (
              <>
                <button type="button" className="ds-room is-active" onClick={() => setListing(false)}>던전 목록으로</button>
                <button type="button" className="ds-match" disabled={!room || full} onClick={() => room && onJoinRoom(room)}>
                  {full ? '자리가 없어요' : '참가하기'}
                </button>
              </>
            ) : (
              <>
                <div className="ds-pair">
                  <button type="button" className="ds-room is-active" disabled={!online} onClick={() => onCreateRoom(zone.id)}>방 만들기</button>
                  <button type="button" className="ds-room is-active" disabled={!online} onClick={() => setListing(true)}>방 목록</button>
                </div>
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

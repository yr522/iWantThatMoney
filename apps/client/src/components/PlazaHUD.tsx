import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChatLog } from './ChatLog';
import { EventBanner } from './EventBanner';
import type { PlazaEventId } from './plazaEvents';
import {
  Sun,
  Zap,
  Shirt,
  ShoppingBag,
  ScrollText,
  Camera,
  Swords,
  Shield,
  Send,
  Coins,
  Gem,
  Backpack,
  Hammer,
  ArrowLeftRight,
  Gift,
  LayoutGrid,
  ChevronUp,
  Smile,
  MessageSquare,
  Music,
  X,
  Wrench,
  UserRound,
  Mail,
  Sparkles,
  Settings,
  Menu,
  Hand,
  Heart,
  PartyPopper,
  Armchair,
  Pickaxe,
  Trees,
  Sprout,
  Fish,
  BookMarked,
} from 'lucide-react';
import type { CharacterProfile, ChatMessage, EmoteId, FieldMapId, QuestState } from '@moratorium/shared';
import { STARTER_CLASSES, FIELD_MAPS, computeCombatPower, maxLifeExpForLevel, gatherPowerForLifeLevel, getLifeLicenses, lifeLicenseGrade, LIFE_SKILLS, questsOfPeriod, LIFE_MAX_LEVEL } from '@moratorium/shared';
import type { FieldMapDef, GatherActivity, LifeSkillId } from '@moratorium/shared';
import type { MiningHudSnapshot } from '../game/mineController';
import type { FishingHudSnapshot } from '../game/fishingController';
import { AvatarPreviewCanvas } from './AvatarPreviewCanvas';
import { UiIcon } from './GameIcon';
import { formatLeft, useNow } from './time';
import { HuntTime } from './HuntStatus';
import type { HuntSession } from '../hunt/huntSession';

export interface InnStay {
  room: number;
  owner: string;
  endsAt: number;
}

const RoomLeft: React.FC<{ stay: InnStay }> = ({ stay }) => <>{formatLeft(Math.max(0, stay.endsAt - useNow(1000)))} 남음</>;

interface Props {
  profile: CharacterProfile;
  worldLight: number;
  onlineCount: number;
  /** Missing in the public demo, which has no other players. */
  currentChannel?: number;
  wsConnected: boolean;
  sunsetActive: boolean;
  /** The room of the inn this player is in. */
  innRoom: InnStay | null;
  onLeaveInn: () => void;
  bgmOn: boolean;
  chats: ChatMessage[];
  questState: QuestState;
  claimableQuests: number;
  /** a newly unlocked skill is waiting in the skill window */
  skillAlert: boolean;
  eventNotification: boolean;
  mailNotification: boolean;
  onSendChat: (text: string) => void;
  onEmote: (emote: EmoteId) => void;
  onOpenWardrobe: () => void;
  onOpenInventory: () => void;
  onOpenEnhance: () => void;
  onOpenShop: () => void;
  onOpenCraft: () => void;
  onOpenMarket: () => void;
  onOpenQuests: () => void;
  onOpenSkills: () => void;
  onOpenEvents: (eventId?: PlazaEventId) => void;
  onOpenProfile: () => void;
  onOpenMail: () => void;
  onOpenServer: () => void;
  onCheat: () => void;
  onOpenSettings: () => void;
  onOpenPhotoMode: () => void;
  /** The hunt that goes on in the background; its button leads back to the fight. */
  hunt: HuntSession | null;
  onEnterDungeon: () => void;
  onOpenBossRaid: () => void;
  onTriggerSunset: () => void;
  onToggleBgm: () => void;
  activeFieldId: FieldMapId;
  miningHud: MiningHudSnapshot | null;
  fishingHud: FishingHudSnapshot | null;
  onEnterLifeField: (fieldId: 'solaris_mine' | 'solaris_lumber' | 'solaris_farm' | 'solaris_fishing') => void;
  onLeaveMine: () => void;
  /** Opens the 생활 면허첩 (docs/31), on the licence of the field the player is in. */
  onOpenLicense: (skill: LifeSkillId) => void;
  onTriggerMine: () => void;
  onCancelMine: () => void;
  onTriggerFishing: () => void;
  onCancelFishing: () => void;
}

/** Compact life-level strip (Ledger tokens only). */
const LifeBar: React.FC<{ profile: CharacterProfile; activity: LifeSkillId; className?: string }> = ({ profile, activity, className }) => {
  const { level: lv, exp } = getLifeLicenses(profile)[activity];
  const skill = LIFE_SKILLS[activity];
  const max = maxLifeExpForLevel(lv);
  const pct = lv >= LIFE_MAX_LEVEL ? 100 : Math.min(100, Math.round((exp / Math.max(1, max)) * 100));
  return (
    <div className={`ph-life ${className ?? ''}`} aria-label={skill.license}>
      <div className="ph-life-row">
        <b>{skill.name} Lv.{lv}</b>
        <span>{activity === 'mining' || activity === 'logging' ? `${activity === 'logging' ? '벌목력' : '채굴력'} ${gatherPowerForLifeLevel(lv)}` : lifeLicenseGrade(lv)}</span>
        <span className="ph-life-exp">{lv >= LIFE_MAX_LEVEL ? 'MAX' : `${exp}/${max}`}</span>
      </div>
      <div className="ui-track" role="progressbar" aria-label={`${skill.name} 경험치`} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <span style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};

/** Bottom fishing action widget + catch toast. */
const FishingDock: React.FC<{
  hud: FishingHudSnapshot | null;
  onTrigger: () => void;
  onCancel: () => void;
  className: string;
}> = ({ hud, onTrigger, onCancel, className }) => (
  <div className={`ph-mine-dock ${className}`}>
    {hud?.recentCatch && (
      <div key={hud.recentCatch.id} className="ph-mine-toast ui-panel pointer-events-none" role="status">
        <i className="ph-mine-dot" style={{ background: hud.recentCatch.color }} />
        {hud.recentCatch.text}
      </div>
    )}
    {hud?.state === 'biting' ? (
      <div className="ph-mine-card ui-panel pointer-events-auto">
        <div className="ph-mine-info">
          <b className="text-ui-point">! 입질!</b>
          <span>지금 낚아채세요!</span>
          <div className="ui-track" role="progressbar" aria-label="입질 남은 시간" aria-valuenow={Math.round(hud.biteRemainPct)} aria-valuemin={0} aria-valuemax={100}>
            <span style={{ width: `${Math.max(0, hud.biteRemainPct)}%` }} />
          </div>
        </div>
        <button type="button" className="ui-btn-point ph-mine-btn" onClick={onTrigger}>
          <Fish className="w-4 h-4" />
          [Z] 낚아채기
        </button>
      </div>
    ) : hud?.state === 'waiting' ? (
      <div className="ph-mine-card ui-panel pointer-events-auto">
        <div className="ph-mine-info">
          <b>찌를 주시하는 중…</b>
          <span>입질이 오면 Z / 클릭</span>
        </div>
        <button type="button" className="ui-btn-sub ph-mine-btn" onClick={onCancel}>중단</button>
      </div>
    ) : hud?.nearWater ? (
      <button type="button" className="ui-btn-point ph-mine-btn pointer-events-auto" onClick={onTrigger}>
        <Fish className="w-4 h-4" />
        [Z / 물 클릭] 낚시 시작
      </button>
    ) : (
      <div className="ph-mine-hint ui-panel pointer-events-none">
        호수 물가에서 Z 키 또는 물 클릭으로 낚시 · 이동하면 중단
      </div>
    )}
  </div>
);

/** Bottom mining action widget + pickup toast. Pointer-events only on the interactive card. */
const MineDock: React.FC<{
  activity: GatherActivity;
  hud: MiningHudSnapshot | null;
  onTrigger: () => void;
  onCancel: () => void;
  className: string;
}> = ({ activity, hud, onTrigger, onCancel, className }) => {
  const logging = activity === 'logging';
  return (
  <div className={`ph-mine-dock ${className}`}>
    {hud?.recentDrop && (
      <div key={hud.recentDrop.id} className="ph-mine-toast ui-panel pointer-events-none" role="status">
        <i className="ph-mine-dot" style={{ background: hud.recentDrop.color }} />
        {hud.recentDrop.text}
      </div>
    )}
    {hud?.activeNode ? (
      <div className="ph-mine-card ui-panel pointer-events-auto">
        <div className="ph-mine-info">
          <b>{hud.activeNode.name}</b>
          <span>{hud.activeNode.hp}/{hud.activeNode.maxHp}</span>
          <div className="ui-track" role="progressbar" aria-label={logging ? '나무 체력' : '광맥 체력'} aria-valuenow={hud.activeNode.hp} aria-valuemin={0} aria-valuemax={hud.activeNode.maxHp}>
            <span style={{ width: `${Math.max(0, (hud.activeNode.hp / hud.activeNode.maxHp) * 100)}%` }} />
          </div>
        </div>
        <button type="button" className="ui-btn-sub ph-mine-btn" onClick={onCancel}>중단</button>
      </div>
    ) : hud?.nearbyNode ? (
      <button type="button" className="ui-btn-point ph-mine-btn pointer-events-auto" onClick={onTrigger}>
        {logging ? <Trees className="w-4 h-4" /> : <Pickaxe className="w-4 h-4" />}
        {logging ? '[Z] 벌목 시작' : '[Z] 채굴 시작'}
      </button>
    ) : (
      <div className="ph-mine-hint ui-panel pointer-events-none">
        {logging ? '나무 가까이에서 Z 키로 벌목 · 이동하면 중단' : '광맥 가까이에서 Z 키로 채굴 · 이동하면 중단'}
      </div>
    )}
  </div>
  );
};

const EMOTES: { id: EmoteId; label: string; icon: React.ReactNode }[] = [
  { id: 'wave', label: '인사', icon: <Hand /> },
  { id: 'heart', label: '하트', icon: <Heart /> },
  { id: 'cheer', label: '환호', icon: <PartyPopper /> },
  { id: 'sit', label: '휴식', icon: <Armchair /> },
];

type ChatFilter = 'all' | 'talk' | 'system';
const CHAT_TABS: { id: ChatFilter; label: string }[] = [
  { id: 'all', label: '전체' },
  { id: 'talk', label: '대화' },
  { id: 'system', label: '시스템' },
];

/** Max quests listed in the HUD tracker. */
const TRACKER_LIMIT = 3;

/** ≥md → PC layout; below that the portrait-phone layout. Only one layout is mounted. */
const DESKTOP_QUERY = '(min-width: 768px)';
/**
 * Compact PC layout (one-line chat, collapsed menu, 4 quick slots): short landscape phones
 * and narrow desktop windows where chat + quick slots + full menu bar (~790px incl. min sizes)
 * would not fit on one row.
 */
const COMPACT_QUERY = '(min-width: 768px) and ((max-height: 560px) or (max-width: 1023.98px))';

function useMediaQuery(query: string): boolean {
  const [match, setMatch] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(query).matches : false,
  );
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia(query);
    const onChange = () => setMatch(mql.matches);
    onChange();
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [query]);
  return match;
}

function isTypingTarget(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (el as HTMLElement).isContentEditable;
}

export const PlazaHUD: React.FC<Props> = ({
  profile,
  worldLight,
  currentChannel,
  sunsetActive,
  innRoom,
  onLeaveInn,
  chats,
  questState,
  claimableQuests,
  skillAlert,
  eventNotification,
  mailNotification,
  onSendChat,
  onEmote,
  onOpenWardrobe,
  onOpenInventory,
  onOpenEnhance,
  onOpenShop,
  onOpenCraft,
  onOpenMarket,
  onOpenQuests,
  onOpenSkills,
  onOpenEvents,
  onOpenProfile,
  onOpenMail,
  onOpenServer,
  onCheat,
  onOpenSettings,
  onOpenPhotoMode,
  hunt,
  onEnterDungeon,
  onOpenBossRaid,
  onTriggerSunset,
  activeFieldId,
  miningHud,
  fishingHud,
  onEnterLifeField,
  onLeaveMine,
  onOpenLicense,
  onTriggerMine,
  onCancelMine,
  onTriggerFishing,
  onCancelFishing,
}) => {
  const lifeMining = !innRoom ? (FIELD_MAPS[activeFieldId] as FieldMapDef | undefined)?.mining : undefined;
  const lifeFishing = !innRoom ? Boolean((FIELD_MAPS[activeFieldId] as FieldMapDef | undefined)?.fishing) : false;
  const lifeActivity: GatherActivity | null = lifeMining ? (lifeMining.activity ?? 'mining') : null;
  const inLifeField = !innRoom && activeFieldId !== 'solaris_plaza';
  const lifeSkill: LifeSkillId | null = lifeActivity ?? (lifeFishing ? 'fishing' : inLifeField && activeFieldId === 'solaris_farm' ? 'farming' : null);
  const lifeFieldName = FIELD_MAPS[activeFieldId]?.name ?? '';
  /** The licence the 생활 면허 button opens on: the field's own, or mining in the plaza. */
  const licenseSkill: LifeSkillId = lifeSkill ?? 'mining';
  const inPlaza = activeFieldId === 'solaris_plaza' && !innRoom;
  const [chatInput, setChatInput] = useState('');
  const [chatFilter, setChatFilter] = useState<ChatFilter>('all');
  const [emoteOpen, setEmoteOpen] = useState(false);
  const [utilDrawerOpen, setUtilDrawerOpen] = useState(false);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [lifeOpen, setLifeOpen] = useState(false);
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const compactHud = useMediaQuery(COMPACT_QUERY);
  const utilToggleRef = useRef<HTMLButtonElement | null>(null);
  const mobileMenuToggleRef = useRef<HTMLButtonElement | null>(null);
  const lifeToggleRef = useRef<HTMLButtonElement | null>(null);
  // 생활 popover: close on outside pointerdown, Escape (restoring focus), or when leaving mobile plaza.
  useEffect(() => {
    if (!lifeOpen) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Element | null;
      if (t && !t.closest('[data-life-popover]') && !t.closest('[data-life-toggle]')) setLifeOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLifeOpen(false);
        lifeToggleRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [lifeOpen]);
  useEffect(() => {
    if (!inPlaza || isDesktop) setLifeOpen(false);
  }, [inPlaza, isDesktop]);

  const hudRootRef = useRef<HTMLDivElement | null>(null);
  const cls = STARTER_CLASSES[profile.classId];
  const combatPower = useMemo(() => computeCombatPower(profile), [profile]);
  const expPct = Math.min(100, Math.round((profile.exp / Math.max(1, profile.maxExp)) * 100));

  const extraMinutes = Math.floor(worldLight / 250);
  const totalMins = 161 + extraMinutes;
  const hrs = String(Math.floor(totalMins / 60)).padStart(2, '0');
  const mins = String(totalMins % 60).padStart(2, '0');

  const lastChat = chats.length > 0 ? chats[chats.length - 1] : null;
  const menuHasAlert = claimableQuests > 0 || skillAlert || eventNotification || mailNotification;

  const visibleChats = useMemo(() => {
    if (chatFilter === 'system') return chats.filter((m) => m.system);
    if (chatFilter === 'talk') return chats.filter((m) => !m.system);
    return chats;
  }, [chats, chatFilter]);

  // Quest tracker: claimable first, then in progress; claimed quests drop out.
  const trackedQuests = useMemo(() => {
    const rows = [...questsOfPeriod('daily'), ...questsOfPeriod('weekly')]
      .map((q) => {
        const p = questState.progress[q.id];
        const current = Math.min(q.target, p?.current ?? 0);
        return { def: q, current, done: current >= q.target, claimed: Boolean(p?.claimed) };
      })
      .filter((r) => !r.claimed);
    rows.sort((a, b) => Number(b.done) - Number(a.done));
    return rows.slice(0, TRACKER_LIMIT);
  }, [questState]);

  // Close popovers on outside pointer
  useEffect(() => {
    if (!mobileMenuOpen && !utilDrawerOpen && !emoteOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (mobileMenuOpen && !target.closest('[data-mobile-menu]') && !target.closest('[data-mobile-menu-toggle]')) {
        setMobileMenuOpen(false);
      }
      if (utilDrawerOpen && !target.closest('[data-util-drawer]') && !target.closest('[data-util-drawer-toggle]')) {
        setUtilDrawerOpen(false);
      }
      if (emoteOpen && !target.closest('[data-emote-box]') && !target.closest('[data-emote-toggle]')) {
        setEmoteOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [mobileMenuOpen, utilDrawerOpen, emoteOpen]);

  // Escape closes the open popover and returns focus to its trigger
  useEffect(() => {
    if (!mobileMenuOpen && !utilDrawerOpen && !emoteOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (utilDrawerOpen) {
        setUtilDrawerOpen(false);
        utilToggleRef.current?.focus();
      }
      if (mobileMenuOpen) {
        setMobileMenuOpen(false);
        // the toggle re-mounts after the strip closes
        requestAnimationFrame(() => mobileMenuToggleRef.current?.focus());
      }
      if (emoteOpen) setEmoteOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen, utilDrawerOpen, emoteOpen]);

  // Quick-slot hotkeys 1~5 (ignored while typing or while a window makes the HUD inert)
  const quickRef = useRef({ onEmote, onOpenPhotoMode });
  quickRef.current = { onEmote, onOpenPhotoMode };
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
      if (isTypingTarget(document.activeElement)) return;
      if (hudRootRef.current?.closest('[inert]')) return;
      const idx = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(e.code);
      if (idx < 0) return;
      if (idx < EMOTES.length) quickRef.current.onEmote(EMOTES[idx].id);
      else quickRef.current.onOpenPhotoMode();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const submitChat = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = chatInput.trim();
    if (!clean) return;
    onSendChat(clean);
    setChatInput('');
  };

  const ic = 'w-[18px] h-[18px]';
  const dockItems = [
    {
      key: 'wardrobe',
      label: '옷장',
      icon: <UiIcon id="wardrobe" className={ic} fallback={<Shirt />} />,
      onClick: onOpenWardrobe,
      alert: false,
    },
    { key: 'skill', label: '스킬', icon: <Sparkles />, onClick: onOpenSkills, alert: skillAlert },
    { key: 'profile', label: '내 정보', icon: <UserRound />, onClick: onOpenProfile, alert: false },
    { key: 'bag', label: '가방', icon: <UiIcon id="bag" className={ic} fallback={<Backpack />} />, onClick: onOpenInventory, alert: false },
    {
      key: 'enhance',
      label: '강화',
      icon: <UiIcon id="enhance" className={ic} fallback={<Hammer />} />,
      onClick: onOpenEnhance,
      alert: false,
    },
    { key: 'shop', label: '상점', icon: <UiIcon id="shop" className={ic} fallback={<ShoppingBag />} />, onClick: onOpenShop, alert: false },
    { key: 'craft', label: '제작', icon: <UiIcon id="craft" className={ic} fallback={<Wrench />} />, onClick: onOpenCraft, alert: false },
    {
      key: 'market',
      label: '장비 판매',
      icon: <UiIcon id="market" className={ic} fallback={<ArrowLeftRight />} />,
      onClick: onOpenMarket,
      alert: false,
    },
    {
      key: 'quest',
      label: '퀘스트',
      icon: <UiIcon id="quest" className={ic} fallback={<ScrollText />} />,
      onClick: onOpenQuests,
      alert: claimableQuests > 0,
    },
  ];

  const utilItems = [
    { key: 'photo', label: '사진', icon: <Camera />, onClick: onOpenPhotoMode },
    ...(currentChannel ? [{ key: 'server', label: '채널 이동', icon: <ArrowLeftRight />, onClick: onOpenServer }] : []),
    { key: 'cheat', label: '치트', icon: <Zap />, onClick: onCheat },
    { key: 'settings', label: '설정', icon: <Settings />, onClick: onOpenSettings },
  ];

  const mobileSquareItems = [
    ...dockItems,
    { key: 'mail', label: '우편', icon: <Mail className="w-4 h-4" />, onClick: onOpenMail, alert: mailNotification },
    {
      key: 'event',
      label: '이벤트',
      icon: <UiIcon id="reward" className="w-4 h-4" fallback={<Gift className="w-4 h-4" />} />,
      onClick: () => onOpenEvents(),
      alert: eventNotification,
    },
    ...utilItems.map((u) => ({ ...u, alert: false })),
  ];

  const chatForm = (
    <form onSubmit={submitChat} className="ph-chat-form">
      <input
        value={chatInput}
        onChange={(e) => setChatInput(e.target.value)}
        maxLength={100}
        placeholder="메시지 입력"
        aria-label="채팅 메시지"
      />
      <button type="submit" aria-label="보내기" className="ui-btn-ghost">
        <Send />
      </button>
    </form>
  );

  return (
    <div ref={hudRootRef} className="ph-root pointer-events-none absolute inset-0 z-20 select-none">
      {/* ================= PC / landscape (≥ md) ================= */}
      {isDesktop ? (
        <div>
          {/* Top-left: character frame */}
          <section aria-label="캐릭터 정보" className="ph-profile ui-panel pointer-events-auto">
            <button
              type="button"
              onClick={onOpenProfile}
              className="ph-profile-btn"
              aria-label={`내 정보 열기 · Lv.${profile.level} ${profile.nickname}`}
            >
              <div className="ph-portrait">
                <div>
                  <AvatarPreviewCanvas appearance={profile.appearance} scale={1.2} state="idle" />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <div className="ph-name">
                  <b>Lv.{profile.level}</b>
                  {profile.nickname}
                </div>
                <div className="ph-class">
                  {profile.advancedClass ?? cls.name}
                  <span className="ph-power"> · 전투력 <b>{combatPower.toLocaleString()}</b></span>
                </div>
              </div>
            </button>
            <div
              className="ph-exp ui-track"
              role="progressbar"
              aria-label="경험치"
              aria-valuenow={expPct}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <span style={{ width: `${expPct}%` }} />
            </div>
            {lifeSkill && <LifeBar profile={profile} activity={lifeSkill} className="ph-life-pc" />}
          </section>

          {/* Top-center: borrowed-day pill */}
          {inLifeField ? (
            <div className="ph-time ph-room-left ui-panel pointer-events-auto">
              <span>{lifeFieldName}</span>
              <button type="button" onClick={() => onOpenLicense(licenseSkill)} style={{ minHeight: 44, minWidth: 44 }}>생활 면허</button>
              <button type="button" onClick={onLeaveMine} style={{ minHeight: 44, minWidth: 44 }}>광장으로</button>
              {hunt && <button type="button" onClick={onEnterDungeon} style={{ minHeight: 44 }}>전투 중 <HuntTime hunt={hunt} /></button>}
            </div>
          ) : innRoom ? (
            <div className="ph-time ph-room-left ui-panel pointer-events-auto">
              <span>{innRoom.room}호실 · <RoomLeft stay={innRoom} /></span>
              <button type="button" onClick={onLeaveInn}>나가기</button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onTriggerSunset}
              disabled={sunsetActive}
              title="클릭하여 일몰 연출 보기"
              className={`ph-time ui-panel pointer-events-auto ${sunsetActive ? 'is-sunset' : ''}`}
            >
              <Sun className="w-[15px] h-[15px]" />
              <span>{sunsetActive ? '일몰 임박' : `낮 ${hrs}:${mins}`}</span>
            </button>
          )}

          {/* Top-right: currency + system */}
          <div className="ph-sysbar ui-panel pointer-events-auto" role="toolbar" aria-label="재화와 시스템">
            <span className="ph-sys-item" title="골드">
              <Coins />
              {profile.gold.toLocaleString()}G
            </span>
            <span className="ph-sys-item" title="별조각">
              <Gem />
              별조각 {profile.starShards.toLocaleString()}
            </span>
            {currentChannel && (
              <button type="button" className="ph-sys-btn" onClick={onOpenServer} aria-label={`채널 CH.${currentChannel}, 채널 이동`}>
                CH.{currentChannel}
              </button>
            )}
            <button type="button" className="ph-sys-btn" onClick={onOpenMail} aria-label="우편" title="우편">
              <Mail />
              {mailNotification && <span className="ui-dot" />}
            </button>
            <button type="button" className="ph-sys-btn" onClick={onOpenSettings} aria-label="설정" title="설정">
              <Settings />
            </button>
          </div>

          {/* Right: quest tracker + content entry */}
          {lifeActivity && <MineDock activity={lifeActivity} hud={miningHud} onTrigger={onTriggerMine} onCancel={onCancelMine} className="is-pc" />}
          {lifeFishing && <FishingDock hud={fishingHud} onTrigger={onTriggerFishing} onCancel={onCancelFishing} className="is-pc" />}
          {!inLifeField && (
          <div className="ph-right pointer-events-auto">
            {!compactHud && (
              <section className="ph-quest ui-panel" aria-label="퀘스트 트래커">
                <button type="button" className="ph-quest-head" onClick={onOpenQuests} aria-label="퀘스트 창 열기">
                  <ScrollText />
                  퀘스트
                  {claimableQuests > 0 && <span className="ui-dot" />}
                </button>
                {trackedQuests.length > 0 ? (
                  <ul>
                    {trackedQuests.map((r) => (
                      <li key={r.def.id} className={r.done ? 'is-done' : undefined}>
                        <span className="ph-q-box" />
                        <span className="ph-q-title">{r.def.title}</span>
                        <span className="ph-q-count">{r.done ? '완료' : `${r.current}/${r.def.target}`}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="ph-quest-empty">진행 중인 퀘스트가 없습니다.</div>
                )}
              </section>
            )}
            <button type="button" onClick={onEnterDungeon} className="ph-cta-main ui-btn-point">
              <UiIcon id="dungeon" className="w-[18px] h-[18px]" fallback={<Swords />} />
              {hunt ? <span>전투 중 <HuntTime hunt={hunt} /></span> : '일던 자동사냥'}
            </button>
            <button type="button" onClick={onOpenBossRaid} className="ph-cta-sub ui-btn-sub">
              <UiIcon id="boss" className="w-4 h-4" fallback={<Shield />} />
              보스 레이드
            </button>
            {inPlaza && (
              <div className="grid grid-cols-2 gap-1.5">
                <button type="button" onClick={() => onEnterLifeField('solaris_mine')} className="ph-cta-sub ui-btn-sub" style={{ minHeight: 44, minWidth: 44 }}>
                  <Pickaxe />
                  채굴 광산
                </button>
                <button type="button" onClick={() => onEnterLifeField('solaris_lumber')} className="ph-cta-sub ui-btn-sub" style={{ minHeight: 44, minWidth: 44 }}>
                  <Trees />
                  벌목장
                </button>
                <button type="button" onClick={() => onEnterLifeField('solaris_farm')} className="ph-cta-sub ui-btn-sub" style={{ minHeight: 44, minWidth: 44 }}>
                  <Sprout />
                  농장
                </button>
                <button type="button" onClick={() => onEnterLifeField('solaris_fishing')} className="ph-cta-sub ui-btn-sub" style={{ minHeight: 44, minWidth: 44 }}>
                  <Fish />
                  낚시터
                </button>
                <button type="button" onClick={() => onOpenLicense(licenseSkill)} className="ph-cta-sub ui-btn-sub col-span-2" style={{ minHeight: 44, minWidth: 44 }}>
                  <BookMarked />
                  생활 면허
                </button>
              </div>
            )}
            <EventBanner profile={profile} onOpen={onOpenEvents} className="ph-event-banner" />
          </div>
          )}

          <div className="ph-bottom">
            {/* Bottom-left: chat (full panel, or one-line preview on short landscape) */}
            {compactHud && !mobileChatOpen ? (
              <button type="button" className="ph-chat-line ui-panel pointer-events-auto" onClick={() => setMobileChatOpen(true)}>
                <MessageSquare />
                <span>
                  {lastChat ? (lastChat.system ? lastChat.text : `${lastChat.senderName}: ${lastChat.text}`) : '광장에 말 걸기...'}
                </span>
                <ChevronUp />
              </button>
            ) : (
              <section aria-label="광장 채팅" className="ph-chat ui-panel pointer-events-auto">
                <div className="flex items-center gap-1">
                  <div className="ph-chat-tabs flex-1" role="group" aria-label="채팅 필터">
                    {CHAT_TABS.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        aria-pressed={chatFilter === t.id}
                        className="ph-chat-tab"
                        onClick={() => setChatFilter(t.id)}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                  {compactHud && (
                    <button type="button" className="ui-btn-ghost w-7 h-7" onClick={() => setMobileChatOpen(false)} aria-label="채팅 접기">
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <ChatLog key={chatFilter} messages={visibleChats} selfId={profile.id} />
                {chatForm}
              </section>
            )}

            {/* Bottom-center: quick slots (emotes 1~4, photo 5) */}
            <div className="ph-quick-wrap">
              <div className="ph-quick pointer-events-auto" role="toolbar" aria-label="퀵슬롯">
                {EMOTES.map((em, i) => (
                  <button
                    key={em.id}
                    type="button"
                    className="ph-slot ui-panel"
                    onClick={() => onEmote(em.id)}
                    aria-label={`이모트 ${em.label}`}
                  >
                    {em.icon}
                    <span className="ph-slot-key">{i + 1}</span>
                    <span className="ph-slot-tip">{em.label}</span>
                  </button>
                ))}
                {!compactHud && (
                  <button type="button" className="ph-slot ui-panel" onClick={onOpenPhotoMode} aria-label="사진 모드">
                    <Camera />
                    <span className="ph-slot-key">5</span>
                    <span className="ph-slot-tip">사진</span>
                  </button>
                )}
              </div>
            </div>

            {/* Bottom-right: menu bar (collapses to one button on short landscape) */}
            <nav aria-label="광장 메뉴" className="ph-menu ui-panel pointer-events-auto">
              {!compactHud &&
                dockItems.map((it) => (
                  <button key={it.key} type="button" onClick={it.onClick} className="ph-menu-btn">
                    {it.icon}
                    <span>{it.label}</span>
                    {it.alert && <span className="ui-dot" />}
                  </button>
                ))}
              {!compactHud && <span className="ph-menu-sep" aria-hidden />}
              <button
                type="button"
                data-util-drawer-toggle
                ref={utilToggleRef}
                onClick={() => setUtilDrawerOpen((v) => !v)}
                aria-expanded={utilDrawerOpen}
                className="ph-menu-btn"
              >
                <Menu />
                <span>메뉴</span>
                {compactHud && menuHasAlert && <span className="ui-dot" />}
              </button>

              {utilDrawerOpen && (
                <div data-util-drawer className={`ph-pop ui-panel ${compactHud ? 'is-grid' : ''}`}>
                  {compactHud
                    ? [...dockItems, ...utilItems.map((u) => ({ ...u, alert: false }))].map((it) => (
                        <button
                          key={it.key}
                          type="button"
                          className="ph-menu-btn"
                          onClick={() => {
                            setUtilDrawerOpen(false);
                            it.onClick();
                          }}
                        >
                          {it.icon}
                          <span>{it.label}</span>
                          {it.alert && <span className="ui-dot" />}
                        </button>
                      ))
                    : utilItems.map((it) => (
                        <button
                          key={it.key}
                          type="button"
                          onClick={() => {
                            setUtilDrawerOpen(false);
                            it.onClick();
                          }}
                        >
                          {it.icon}
                          {it.label}
                        </button>
                      ))}
                </div>
              )}
            </nav>
          </div>
        </div>
      ) : (
        /* ================= MOBILE PORTRAIT (< md) ================= */
        <div className="text-ui-text">
          {/* Top row: profile + time / channel */}
          <div className="absolute inset-x-3 top-3 grid grid-cols-[1fr_92px] items-start gap-1.5">
            <section aria-label="캐릭터 정보" className="ui-panel pointer-events-auto row-span-2 p-2.5">
              <div className="flex items-center gap-2.5">
                <div className="w-12 h-12 shrink-0 rounded-[9px] bg-ui-sunken border border-ui-line overflow-hidden flex items-center justify-center">
                  <div className="scale-[0.95] translate-y-1">
                    <AvatarPreviewCanvas appearance={profile.appearance} scale={1.2} state="idle" />
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-extrabold truncate leading-tight">
                    <span className="mr-1">Lv.{profile.level}</span>
                    {profile.nickname}
                  </div>
                  <div className="text-[12px] text-ui-text-2 truncate leading-tight mt-0.5">
                    {profile.advancedClass ?? cls.name} · 전투력 <b className="text-ui-text tabular-nums">{combatPower.toLocaleString()}</b>
                  </div>
                  <div className="ui-track h-1 my-1.5" role="progressbar" aria-label="경험치" aria-valuenow={expPct}>
                    <span style={{ width: `${expPct}%` }} />
                  </div>
                  <div className="flex items-center gap-3 text-[12px] font-bold tabular-nums">
                    <span className="flex items-center gap-1">
                      <Coins className="w-3.5 h-3.5 text-ui-text-2" />
                      {profile.gold.toLocaleString()}G
                    </span>
                    <span className="flex items-center gap-1">
                      <Gem className="w-3.5 h-3.5 text-ui-text-2" />
                      {profile.starShards}
                    </span>
                  </div>
                  {lifeSkill && <LifeBar profile={profile} activity={lifeSkill} className="ph-life-mobile" />}
                </div>
              </div>
            </section>
            {inLifeField ? (
              <button
                type="button"
                onClick={onLeaveMine}
                className="ui-panel pointer-events-auto min-h-[44px] px-2 rounded-full! text-[12px] font-extrabold leading-tight flex flex-col items-center justify-center cursor-pointer"
                aria-label="광장으로 돌아가기"
              >
                <span className="text-[10.5px] font-semibold text-ui-text-2">{lifeFieldName}</span>
                광장으로
              </button>
            ) : innRoom ? (
              <button
                type="button"
                onClick={onLeaveInn}
                className="pointer-events-auto h-[38px] rounded-full bg-ui-point text-ui-point-ink text-[12px] font-extrabold leading-tight whitespace-nowrap tabular-nums cursor-pointer"
              >
                나가기
                <span className="block text-[10.5px] font-semibold"><RoomLeft stay={innRoom} /></span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onTriggerSunset}
                disabled={sunsetActive}
                className={`ui-panel pointer-events-auto h-[38px] px-3 rounded-full! text-[12px] font-bold flex items-center justify-center gap-1.5 whitespace-nowrap tabular-nums ${
                  sunsetActive ? 'border-ui-point! text-ui-point' : ''
                }`}
              >
                <Sun className="w-3.5 h-3.5 shrink-0" />
                <span>{sunsetActive ? '일몰 임박' : `낮 ${hrs}:${mins}`}</span>
              </button>
            )}
            {currentChannel && (
              <button
                type="button"
                onClick={onOpenServer}
                className="ui-panel pointer-events-auto h-[38px] px-3 rounded-full! text-[12px] font-bold flex items-center justify-center tabular-nums cursor-pointer"
              >
                CH.{currentChannel}
              </button>
            )}
            {!inLifeField && <EventBanner profile={profile} onOpen={onOpenEvents} compact className="col-start-2 ph-event-banner is-compact" />}
          </div>

          {lifeActivity && !mobileChatOpen && <MineDock activity={lifeActivity} hud={miningHud} onTrigger={onTriggerMine} onCancel={onCancelMine} className="is-mobile" />}
          {lifeFishing && !mobileChatOpen && <FishingDock hud={fishingHud} onTrigger={onTriggerFishing} onCancel={onCancelFishing} className="is-mobile" />}

          {/* Chat preview or expanded chat */}
          <div className="pointer-events-auto absolute inset-x-3 bottom-[84px]">
            {mobileChatOpen ? (
              <section className="ui-panel p-2.5">
                <div className="flex items-center justify-between mb-1.5">
                  <strong className="text-[12px]">광장 채팅</strong>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      data-emote-toggle
                      onClick={() => setEmoteOpen((v) => !v)}
                      className="ui-btn-ghost w-8 h-8"
                      aria-label="이모트"
                    >
                      <Smile className="w-4 h-4" />
                    </button>
                    <button type="button" onClick={() => setMobileChatOpen(false)} className="ui-btn-ghost w-8 h-8" aria-label="채팅 접기">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                {emoteOpen && (
                  <div data-emote-box className="flex gap-1 mb-2">
                    {EMOTES.map((em) => (
                      <button
                        key={em.id}
                        type="button"
                        onClick={() => {
                          onEmote(em.id);
                          setEmoteOpen(false);
                        }}
                        className="ui-btn-sub flex-1 h-9 text-[12px]"
                      >
                        {em.label}
                      </button>
                    ))}
                  </div>
                )}
                <ChatLog messages={chats} selfId={profile.id} />
                {chatForm}
              </section>
            ) : (
              <button
                type="button"
                onClick={() => setMobileChatOpen(true)}
                className="ui-panel w-full min-h-[44px] px-3 flex items-center gap-2 text-left text-[12px] cursor-pointer"
              >
                <MessageSquare className="w-4 h-4 text-ui-text-2 shrink-0" />
                <span className="flex-1 min-w-0 truncate">
                  {lastChat ? (
                    <>
                      {!lastChat.system && <b className="text-ui-text-2 mr-1">{lastChat.senderName}:</b>}
                      <span className={lastChat.system ? 'text-ui-point' : ''}>{lastChat.text}</span>
                    </>
                  ) : (
                    <span className="text-ui-text-3">광장에 말 걸기...</span>
                  )}
                </span>
                <ChevronUp className="w-4 h-4 text-ui-text-2 shrink-0" />
              </button>
            )}
          </div>

          {/* Bottom bar: [보스 / 일던 / 메뉴] ↔ horizontal menu strip */}
          <div className="pointer-events-auto absolute inset-x-3 bottom-3">
            {lifeOpen && inPlaza && !mobileMenuOpen && (
              <div data-life-popover className="ui-panel absolute inset-x-0 bottom-full mb-2 grid grid-cols-2 gap-1 p-1" role="region" aria-label="생활 필드">
                <button type="button" onClick={() => { setLifeOpen(false); onEnterLifeField('solaris_mine'); }} className="ui-btn-sub min-h-[48px] gap-1.5 text-[14px]">
                  <Pickaxe className="w-[18px] h-[18px]" />
                  <span>채굴 광산</span>
                </button>
                <button type="button" onClick={() => { setLifeOpen(false); onEnterLifeField('solaris_lumber'); }} className="ui-btn-sub min-h-[48px] gap-1.5 text-[14px]">
                  <Trees className="w-[18px] h-[18px]" />
                  <span>벌목장</span>
                </button>
                <button type="button" onClick={() => { setLifeOpen(false); onEnterLifeField('solaris_farm'); }} className="ui-btn-sub min-h-[48px] gap-1.5 text-[14px]">
                  <Sprout className="w-[18px] h-[18px]" />
                  <span>농장</span>
                </button>
                <button type="button" onClick={() => { setLifeOpen(false); onEnterLifeField('solaris_fishing'); }} className="ui-btn-sub min-h-[48px] gap-1.5 text-[14px]">
                  <Fish className="w-[18px] h-[18px]" />
                  <span>낚시터</span>
                </button>
                <button type="button" onClick={() => { setLifeOpen(false); onOpenLicense(licenseSkill); }} className="ui-btn-sub col-span-2 min-h-[48px] gap-1.5 text-[14px]">
                  <BookMarked className="w-[18px] h-[18px]" />
                  <span>생활 면허</span>
                </button>
              </div>
            )}
            {mobileMenuOpen ? (
              <div data-mobile-menu className="ui-panel flex flex-nowrap overflow-x-auto no-scrollbar gap-1 p-1">
                {mobileSquareItems.map((it) => (
                  <button
                    key={it.key}
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      it.onClick();
                    }}
                    className="relative flex-none w-[54px] h-[54px] rounded-lg border border-ui-line flex flex-col items-center justify-center gap-1 px-0.5 text-[11px] font-bold whitespace-nowrap cursor-pointer active:bg-ui-hover [&_svg]:w-4 [&_svg]:h-4"
                  >
                    {it.icon}
                    <span>{it.label}</span>
                    {it.alert && <span className="ui-dot absolute top-1 right-1 w-1.5! h-1.5!" />}
                  </button>
                ))}
              </div>
            ) : (
              <nav aria-label="주 행동" className={`ui-panel grid gap-1 p-1 ${inLifeField ? (hunt ? 'grid-cols-4' : 'grid-cols-3') : inPlaza ? 'grid-cols-4' : 'grid-cols-3'}`}>
                {inLifeField && (
                  <button type="button" onClick={onLeaveMine} className="ui-btn-sub min-h-[54px] flex-col gap-1 text-[14px]">
                    <Sun className="w-[18px] h-[18px]" />
                    <span>광장으로</span>
                  </button>
                )}
                {inLifeField && (
                  <button type="button" onClick={() => onOpenLicense(licenseSkill)} className="ui-btn-sub min-h-[54px] flex-col gap-1 text-[14px]">
                    <BookMarked className="w-[18px] h-[18px]" />
                    <span>면허</span>
                  </button>
                )}
                {!inLifeField && <button type="button" onClick={onOpenBossRaid} className="ui-btn-sub min-h-[54px] flex-col gap-1 text-[14px]">
                  <UiIcon id="boss" className="w-[18px] h-[18px]" fallback={<Shield className="w-[18px] h-[18px]" />} />
                  <span>보스</span>
                </button>}
                {(!inLifeField || hunt) && (
                  <button type="button" onClick={onEnterDungeon} className="ui-btn-point min-h-[54px] flex-col gap-1 text-[14px]">
                    <UiIcon id="dungeon" className="w-[18px] h-[18px]" fallback={<Swords className="w-[18px] h-[18px]" />} />
                    {hunt ? <span className="leading-tight text-center">전투 중<br /><HuntTime hunt={hunt} /></span> : <span>일던</span>}
                  </button>
                )}
                {inPlaza && (
                  <button
                    type="button"
                    data-life-toggle
                    ref={lifeToggleRef}
                    onClick={() => setLifeOpen((v) => !v)}
                    aria-expanded={lifeOpen}
                    className="ui-btn-sub min-h-[54px] flex-col gap-1 text-[14px]"
                  >
                    <Sprout className="w-[18px] h-[18px]" />
                    <span>생활</span>
                  </button>
                )}
                <button
                  type="button"
                  data-mobile-menu-toggle
                  ref={mobileMenuToggleRef}
                  onClick={() => setMobileMenuOpen(true)}
                  aria-expanded={mobileMenuOpen}
                  className="ui-btn-ghost relative min-h-[54px] flex-col gap-1 text-[12px] text-ui-text!"
                >
                  <LayoutGrid className="w-[18px] h-[18px]" />
                  <span>메뉴</span>
                  {menuHasAlert && <span className="ui-dot absolute top-2 right-5" />}
                </button>
              </nav>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

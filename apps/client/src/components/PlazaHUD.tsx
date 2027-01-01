import { MANUAL_DUNGEON_NAME } from '../config/features';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ChatLog } from './ChatLog';
import { ResizableChat } from './ResizableChat';
import { useChatEnter } from './useChatEnter';
import { getMenuHotkeyLabel, isTypingTarget, withHotkey, type PlazaMenuId } from './windowHotkeys';
import { useWindowStack } from './windowStack';
import { EventBanner } from './EventBanner';
import type { PlazaEventId } from './plazaEvents';
import {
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
  Megaphone,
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
  PawPrint,
} from 'lucide-react';
import type { CharacterProfile, ChatMessage, EmoteId, FieldMapId, QuestState } from '@moratorium/shared';
import { STARTER_CLASSES, FIELD_MAPS, computeCombatPower, maxLifeExpForLevel, gatherPowerForLifeLevel, getLifeLicenses, lifeLicenseGrade, LIFE_SKILLS, questsOfPeriod, LIFE_MAX_LEVEL } from '@moratorium/shared';
import type { FieldMapDef, GatherActivity, LifeSkillId, RanchFeedId } from '@moratorium/shared';
import type { MiningHudSnapshot } from '../game/mineController';
import type { FishingHudSnapshot } from '../game/fishingController';
import type { RanchHudSnapshot } from '../game/ranchTypes';
import { RanchDock, RanchPanel } from './RanchHud';
import { MiniMap } from './MiniMap';
import { PlazaDial } from './PlazaDial';
import type { MinimapView } from '../game/minimap';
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

type LifeFieldId = Exclude<FieldMapId, 'solaris_plaza'>;
const LIFE_FIELDS: { id: LifeFieldId; label: string; short?: string; icon: React.ReactNode }[] = [
  { id: 'solaris_mine', label: '채굴 광산', short: '광산', icon: <Pickaxe /> },
  { id: 'solaris_lumber', label: '벌목장', short: '벌목', icon: <Trees /> },
  { id: 'solaris_farm', label: '농장', icon: <Sprout /> },
  { id: 'solaris_fishing', label: '낚시터', short: '낚시', icon: <Fish /> },
  { id: 'solaris_ranch', label: '목장', icon: <PawPrint /> },
];

interface Props {
  profile: CharacterProfile;
  onlineCount: number;
  /** Missing in the public demo, which has no other players. */
  currentChannel?: number;
  wsConnected: boolean;
  sunsetActive: boolean;
  /** The room of the inn this player is in. */
  innRoom: InnStay | null;
  onLeaveInn: () => void;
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
  noticeUnread: boolean;
  onOpenNotice: () => void;
  /** Only for GMs. */
  onOpenMegaphone?: () => void;
  onOpenMail: () => void;
  onOpenServer: () => void;
  onCheat: () => void;
  onOpenSettings: () => void;
  onOpenPhotoMode: () => void;
  /** The hunt that goes on in the background; its button leads back to the fight. */
  hunt: HuntSession | null;
  onEnterDungeon: () => void;
  onOpenManualDungeon: () => void;
  onTriggerSunset: () => void;
  activeFieldId: FieldMapId;
  miningHud: MiningHudSnapshot | null;
  fishingHud: FishingHudSnapshot | null;
  /** Only on the ranch. */
  ranch: { hud: RanchHudSnapshot | null; onDeed: () => void; onGather: () => void; onDropSack: () => void; onTakeSack: (feed: RanchFeedId) => void };
  getMinimap: () => MinimapView | null;
  onEnterLifeField: (fieldId: LifeFieldId) => void;
  onLeaveMine: () => void;
  /** Opens the 생활 면허첩 (docs/31), on the licence of the field the player is in. */
  onOpenLicense: (skill: LifeSkillId) => void;
  onTriggerMine: () => void;
  onCancelMine: () => void;
  onTriggerFishing: () => void;
  onCancelFishing: () => void;
  onOpenPet: () => void;
  /** A wild pet in reach (docs/40-pets.md): the dock offers taming it. */
  wildPetPrompt: boolean;
  /** A taming is under way: the dock offers no logging until it ends. */
  wildPetBusy: boolean;
  onTameWildPet: () => void;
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
          <b className="text-ui-text">! 입질!</b>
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
    ) : hud?.state === 'reeling' ? (
      <div className="ph-mine-card ui-panel pointer-events-none">
        <div className="ph-mine-info">
          <b className="text-ui-text">대어가 걸렸어요!</b>
          <span>Z 또는 화면을 누르고 있으면 낚시 바가 올라가요.</span>
          <div className="ui-track" role="progressbar" aria-label="포획 진행도" aria-valuenow={hud.reelPct} aria-valuemin={0} aria-valuemax={100}>
            <span style={{ width: `${hud.reelPct}%` }} />
          </div>
        </div>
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
  activity: GatherActivity | null;
  hud: MiningHudSnapshot | null;
  onTrigger: () => void;
  onCancel: () => void;
  className: string;
  /** A wild pet in reach: Z tames it before any tree. While taming, no tree is offered. */
  wildPet?: { prompt: boolean; busy: boolean; onTame: () => void };
}> = ({ activity, hud, onTrigger, onCancel, className, wildPet }) => {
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
    ) : wildPet?.prompt ? (
      <button type="button" className="ui-btn-point ph-mine-btn pointer-events-auto" onClick={wildPet.onTame}>
        <PawPrint className="w-4 h-4" />
        [Z] 야생 동물 테이밍
      </button>
    ) : wildPet?.busy ? (
      <div className="ph-mine-hint ui-panel pointer-events-none" role="status">
        야생 동물을 달래는 중 · 이동하면 중단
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

/** A mouse: the chat box can be resized. Phones and tablets keep its default size. */
const MOUSE_QUERY = '(hover: hover) and (pointer: fine)';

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

/** The life skill of a place: the field's own, or null in the plaza and the inn rooms. */
function lifeSkillOfPlace(activeFieldId: string, inRoom: boolean): LifeSkillId | null {
  if (inRoom) return null;
  const field = (FIELD_MAPS as Record<string, FieldMapDef | undefined>)[activeFieldId];
  if (field?.mining) return field.mining.activity ?? 'mining';
  if (field?.fishing) return 'fishing';
  if (activeFieldId === 'solaris_farm') return 'farming';
  if (activeFieldId === 'solaris_ranch') return 'ranching';
  return null;
}

/** Menu buttons (by item key) that have a keyboard shortcut (windowHotkeys.ts). */
const ITEM_HOTKEY: Partial<Record<string, PlazaMenuId>> = {
  wardrobe: 'wardrobe',
  skill: 'skill',
  profile: 'myInfo',
  pet: 'pet',
  bag: 'bag',
  enhance: 'enhance',
  shop: 'shop',
  craft: 'craft',
  market: 'dismantle',
  quest: 'quest',
  settings: 'settings',
  mail: 'mail',
  event: 'event',
};

/** A quiet shortcut hint for a menu button: the hover title "가방 (I)" and the shortcut for screen readers. */
function hotkeyHint(itemKey: string, label: string): { title?: string; 'aria-keyshortcuts'?: string } {
  const id = ITEM_HOTKEY[itemKey];
  return id ? { title: withHotkey(label, id), 'aria-keyshortcuts': getMenuHotkeyLabel(id) } : {};
}

/** The licence the 생활 면허 button (and its hotkey) opens on: the field's own, or mining in the plaza. */
export function licenseSkillOfPlace(activeFieldId: string, inRoom: boolean): LifeSkillId {
  return lifeSkillOfPlace(activeFieldId, inRoom) ?? 'mining';
}

export const PlazaHUD: React.FC<Props> = ({
  profile,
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
  noticeUnread,
  onOpenNotice,
  onOpenMegaphone,
  onOpenMail,
  onOpenServer,
  onCheat,
  onOpenSettings,
  onOpenPhotoMode,
  hunt,
  onEnterDungeon,
  onOpenManualDungeon,
  onTriggerSunset,
  activeFieldId,
  miningHud,
  fishingHud,
  ranch,
  getMinimap,
  onEnterLifeField,
  onLeaveMine,
  onOpenLicense,
  onTriggerMine,
  onCancelMine,
  onTriggerFishing,
  onCancelFishing,
  onOpenPet,
  wildPetPrompt,
  wildPetBusy,
  onTameWildPet,
}) => {
  const wildPet = { prompt: wildPetPrompt, busy: wildPetBusy, onTame: onTameWildPet };
  const lifeMining = !innRoom ? (FIELD_MAPS[activeFieldId] as FieldMapDef | undefined)?.mining : undefined;
  const lifeFishing = !innRoom ? Boolean((FIELD_MAPS[activeFieldId] as FieldMapDef | undefined)?.fishing) : false;
  const lifeActivity: GatherActivity | null = lifeMining ? (lifeMining.activity ?? 'mining') : null;
  const petDock = !innRoom && (wildPetBusy || (wildPetPrompt &&
    (!fishingHud || fishingHud.state === 'idle') && !ranch.hud?.busy && !ranch.hud?.petting));
  const inLifeField = !innRoom && activeFieldId !== 'solaris_plaza';
  const lifeSkill = lifeSkillOfPlace(activeFieldId, Boolean(innRoom));
  const lifeFieldName = FIELD_MAPS[activeFieldId]?.name ?? '';
  const licenseSkill = licenseSkillOfPlace(activeFieldId, Boolean(innRoom));
  /** Any window open: the emote keys and Enter-to-chat stay out of its way (the HUD itself stays clickable). */
  const windows = useWindowStack();
  const windowsOpenRef = useRef(windows.hasOpenWindows);
  windowsOpenRef.current = windows.hasOpenWindows;
  const [chatInput, setChatInput] = useState('');
  const [chatFilter, setChatFilter] = useState<ChatFilter>('all');
  const [emoteOpen, setEmoteOpen] = useState(false);
  const [utilDrawerOpen, setUtilDrawerOpen] = useState(false);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [lifeOpen, setLifeOpen] = useState(false);
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const compactHud = useMediaQuery(COMPACT_QUERY);
  const hasMouse = useMediaQuery(MOUSE_QUERY);
  const chatInputRef = useRef<HTMLInputElement | null>(null);
  /** The one-line chat was unfolded by Enter, so leaving the input folds it again. */
  const unfoldedByEnterRef = useRef(false);
  const utilToggleRef = useRef<HTMLButtonElement | null>(null);
  const mobileMenuToggleRef = useRef<HTMLButtonElement | null>(null);
  const lifeToggleRef = useRef<HTMLButtonElement | null>(null);
  // 생활 popover: close on outside pointerdown, Escape (restoring focus), or when the place or the layout changes.
  useEffect(() => {
    if (!lifeOpen) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Element | null;
      if (t && !t.closest('[data-life-popover]') && !t.closest('[data-life-toggle]')) setLifeOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) {
        // Handled here: the window stack (on window, after document) leaves the topmost window open.
        e.preventDefault();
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
    setLifeOpen(false);
  }, [activeFieldId, innRoom, isDesktop]);

  const hudRootRef = useRef<HTMLDivElement | null>(null);
  const cls = STARTER_CLASSES[profile.classId];
  const combatPower = useMemo(() => computeCombatPower(profile), [profile]);
  const expPct = Math.min(100, Math.round((profile.exp / Math.max(1, profile.maxExp)) * 100));

  const lastChat = chats.length > 0 ? chats[chats.length - 1] : null;
  const menuHasAlert = claimableQuests > 0 || skillAlert || eventNotification || mailNotification;

  const visibleChats = useMemo(() => {
    if (chatFilter === 'system') return chats.filter((m) => m.system || m.megaphone);
    if (chatFilter === 'talk') return chats.filter((m) => !m.system);
    return chats;
  }, [chats, chatFilter]);

  // Quest tracker: claimable first, then in progress; claimed quests drop out.
  const trackedQuests = useMemo(() => {
    const rows = [...questsOfPeriod('daily',questState), ...questsOfPeriod('weekly')]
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
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      // Handled here: the window stack (on window, after document) leaves the topmost window open.
      e.preventDefault();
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
    // On document, so it runs before the window stack's Escape listener on window.
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen, utilDrawerOpen, emoteOpen]);

  // Quick-slot hotkeys 1~5 (ignored while typing or while any window is open)
  const quickRef = useRef({ onEmote, onOpenPhotoMode });
  quickRef.current = { onEmote, onOpenPhotoMode };
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
      if (isTypingTarget(document.activeElement)) return;
      if (windowsOpenRef.current || hudRootRef.current?.closest('[inert]')) return;
      const idx = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(e.code);
      if (idx < 0) return;
      if (idx < EMOTES.length) quickRef.current.onEmote(EMOTES[idx].id);
      else quickRef.current.onOpenPhotoMode();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Enter: open the input → send (the input stays open) → on an empty input, close it.
  useChatEnter(hudRootRef, () => {
    if (!chatInputRef.current) {
      unfoldedByEnterRef.current = true;
      flushSync(() => setMobileChatOpen(true));
    }
    chatInputRef.current?.focus();
  }, windowsOpenRef);
  const foldChat = () => {
    unfoldedByEnterRef.current = false;
    setMobileChatOpen(false);
  };
  const submitChat = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = chatInput.trim();
    setChatInput('');
    if (clean) return onSendChat(clean);
    chatInputRef.current?.blur();
    if (unfoldedByEnterRef.current) foldChat();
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
    { key: 'pet', label: '펫', icon: <PawPrint />, onClick: onOpenPet, alert: false },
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
      {onOpenMegaphone && (
        <button type="button" onClick={onOpenMegaphone} aria-label="서버 확성기" title="서버 확성기" className="ui-btn-ghost">
          <Megaphone />
        </button>
      )}
      <input
        ref={chatInputRef}
        value={chatInput}
        onChange={(e) => setChatInput(e.target.value)}
        onKeyDown={(e) => {
          // Holding Enter down must not send and then close in one go.
          if (e.key === 'Enter' && e.repeat) e.preventDefault();
        }}
        maxLength={100}
        placeholder="메시지 입력"
        aria-label="채팅 메시지"
      />
      <button type="submit" aria-label="보내기" className="ui-btn-ghost">
        <Send />
      </button>
    </form>
  );

  const dial = (
    <PlazaDial
      gold={profile.gold}
      starShards={profile.starShards}
      sunsetActive={sunsetActive}
      onTriggerSunset={inLifeField || innRoom ? undefined : onTriggerSunset}
      currentChannel={currentChannel}
      onOpenServer={onOpenServer}
      noticeUnread={noticeUnread}
      onOpenNotice={onOpenNotice}
      mailNotification={mailNotification}
      onOpenMail={onOpenMail}
      onOpenSettings={onOpenSettings}
    />
  );

  return (
    <div ref={hudRootRef} className="ph-root pointer-events-none absolute inset-0 z-20 select-none">
      {/* ================= PC / landscape (≥ md) ================= */}
      {isDesktop ? (
        <div>
          {/* Top-left: character frame, quest tracker below it */}
          <div className="ph-left">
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
            <RanchPanel hud={ranch.hud} />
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
          </div>

          {/* Top-center: only away from the town square, where you are and the way out */}
          {inLifeField ? (
            <div className="ph-place ui-panel pointer-events-auto">
              <span>{lifeFieldName}</span>
              <button type="button" onClick={onLeaveMine} style={{ minHeight: 44, minWidth: 44 }}>광장으로</button>
            </div>
          ) : innRoom ? (
            <div className="ph-place ui-panel pointer-events-auto">
              <span>{innRoom.room}호실 · <RoomLeft stay={innRoom} /></span>
              <button type="button" onClick={onLeaveInn}>나가기</button>
            </div>
          ) : null}

          {/* Top-right: sky, time, currency and system */}
          <div className="ph-dial-spot">{dial}</div>

          {/* Right: minimap + content entry, the same in every field */}
          {(lifeActivity || petDock) && <MineDock activity={lifeActivity} hud={miningHud} onTrigger={onTriggerMine} onCancel={onCancelMine} className="is-pc" wildPet={wildPet} />}
          {!petDock && lifeFishing && <FishingDock hud={fishingHud} onTrigger={onTriggerFishing} onCancel={onCancelFishing} className="is-pc" />}
          {!petDock && <RanchDock {...ranch} className="is-pc" />}
          <div className="ph-right">
            {!innRoom && <MiniMap getView={getMinimap} />}
            <button type="button" onClick={onEnterDungeon} className="ph-cta-main ui-btn-point">
              <UiIcon id="dungeon" className="w-[18px] h-[18px]" fallback={<Swords />} />
              {hunt ? <span>전투 중 <HuntTime hunt={hunt} /></span> : '일던 자동사냥'}
            </button>
            <button type="button" onClick={onOpenManualDungeon} className="ph-cta-sub ui-btn-sub">
              <UiIcon id="boss" className="w-4 h-4" fallback={<Shield />} />
              {MANUAL_DUNGEON_NAME}
            </button>
            {!innRoom && (
              <div className="ph-life-links">
                {LIFE_FIELDS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => onEnterLifeField(f.id)}
                    disabled={f.id === activeFieldId}
                    aria-current={f.id === activeFieldId ? 'location' : undefined}
                    className="ph-cta-sub ui-btn-sub"
                  >
                    {f.icon}
                    {(compactHud && f.short) || f.label}
                  </button>
                ))}
                <button type="button" onClick={() => onOpenLicense(licenseSkill)} className="ph-cta-sub ui-btn-sub is-wide" title={withHotkey('생활 면허', 'lifeLicense')} aria-keyshortcuts={getMenuHotkeyLabel('lifeLicense')}>
                  <BookMarked />
                  생활 면허
                </button>
              </div>
            )}
            <EventBanner profile={profile} onOpen={onOpenEvents} className="ph-event-banner" />
          </div>

          <div className="ph-bottom">
            {/* Bottom-left: chat (full panel, or one-line preview on short landscape) */}
            {compactHud && !mobileChatOpen ? (
              <button type="button" className="ph-chat-line ui-panel pointer-events-auto" onClick={() => setMobileChatOpen(true)}>
                <MessageSquare />
                <span className={lastChat?.megaphone ? 'is-megaphone' : undefined}>
                  {lastChat ? (lastChat.system ? lastChat.text : `${lastChat.senderName}: ${lastChat.text}`) : '광장에 말 걸기...'}
                </span>
                <ChevronUp />
              </button>
            ) : (
              <ResizableChat resizable={hasMouse}>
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
                    <button type="button" className="ui-btn-ghost w-7 h-7" onClick={foldChat} aria-label="채팅 접기">
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <ChatLog key={chatFilter} messages={visibleChats} selfId={profile.id} />
                {chatForm}
              </ResizableChat>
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
                  <button key={it.key} type="button" onClick={it.onClick} className="ph-menu-btn" {...hotkeyHint(it.key, it.label)}>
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
                          {...hotkeyHint(it.key, it.label)}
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
                          {...hotkeyHint(it.key, it.label)}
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
          {/* Top row: profile + dial, with the map and the event button under the dial */}
          <div className="ph-mobile-top">
            <div className="ph-mobile-left">
              <section aria-label="캐릭터 정보" className="ph-mobile-profile ui-panel pointer-events-auto">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 shrink-0 rounded-[9px] bg-ui-sunken border border-ui-line overflow-hidden flex items-center justify-center">
                    <div className="scale-[0.75] translate-y-1">
                      <AvatarPreviewCanvas appearance={profile.appearance} scale={1.2} state="idle" />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0 text-[13px] font-extrabold leading-tight">
                    <div>Lv.{profile.level}</div>
                    <div className="truncate">{profile.nickname}</div>
                  </div>
                </div>
                <div className="text-[12px] text-ui-text-2 leading-tight mt-1.5">
                  <div className="truncate">{profile.advancedClass ?? cls.name}</div>
                  <div className="truncate">전투력 <b className="text-ui-text tabular-nums">{combatPower.toLocaleString()}</b></div>
                </div>
                <div className="ui-track h-1 mt-1.5" role="progressbar" aria-label="경험치" aria-valuenow={expPct} aria-valuemin={0} aria-valuemax={100}>
                  <span style={{ width: `${expPct}%` }} />
                </div>
                {lifeSkill && <LifeBar profile={profile} activity={lifeSkill} className="ph-life-mobile" />}
              </section>
              <RanchPanel hud={ranch.hud} className="is-mobile" />
            </div>
            <div className="ph-mobile-side">
              {dial}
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
              ) : null}
              {!innRoom && <MiniMap getView={getMinimap} className="is-compact" />}
              <EventBanner profile={profile} onOpen={onOpenEvents} compact className="ph-event-banner is-compact pointer-events-auto" />
            </div>
          </div>

          {(lifeActivity || petDock) && !mobileChatOpen && <MineDock activity={lifeActivity} hud={miningHud} onTrigger={onTriggerMine} onCancel={onCancelMine} className="is-mobile" wildPet={wildPet} />}
          {!petDock && !mobileChatOpen && <RanchDock {...ranch} className="is-mobile" />}
          {!petDock && lifeFishing && !mobileChatOpen && <FishingDock hud={fishingHud} onTrigger={onTriggerFishing} onCancel={onCancelFishing} className="is-mobile" />}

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
                    <button type="button" onClick={foldChat} className="ui-btn-ghost w-8 h-8" aria-label="채팅 접기">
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
                      {!lastChat.system && <b className={`mr-1 ${lastChat.megaphone ? 'is-megaphone' : 'text-ui-text-2'}`}>{lastChat.senderName}:</b>}
                      <span className={lastChat.megaphone ? 'is-megaphone' : lastChat.system ? 'text-ui-point' : ''}>{lastChat.text}</span>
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
            {lifeOpen && !innRoom && !mobileMenuOpen && (
              <div data-life-popover className="ui-panel absolute inset-x-0 bottom-full mb-2 grid grid-cols-2 gap-1 p-1" role="region" aria-label="생활 필드">
                {LIFE_FIELDS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => { setLifeOpen(false); onEnterLifeField(f.id); }}
                    disabled={f.id === activeFieldId}
                    aria-current={f.id === activeFieldId ? 'location' : undefined}
                    className="ph-life-go ui-btn-sub"
                  >
                    {f.icon}
                    <span>{f.label}</span>
                  </button>
                ))}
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
              <nav aria-label="주 행동" className={`ui-panel grid gap-1 p-1 ${innRoom ? 'grid-cols-3' : 'grid-cols-4'}`}>
                <button type="button" onClick={onOpenManualDungeon} className="ui-btn-sub min-h-[54px] flex-col gap-1 text-[14px]">
                  <UiIcon id="boss" className="w-[18px] h-[18px]" fallback={<Shield className="w-[18px] h-[18px]" />} />
                  <span>수동</span>
                </button>
                <button type="button" onClick={onEnterDungeon} className="ui-btn-point min-h-[54px] flex-col gap-1 text-[14px]">
                  <UiIcon id="dungeon" className="w-[18px] h-[18px]" fallback={<Swords className="w-[18px] h-[18px]" />} />
                  {hunt ? <span className="leading-tight text-center">전투 중<br /><HuntTime hunt={hunt} /></span> : <span>일던</span>}
                </button>
                {!innRoom && (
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

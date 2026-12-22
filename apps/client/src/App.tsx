import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as PIXI from 'pixi.js';
import type {
  LifeLicenses,
  LifeSkillId,
  AccessoryId,
  AvatarAppearance,
  BossId,
  CharacterProfile,
  QuestMetric,
  QuestState,
  ChatMessage,
  DungeonRoom,
  DungeonZoneId,
  EmoteId,
  EquipSlot,
  EquipmentItem,
  ItemRarity,
  InnRefusal,
  InnRental,
  OutfitId,
  PlazaPlayerSnapshot,
  Seat,
  PotionId,
  CraftedPotionId,
  PotionSettings,
  ShopItemDef,
  WeaponId,
} from '@moratorium/shared';
import {
  ADVANCEMENT_META,
  ATTENDANCE_REWARDS,
  BAG_MAX_SLOTS,
  BOSS_ROSTER,
  EQUIP_SLOTS,
  LEGACY_ACCESSORY_SLOT,
  GEAR_BACKUP_STORAGE_KEY,
  GEAR_SCHEMA_VERSION,
  POTION_DEFS,
  POTION_MAX_STACK,
  POTION_SCHEMA_VERSION,
  adjustPotionStock,
  craftPotion,
  normalizeSkillLoadout,
  equipSkill,
  equipAutoSkill,
  computeSkillLoadout,
  newUnequippedSkills,
  getClassSkills,
  normalizePotionSettings,
  applyCosmetic,
  computeCombatPower,
  createEmptyGear,
  findBestGearLoadout,
  COOKING_RECIPES,
  foodChange,
  FOOD_STACK,
  type MealAction,
  WELCOME_MAIL,
  appraiseMarketPrice,
  canClaimWeeklyReward,
  getKstWeekKey,
  applyQuestEvent,
  claimQuestEntry,
  countClaimableQuests,
  getQuestDef,
  parseQuestState,
  rolloverQuestState,
  DAYLIGHT_BLESSING_DURATION_SEC,
  DUNGEON_ZONES,
  ENHANCE_TABLE,
  MARKET_FEE_RATE,
  OFFLINE_REWARD_MIN_SEC,
  RARITY_META,
  SEASON_0_MAX_LEVEL,
  STARTER_CLASSES,
  applyExpGain,
  calculateOfflineReward,
  computeMarketNetGold,
  dismantleItems,
  getEffectiveEnhanceSuccessRate,
  getKstDateKey,
  maxExpForLevel,
  rollEquipmentDropForZone,
  type FieldMapId,
  type FieldMode,
  LIFE_MATERIAL_MAX_STACK,
  gainLicenseExp,
  getLifeLicenses,
  LIFE_SKILLS,
} from '@moratorium/shared';
import type { MineLootReward, MiningHudSnapshot } from './game/mineController';
import type { FishingHudSnapshot } from './game/fishingController';
import { PlazaScene } from './game/PlazaScene';
import { isPlaza25DRequested, probeWebGLSupport } from './game/plazaFeatureFlag';
import type { LightingMode, PlazaSceneController } from './game/plazaSceneTypes';
import type { TownAction } from './game/plazaTownLayout';
import { PIXI_CURSORS } from './cursors';
import { DungeonScene, type DungeonHudSnapshot } from './game/DungeonScene';
import { HuntSession, settleKillSummary } from './hunt/huntSession';
import { HuntRefusal } from './components/HuntStatus';
import { connectArt } from './game/customArt';
import { warmZone } from './game/preload';
import { BossRaidScene, type BossRaidHudSnapshot } from './game/BossRaidScene';
import {
  applyStageCssVars,
  computeStageViewport,
  VIEWPORT_POLICIES,
  type StageViewportMetrics,
} from './game/viewport';
import { messageOf, RequestError } from './network/api';
import type { FarmOutcome, OnlineStart } from './network/online';
import type { FarmActionBody, FarmActionName } from './game/farmTypes';
import { PlazaNetworkClient, type HuntResume, type MatchInfo, type PartyView, type PlaceTransitionMeta } from './network/plazaClient';
import type { SaveStatus } from './network/saveQueue';
import { upgradeProfile } from './game/profileUpgrade';
import { audioManager } from './game/audioManager';
import { COMBAT_KEYS } from './game/combatKeys';
import { TitleCreateScreen } from './components/TitleCreateScreen';
import { PlazaHUD, type InnStay } from './components/PlazaHUD';
import { InnModal, type InnState } from './components/InnModal';
import { DungeonHUD } from './components/DungeonHUD';
import { DungeonSelectModal, type MatchWait } from './components/DungeonSelectModal';
import { BossRaidHUD, type RaidRankEntry } from './components/BossRaidHUD';
import { WardrobeModal } from './components/WardrobeModal';
import { InventoryModal } from './components/InventoryModal';
import { ShopCraftModal } from './components/ShopCraftModal';
import { QuestModal } from './components/QuestModal';
import { NpcDialog, type NpcTalk } from './components/NpcDialog';

const NPC_ACTION_LABEL: Record<string, string> = {
  quest: '의뢰 보기',
  enhance: '장비 강화',
  shop: '상점 열기',
  wardrobe: '옷장 열기',
  market: '거래하기',
  mail: '우편 확인',
  bossRaid: '보스 레이드',
  inn: '방 빌리기',
};
import { SkillModal } from './components/SkillModal';
import { PlayerProfileModal } from './components/PlayerProfileModal';
import { EventModal } from './components/EventModal';
import { PLAZA_EVENTS, type PlazaEventId } from './components/plazaEvents';
import { canAdvanceClass } from './components/AdvancementCard';
import { SellGearModal } from './components/SellGearModal';
import { useRaidRanking } from './raidRanking';
import {
  BLOCKED_MAX, BOOKMARKS_MAX, FIELD_MAPS, HUNTING_REFUSAL, HUNT_TIME_LIMIT_NOTICE, isAllowedWhileHunting, isPlazaChannel,
  type AutoKillSummary, type GameAction,
} from '@moratorium/shared';
import { PhotoModeOverlay } from './components/PhotoModeOverlay';
import { SettingsModal } from './components/SettingsModal';
import { MyInfoModal } from './components/MyInfoModal';
import { ProfileEditModal } from './components/ProfileEditModal';
import { PostOffice } from './components/PostOffice';
import { buyPaper } from '@moratorium/shared';
import { ServerModal } from './components/ServerModal';
import { OnlineStatus } from './components/OnlineStatus';

const STORAGE_PROFILE_KEY = 'moratorium_beta_profile_v1';
const STORAGE_QUESTS_KEY = 'moratorium_beta_quests_v2';
const STORAGE_WORLD_LIGHT_KEY = 'moratorium_beta_world_light_v1';

/** Shown until the server says how long the room really waits. */
const MATCH_WAIT_MS = 10_000;

const STORAGE_CHANNEL_KEY = 'moratorium_channel';

/** A hunt changes the character all the time. What is not sent yet is stored on this device. */
const SAVE_PACE_MS = 1000;
const SAVE_PACE_HUNTING_MS = 5000;

type ScreenMode = 'title' | 'plaza' | 'dungeon' | 'boss';

const POTION_BACKUP_STORAGE_KEY = 'moratorium_profile_backup_potion_v1';

function loadProfile(): CharacterProfile | null {
  try {
    const raw = localStorage.getItem(STORAGE_PROFILE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as CharacterProfile;
    // One-time raw backups before destructive migrations (never overwrite an existing backup)
    const backup = (key: string) => {
      try {
        if (!localStorage.getItem(key)) localStorage.setItem(key, raw);
      } catch {
        // storage full / unavailable: the upgrade itself is pure and in-memory
      }
    };
    if ((saved.gearSchemaVersion ?? 1) < GEAR_SCHEMA_VERSION) backup(GEAR_BACKUP_STORAGE_KEY);
    if ((saved.potionSchemaVersion ?? 0) < POTION_SCHEMA_VERSION) backup(POTION_BACKUP_STORAGE_KEY);
    return upgradeProfile(saved);
  } catch {
    return null;
  }
}

function loadQuests(): QuestState {
  try {
    const raw = localStorage.getItem(STORAGE_QUESTS_KEY);
    return parseQuestState(raw ? JSON.parse(raw) : null);
  } catch {
    return parseQuestState(null);
  }
}

// Temporary sandbox. Never assign this profile to the saved character state.
function masterPreview(base: CharacterProfile): CharacterProfile {
  const equippedGear = createEmptyGear();
  for (const slot of EQUIP_SLOTS) {
    const { item } = rollEquipmentDropForZone('zone5_iris', false, { slot, forceRarity: 'rare' });
    equippedGear[slot] = { ...item, enhanceLevel: 5 };
  }
  return normalizeSkillLoadout({
    ...base, level: SEASON_0_MAX_LEVEL, exp: 0, maxExp: maxExpForLevel(SEASON_0_MAX_LEVEL),
    advancedClass: ADVANCEMENT_META[base.classId].name,
    skillLoadout: undefined, skillUnlocksSeen: undefined, autoSkillIds: undefined,
    equippedGear, inventory: [], activeBuff: null, gold: 100000,
    potionStock: { hp_greater: 100, mp_greater: 100 },
    potionSettings: { ...normalizePotionSettings(base.potionSettings), autoBuy: true },
    bossEpicPityCount: 0, daylightBlessingSecUsed: DAYLIGHT_BLESSING_DURATION_SEC,
    daylightBlessingDate: getKstDateKey(),
  });
}

interface AppProps {
  /** Set when playing on the private server; without it the game is the solo demo kept in this browser. */
  online?: OnlineStart;
}

const FIELD_ENTRY_NOTICE: Record<FieldMapId, string> = {
  solaris_plaza: '빌린 낮의 광장으로 돌아왔어요.',
  solaris_mine: '잔광 채굴 광산에 입장했어요! 광맥 앞에서 Z 키를 눌러 채굴해 보세요.',
  solaris_lumber: '잔광 벌목장에 입장했어요! 나무 앞에서 Z 키를 눌러 벌목해 보세요.',
  solaris_farm: '잔광 소셜 농장에 입장했어요!',
  solaris_fishing: '잔광 낚시터에 입장했어요! 호수 물가에서 Z 키나 물 클릭으로 낚시해 보세요.',
};

export function App({ online }: AppProps) {
  const session = online?.session;
  const [preview, setPreview] = useState<CharacterProfile | null>(null);
  const [savedProfile] = useState<CharacterProfile | null>(() => (online ? null : loadProfile()));
  const [profile, showProfile] = useState<CharacterProfile | null>(() => online?.profile ?? loadProfile());
  // The character as it is right now. A hunt earns and spends outside of rendering, so every change counts at once
  // and is drawn afterwards.
  const profileRef = useRef(profile);
  const setProfile = useCallback((change: React.SetStateAction<CharacterProfile | null>) => {
    const next = typeof change === 'function' ? change(profileRef.current) : change;
    profileRef.current = next;
    showProfile(next);
  }, []);
  // Skill loadout follows level / class: auto-equips newly unlocked skills (new character, level-up, restore).
  // normalizeSkillLoadout returns the same object when nothing changes, so this never loops.
  useEffect(() => {
    setProfile((prev) => (prev ? normalizeSkillLoadout(prev) : prev));
  }, [profile?.level, profile?.classId]);
  const [screen, setScreen] = useState<ScreenMode>(online ? 'plaza' : 'title');
  const [worldLight, setWorldLight] = useState<number>(() => {
    const raw = online ? null : localStorage.getItem(STORAGE_WORLD_LIGHT_KEY);
    return raw ? Number(raw) || 6240 : 6240;
  });
  const [questProgress, setQuestProgress] = useState<QuestState>(() => (online ? parseQuestState(online.quests) : loadQuests()));

  // Modals & UI state
  const [initialLook, setInitialLook] = useState<{ slot: EquipSlot; appearance: AvatarAppearance }>();
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [inventoryInitialTab, setInventoryInitialTab] = useState<'bag' | 'enhance'>('bag');
  const [shopOpen, setShopOpen] = useState(false);
  const [shopInitialTab, setShopInitialTab] = useState<'shop' | 'craft'>('shop');
  const [marketOpen, setMarketOpen] = useState(false);
  const [questOpen, setQuestOpen] = useState(false);
  const [npcTalk, setNpcTalk] = useState<(NpcTalk & { action: string }) | null>(null);
  const [skillOpen, setSkillOpen] = useState(false);
  const [eventOpen, setEventOpen] = useState<PlazaEventId | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  /** The edit window stands in for the card; closing it goes back to the card. */
  const [profileEditing, setProfileEditing] = useState(false);
  const [mailOpen, setMailOpen] = useState(false);
  const [atPostbox, setAtPostbox] = useState(false);
  const refreshLetters = useCallback(() => {
    session?.letters().then(
      (letters) => letters && setProfile((prev) => (prev ? { ...prev, letters } : prev)),
      () => { /* The inbox already on screen stays; the next notice or reconnect tries again. */ },
    );
  }, [session]);
  const [saveStatus, setSaveStatus] = useState<[SaveStatus, unknown?]>(['saved']);
  useEffect(() => session?.watch((...status) => setSaveStatus(status)), [session]);
  const [serverOpen, setServerOpen] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState<PlazaPlayerSnapshot | null>(null);
  const [currentChannel, setCurrentChannel] = useState(() => {
    const saved = Number(sessionStorage.getItem(STORAGE_CHANNEL_KEY));
    return isPlazaChannel(saved) ? saved : 1;
  });
  const [channelCounts, setChannelCounts] = useState<number[]>([]);
  // Snapshot actual offline elapsed seconds ONCE on session start (never counts active online time!)
  const [offlinePendingSec, setOfflinePendingSec] = useState<number>(() => {
    const lastActiveAt = online ? Date.now() - online.offlineSec * 1000 : loadProfile()?.lastActiveAt;
    if (!lastActiveAt) return 0;
    const elapsed = Math.floor((Date.now() - lastActiveAt) / 1000);
    return elapsed >= OFFLINE_REWARD_MIN_SEC ? elapsed : 0;
  });
  const offlineRewardAvailable = offlinePendingSec >= OFFLINE_REWARD_MIN_SEC;
  const [bossLobbyOpen, setBossLobbyOpen] = useState(false);
  const [dungeonSelectOpen, setDungeonSelectOpen] = useState(false);
  // The hunt belongs to the app, not to a screen: it goes on in the plaza and behind other tabs (docs/27-background-hunt.md).
  const [hunt, setHunt] = useState<HuntSession | null>(null);
  const huntRef = useRef<HuntSession | null>(null);
  const endedHuntRef = useRef<HuntSession | null>(null);
  const [refusal, setRefusal] = useState<{ text: string } | null>(null);
  /** Whether `action` is possible right now, by the table in shared/huntPolicy.ts. Says so when it is not. */
  const mayDo = useCallback((action: GameAction): boolean => {
    if (!huntRef.current || isAllowedWhileHunting(action)) return true;
    setRefusal({ text: HUNTING_REFUSAL });
    return false;
  }, []);
  const [selectedBossId, setSelectedBossId] = useState<BossId>('rubric');
  const [useAiCompanion, setUseAiCompanion] = useState(true);
  const [photoMode, setPhotoMode] = useState(false);
  const [sunsetActive, setSunsetActive] = useState(false);
  const [bgmOn, setBgmOn] = useState(false);
  const [sfxOn, setSfxOn] = useState(() => audioManager.isSfxEnabled());
  const [wsConnected, setWsConnected] = useState(false);
  const [onlineCount, setOnlineCount] = useState(1);
  const [raidRunId, setRaidRunId] = useState(0);
  const [dungeonHud, setDungeonHud] = useState<DungeonHudSnapshot | null>(null);
  const [bossHud, setBossHud] = useState<BossRaidHudSnapshot | null>(null);
  const [chats, setChats] = useState<ChatMessage[]>([
    {
      id: 'sys_welcome',
      senderId: 'system',
      senderName: '안내',
      senderClass: 'knight',
      text: '빌린 낮의 광장에 오신 걸 환영합니다! WASD/클릭으로 이동하고, 오른쪽 차원문에서 던전을 체험해 보세요.',
      timestamp: Date.now(),
      system: true,
    },
    ...(online?.notices ?? []).map((text, i): ChatMessage => ({
      id: `sys_notice_${i}`, senderId: 'system', senderName: '안내', senderClass: 'knight', text, timestamp: Date.now(), system: true,
    })),
  ]);
  const addNotice = useCallback((text: string) => {
    setChats((prev) => [
      ...prev.slice(-39),
      { id: `sys_${crypto.randomUUID()}`, senderId: 'system', senderName: '안내', senderClass: 'knight', text, timestamp: Date.now(), system: true },
    ]);
  }, []);
  const [raidLeaderboard, recordClear] = useRaidRanking(session, selectedBossId, bossLobbyOpen || screen === 'boss', addNotice);

  // Imperative PixiJS v8 refs (zero @pixi/react overhead)
  const outerShellRef = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const stageFrameRef = useRef<HTMLDivElement | null>(null);
  const pixiAppRef = useRef<PIXI.Application | null>(null);
  const plazaSceneRef = useRef<PlazaSceneController | null>(null);
  const dungeonSceneRef = useRef<DungeonScene | null>(null);
  const [tabHideCombatUi, setTabHideCombatUi] = useState(false);
  // Only while auto hunting: manual play, waiting to get up and menus always show the UI.
  const canHideCombatUi = screen === 'dungeon' && Boolean(dungeonHud?.autoHunt) && dungeonHud?.reviveIn === null;
  const combatUiHidden = tabHideCombatUi && canHideCombatUi;

  useEffect(() => {
    if (screen !== 'dungeon') setTabHideCombatUi(false);
  }, [screen]);

  useEffect(() => {
    if (!canHideCombatUi) return;
    const onTab = (e: KeyboardEvent) => {
      if (e.code !== 'Tab' || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      e.preventDefault();
      setTabHideCombatUi((v) => !v);
    };
    window.addEventListener('keydown', onTab);
    return () => window.removeEventListener('keydown', onTab);
  }, [canHideCombatUi]);

  useEffect(() => {
    dungeonSceneRef.current?.setCombatUiHidden(combatUiHidden);
  }, [combatUiHidden]);
  const bossSceneRef = useRef<BossRaidScene | null>(null);
  /** The plaza shows other players only once its own pictures are loaded. */
  const plazaReadyRef = useRef(false);
  const plazaModalOpenRef = useRef(false);
  const netRef = useRef<PlazaNetworkClient | null>(null);
  // The connection is closed during boss raids and reconnects, so contributions wait here until it is open.
  const pendingLightRef = useRef(0);
  const lightTimerRef = useRef(0);
  const contributeLight = (amount: number) => {
    if (!session) return;
    const total = pendingLightRef.current + amount;
    pendingLightRef.current = netRef.current?.sendLight(total) ?? total;
    // A long hunt gives more than the server takes at once.
    window.clearTimeout(lightTimerRef.current);
    if (pendingLightRef.current > 0) lightTimerRef.current = window.setTimeout(() => contributeLight(0), 3000);
  };
  useEffect(() => (session ? connectArt(session) : undefined), [session]);

  // Matching (docs/17-auto-match.md)
  const [match, setMatch] = useState<MatchWait | null>(null);
  const [rooms, setRooms] = useState<DungeonRoom[] | null>(null);
  const [roomNotice, setRoomNotice] = useState<string | null>(null);
  const matchTimerRef = useRef(0);
  /** One hunt at a time, and not while the server is about to replace the character (a letter, a farm action). */
  const mayStartHunt = (): boolean => {
    if (!mayDo('startHunt')) return false;
    if (!session?.isBusy) return true;
    setRefusal({ text: '방금 한 일을 저장하고 있어요. 잠시 뒤에 다시 눌러 주세요.' });
    return false;
  };
  /**
   * `cheat`: a borrowed character for trying things out; nothing of it is kept. `resumed`: a hunt the server still had
   * (another tab, a reload, a closed tab); it goes on out in the plaza (docs/27-background-hunt.md §3-7).
   */
  const startDungeon = (zoneId: DungeonZoneId, party: PartyView = { others: [], seats: {} }, cheat?: CharacterProfile, resumed?: { alone: boolean }) => {
    if (huntRef.current || !profileRef.current) return false;
    window.clearTimeout(matchTimerRef.current);
    setMatch(null);
    let borrowed = cheat;
    const next = new HuntSession({
      zoneId,
      party,
      getProfile: () => borrowed ?? profileRef.current!,
      setProfile: (change) => {
        if (borrowed) borrowed = change(borrowed);
        else setProfile((prev) => prev && change(prev));
      },
      onLight: (amount) => {
        if (borrowed) return;
        setWorldLight((w) => w + amount);
        contributeLight(amount);
      },
      onBossKills: (count) => !borrowed && reportQuest('dungeon_clear', count),
      onTick: () => {
        session?.saveIfDue();
        netRef.current?.reconnectIfDue();
      },
      isConnected: () => !session || Boolean(netRef.current?.isConnected),
      send: (message) => netRef.current?.sendParty(message) ?? false,
      leaveParty: () => netRef.current?.leaveParty(),
      loadArt: session && ((id) => session.partyArt(id)),
      onTimeLimit: () => endForTimeLimit(next.engine.huntId ?? undefined),
    });
    huntRef.current = next;
    if (resumed) netRef.current?.resumeDungeon(zoneId, resumed.alone);
    else netRef.current?.enterDungeon(zoneId);
    setHunt(next);
    setPreview(cheat ?? null);
    setDungeonHud(null);
    setDungeonSelectOpen(false);
    setPhotoMode(false);
    if (resumed) {
      next.engine.leaveAlone();
      addNotice('진행 중이던 자동전투를 이어서 해요. 「전투 중」 버튼을 누르면 전투 화면으로 돌아가요.');
    } else setScreen('dungeon');
    return true;
  };
  /** The server still has a hunt of this player and this page has none: go on with it, in the plaza. */
  const resumeHunt = ({ zoneId, party, alone }: HuntResume): boolean => {
    if (!profileRef.current || huntRef.current) return false;
    return startDungeon(zoneId, party, undefined, { alone });
  };
  /**
   * Kills the server made for this player: paid into the running hunt when they are of it, otherwise on their own in
   * the zone they were made in. The next save tells the server; until then it tells them again, and the character's
   * marks skip what was paid.
   */
  const payKillSummary = (summary: AutoKillSummary) => {
    const running = huntRef.current;
    if (running && running.engine.huntId === summary.huntId) return running.applyKillSummary(summary);
    if (!profileRef.current) return;
    const totals = settleKillSummary({
      summary,
      getProfile: () => profileRef.current!,
      setProfile: (change) => setProfile((prev) => prev && change(prev)),
      onLight: (amount) => {
        setWorldLight((w) => w + amount);
        contributeLight(amount);
      },
      onBossKills: (count) => reportQuest('dungeon_clear', count),
    });
    if (totals) addNotice(`자리를 비운 동안 자동전투로 ${totals.kills}마리를 처치했어요. (골드 +${totals.gold.toLocaleString()} · 경험치 +${totals.exp.toLocaleString()})`);
  };
  /** The run whose time limit was already told here, so the game's own count and the server's are told once. */
  const timeLimitToldRef = useRef<string | null>(null);
  /** The 12 hours are up: the hunt ends as if by hand, everything earned stays. */
  const endForTimeLimit = (huntId?: string) => {
    if (huntRef.current) handleEndHunt();
    if (huntId && timeLimitToldRef.current === huntId) return;
    if (huntId) timeLimitToldRef.current = huntId;
    addNotice(HUNT_TIME_LIMIT_NOTICE);
    setRefusal({ text: HUNT_TIME_LIMIT_NOTICE });
  };
  /** The portal and the dungeon button: back to the fight, or choose where to hunt. */
  const handleEnterDungeon = () => {
    setPhotoMode(false);
    if (huntRef.current) setScreen('dungeon');
    else setDungeonSelectOpen(true);
  };
  /** The character fights on by itself. */
  const handleGoToPlaza = () => {
    huntRef.current?.engine.leaveAlone();
    setScreen('plaza');
  };
  const waitForMatch = ({ zoneId, ms, members, hostId }: MatchInfo) => {
    setMatch({ zoneId, endsAt: ms === undefined ? undefined : Date.now() + ms, members, made: hostId !== undefined, hostId });
    window.clearTimeout(matchTimerRef.current);
    if (ms === undefined) return;
    // No answer from the server: hunt alone instead of waiting forever.
    matchTimerRef.current = window.setTimeout(() => startDungeon(zoneId), ms + 3000);
  };
  const startMatch = (zoneId: DungeonZoneId) => {
    if (!mayStartHunt()) return;
    // The demo has nobody to wait for.
    if (!session) return startDungeon(zoneId);
    warmZone(DUNGEON_ZONES[zoneId]);
    setRoomNotice(null);
    waitForMatch({ zoneId, ms: MATCH_WAIT_MS, members: [] });
    netRef.current?.joinMatch(zoneId);
  };
  const enterRoom = (zoneId: DungeonZoneId, ask: (net: PlazaNetworkClient) => void) => {
    const net = netRef.current;
    if (!net || !mayStartHunt()) return;
    warmZone(DUNGEON_ZONES[zoneId]);
    setRoomNotice(null);
    setMatch({ zoneId, members: [], made: true });
    ask(net);
  };
  const cancelMatch = useCallback(() => {
    window.clearTimeout(matchTimerRef.current);
    netRef.current?.cancelMatch();
    setMatch(null);
  }, []);
  useEffect(() => {
    if (dungeonSelectOpen) return;
    cancelMatch();
    setRoomNotice(null);
  }, [dungeonSelectOpen, cancelMatch]);

  // The inn (docs/19-inn-and-rooms.md)
  const [innOpen, setInnOpen] = useState(false);
  const [inn, setInn] = useState<InnState | null>(null);
  const [innRefusal, setInnRefusal] = useState<InnRefusal | null>(null);
  const [innRoom, setInnRoom] = useState<InnStay | null>(null);
  const innRoomRef = useRef(0);
  const fromInnRef = useRef(false);
  const [plazaFieldMode, setPlazaFieldMode] = useState<FieldMode>(() => (isPlaza25DRequested() ? 'field25d' : 'legacy2d'));
  const plazaFieldModeRef = useRef<FieldMode>(plazaFieldMode);
  plazaFieldModeRef.current = plazaFieldMode;
  const plazaFieldIdRef = useRef<FieldMapId>('solaris_plaza');
  const [activeFieldId, setActiveFieldId] = useState<FieldMapId>('solaris_plaza');
  const [miningHud, setMiningHud] = useState<MiningHudSnapshot | null>(null);
  const [fishingHud, setFishingHud] = useState<FishingHudSnapshot | null>(null);
  // Latest life progress, mutated synchronously so rapid EXP gains never read a stale render.
  const lifeRef = useRef<LifeLicenses>(getLifeLicenses({}));
  const lifeMatsRef = useRef<Record<string, number>>({});
  lifeMatsRef.current = profile?.lifeMaterials ?? {};
  const lifeSyncKey = profile ? `${profile.id}:${JSON.stringify(getLifeLicenses(profile))}` : '';
  const lifeSyncedRef = useRef('');
  if (profile && lifeSyncedRef.current !== lifeSyncKey) {
    lifeSyncedRef.current = lifeSyncKey;
    lifeRef.current = getLifeLicenses(profile);
  }
  const plazaPlaceSeqRef = useRef<number>(0);
  const serverSelfRef = useRef<{ x: number; z: number; facing?: 1 | -1 } | null>(null);
  const [plazaFallback2D, setPlazaFallback2D] = useState(false);

  const handlePlace = (rental: InnRental | null, asked: boolean, meta?: PlaceTransitionMeta) => {
    const before = innRoomRef.current;
    const room = rental?.room ?? 0;
    const prevFieldId = plazaFieldIdRef.current;
    // A legacy 2D plaza reply omits fieldId on the wire: that means the plaza.
    const incomingFieldId: FieldMapId | null = meta && room === 0 ? (meta.fieldId ?? (meta.fieldMode === 'legacy2d' ? 'solaris_plaza' : null)) : null;
    const fieldSwitched = Boolean(meta && incomingFieldId && incomingFieldId !== prevFieldId);
    if (meta) {
      plazaPlaceSeqRef.current = meta.placeSeq;
      if (incomingFieldId) plazaFieldIdRef.current = incomingFieldId;
      if (meta.self) serverSelfRef.current = { x: meta.self.x, z: meta.self.y, facing: meta.self.facing };
      if (room === 0) setPlazaFieldMode(meta.fieldMode);
    }
    setInnRoom(rental && { room, owner: rental.owner, endsAt: Date.now() + rental.msLeft });
    if (fieldSwitched && incomingFieldId && room === before) {
      // Plaza <-> mine: the old scene is unmounted by the activeFieldId change (it flushes uncollected loot).
      plazaReadyRef.current = false;
      setActiveFieldId(incomingFieldId);
      setMiningHud(null);
      setFishingHud(null);
      setChats((prev) => prev.filter((c) => c.system));
      setSelectedPlayer(null);
      setPhotoMode(false);
      addNotice(FIELD_ENTRY_NOTICE[incomingFieldId]);
      return;
    }
    if (room === before) {
      if (meta && plazaSceneRef.current) {
        plazaSceneRef.current.setPlaceSeq(meta.placeSeq);
        if (room === 0 && meta.fieldMode === plazaFieldModeRef.current && meta.self) {
          plazaSceneRef.current.applyServerPosition({
            placeSeq: meta.placeSeq,
            ackSeq: 0,
            x: meta.self.x,
            y: meta.self.y,
            facing: meta.self.facing,
            moving: false,
            reason: 'place',
          });
          if (plazaReadyRef.current) serverSelfRef.current = null;
        }
        netRef.current?.activateScene(meta.placeSeq);
      }
      return;
    }
    innRoomRef.current = room;
    fromInnRef.current = before > 0;
    // Other players belong to the new place; the scene shows them once it is built.
    plazaReadyRef.current = false;
    setInnOpen(false);
    setSelectedPlayer(null);
    setPhotoMode(false);
    if (rental) addNotice(`${room}호실에 들어왔어요. 여기서 하는 말은 방 안에서만 보여요.`);
    else addNotice(asked ? '광장으로 나왔어요.' : '방을 쓸 수 있는 시간이 끝나서 광장으로 나왔어요.');
  };

  /** After a farm write on the private server: the server's character replaces the local one (letters stay local). */
  const applyFarmOutcome = (r: FarmOutcome) => {
    setProfile((prev) => (prev ? { ...prev, ...r.profile, letters: prev.letters } : prev));
    if (r.quests) setQuestProgress(parseQuestState(r.quests));
  };

  const handleEnterLifeField = (fieldId: 'solaris_mine' | 'solaris_lumber' | 'solaris_farm' | 'solaris_fishing') => {
    if (plazaFallback2D || !probeWebGLSupport()) {
      addNotice('이 기기에서는 3D 가속이 꺼져 있거나 연결이 끊겨 생활 필드에 입장할 수 없어요.');
      return;
    }
    if (session && netRef.current) {
      if (!netRef.current.enterField(fieldId, false)) addNotice('서버 연결이 불안정해 지금은 이동할 수 없어요.');
      return;
    }
    plazaFieldIdRef.current = fieldId;
    setActiveFieldId(fieldId);
    setMiningHud(null);
    setFishingHud(null);
    setChats((prev) => prev.filter((c) => c.system));
    addNotice(FIELD_ENTRY_NOTICE[fieldId]);
  };

  const handleLeaveLifeField = () => {
    if (session && netRef.current) {
      if (!netRef.current.enterField('solaris_plaza', !isPlaza25DRequested())) addNotice('서버 연결이 불안정해 지금은 이동할 수 없어요.');
      return;
    }
    plazaFieldIdRef.current = 'solaris_plaza';
    setActiveFieldId('solaris_plaza');
    setMiningHud(null);
    setFishingHud(null);
    setChats((prev) => prev.filter((c) => c.system));
    addNotice(FIELD_ENTRY_NOTICE.solaris_plaza);
  };

  /** Called when a vein breaks. Returns what was really credited so the pickup toast can be honest. */
  const handleMiningLoot = (reward: MineLootReward): { credited: number; capped: boolean } => {
    if (reward.kind === 'enhance_stone') {
      setProfile((prev) => (prev ? { ...prev, enhanceStones: (prev.enhanceStones ?? 0) + reward.amount } : prev));
      return { credited: reward.amount, capped: false };
    }
    const id = reward.materialId;
    if (!id) return { credited: 0, capped: false };
    const have = lifeMatsRef.current[id] ?? 0;
    const credited = Math.max(0, Math.min(reward.amount, LIFE_MATERIAL_MAX_STACK - have));
    const capped = credited < reward.amount;
    if (credited > 0) {
      lifeMatsRef.current = { ...lifeMatsRef.current, [id]: have + credited };
      setProfile((prev) => {
        if (!prev) return prev;
        const cur = prev.lifeMaterials?.[id] ?? 0;
        return { ...prev, lifeMaterials: { ...prev.lifeMaterials, [id]: Math.min(LIFE_MATERIAL_MAX_STACK, cur + credited) } };
      });
    }
    if (capped) addNotice('재료 보관함이 가득 찼어요.');
    return { credited, capped };
  };

  const handleLifeExp = (skill: LifeSkillId, gainExp: number) => {
    const { licenses, result } = gainLicenseExp(lifeRef.current, skill, gainExp);
    lifeRef.current = licenses;
    if (result.leveledUp) {
      audioManager.playHeal();
      addNotice(`${LIFE_SKILLS[skill].license}가 Lv.${result.lifeLevel}로 올랐어요!`);
    }
    setProfile((prev) => (prev ? { ...prev, lifeLicenses: gainLicenseExp(getLifeLicenses(prev), skill, gainExp).licenses } : prev));
  };

  const handleFieldRefused = (reason: 'dungeon' | 'inn' | 'invalid' | 'busy' | 'outdated') => {
    addNotice(
      {
        dungeon: '던전에 있는 동안에는 이동할 수 없어요.',
        inn: '여관 방 안에서는 생활 필드로 이동할 수 없어요. 먼저 광장으로 나와 주세요.',
        invalid: '지금은 그곳으로 이동할 수 없어요.',
        busy: '너무 빨리 눌렀어요. 잠시 후 다시 시도해 주세요.',
        outdated: '게임이 새로 업데이트됐어요. 새로고침한 뒤 다시 들어가 주세요.',
      }[reason],
    );
  };

  const [viewportMetrics, setViewportMetrics] = useState<StageViewportMetrics>(() =>
    computeStageViewport(
      typeof window !== 'undefined' ? window.innerWidth : 1280,
      typeof window !== 'undefined' ? window.innerHeight : 720,
      VIEWPORT_POLICIES.plaza,
    ),
  );

  // Sync root rem font-size (continuous clamp(13px, 16*u, 22px)) so Tailwind rem-based
  // HUD spacing/buttons/text scale smoothly with the stage. Title screen stays at 16px.
  useEffect(() => {
    const root = document.documentElement;
    if (screen === 'title') {
      root.style.fontSize = '16px';
      return;
    }
    root.style.fontSize = `${viewportMetrics.rootFontPx}px`;
    return () => {
      root.style.fontSize = '16px';
    };
  }, [screen, viewportMetrics.rootFontPx]);

  // Fluid responsive stage frame.
  // 3-stage refit (now / next rAF / +300ms) on resize · fullscreenchange · visualViewport resize ·
  // orientationchange — some browsers report the final window size late, so we re-measure until it settles.
  // ResizeObserver + DPR watcher stay on a cheap rAF-throttled path.
  useEffect(() => {
    const policy =
      screen === 'boss'
        ? VIEWPORT_POLICIES.boss
        : screen === 'dungeon'
          ? VIEWPORT_POLICIES.dungeon
          : VIEWPORT_POLICIES.plaza;

    let rafId = 0;
    let refitRafId = 0;
    let refitTimer = 0;

    const refit = () => {
      const el = outerShellRef.current;
      const w = el ? el.clientWidth : window.innerWidth;
      const h = el ? el.clientHeight : window.innerHeight;
      const next = computeStageViewport(w, h, policy);
      // Imperative CSS var injection (no React render lag) — feeds `--u` in index.css
      applyStageCssVars(next, document.documentElement, stageFrameRef.current);
      setViewportMetrics((prev) =>
        prev.stageWidth === next.stageWidth &&
        prev.stageHeight === next.stageHeight &&
        prev.windowWidth === next.windowWidth &&
        prev.windowHeight === next.windowHeight &&
        prev.rootFontPx === next.rootFontPx &&
        prev.logicalWidth === next.logicalWidth
          ? prev
          : next,
      );
      plazaSceneRef.current?.resize(next.stageWidth, next.stageHeight);
      const app = pixiAppRef.current;
      if (app && app.renderer) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        app.renderer.resolution = dpr;
        app.renderer.resize(next.stageWidth, next.stageHeight);
        app.stage.hitArea = app.screen;
      }
    };

    // rAF-throttled single refit (ResizeObserver / DPR change)
    const schedule = () => {
      if (!rafId)
        rafId = window.requestAnimationFrame(() => {
          rafId = 0;
          refit();
        });
    };

    // 3-stage refit: immediately → next frame → 300ms later (late-settling window sizes)
    const refitTriple = () => {
      refit();
      if (refitRafId) window.cancelAnimationFrame(refitRafId);
      refitRafId = window.requestAnimationFrame(() => {
        refitRafId = 0;
        refit();
      });
      if (refitTimer) window.clearTimeout(refitTimer);
      refitTimer = window.setTimeout(() => {
        refitTimer = 0;
        refit();
      }, 300);
    };

    refitTriple();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
    if (ro && outerShellRef.current) ro.observe(outerShellRef.current);
    window.addEventListener('resize', refitTriple);
    window.addEventListener('orientationchange', refitTriple);
    document.addEventListener('fullscreenchange', refitTriple);
    document.addEventListener('webkitfullscreenchange', refitTriple);
    window.visualViewport?.addEventListener('resize', refitTriple);

    // Watch DPR changes when dragging the window across monitors
    let dprMql: MediaQueryList | null = null;
    const bindDpr = () => {
      dprMql?.removeEventListener('change', onDprChange);
      dprMql = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
      dprMql.addEventListener('change', onDprChange);
    };
    const onDprChange = () => {
      schedule();
      bindDpr();
    };
    if (typeof window.matchMedia === 'function') bindDpr();

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (refitRafId) window.cancelAnimationFrame(refitRafId);
      if (refitTimer) window.clearTimeout(refitTimer);
      ro?.disconnect();
      window.removeEventListener('resize', refitTriple);
      window.removeEventListener('orientationchange', refitTriple);
      document.removeEventListener('fullscreenchange', refitTriple);
      document.removeEventListener('webkitfullscreenchange', refitTriple);
      window.visualViewport?.removeEventListener('resize', refitTriple);
      dprMql?.removeEventListener('change', onDprChange);
    };
  }, [screen]);

  // Keep progress: on the private server through the save queue, in the solo demo in this browser only
  useEffect(() => {
    if (session) {
      if (profile) session.save(profile, questProgress);
      return;
    }
    if (profile) localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify({ ...profile, lastActiveAt: Date.now() }));
    localStorage.setItem(STORAGE_QUESTS_KEY, JSON.stringify(questProgress));
  }, [session, profile, questProgress]);

  useEffect(() => {
    if (!session) localStorage.setItem(STORAGE_WORLD_LIGHT_KEY, String(worldLight));
  }, [session, worldLight]);

  const questRef = useRef(questProgress);
  questRef.current = questProgress;

  const reportQuest = useCallback((metric: QuestMetric, amount = 1) => {
    setQuestProgress((prev) => applyQuestEvent(prev, metric, amount));
  }, []);

  // Daily/weekly rollover (KST) while the page stays open
  useEffect(() => {
    const tick = () => setQuestProgress((prev) => rolloverQuestState(prev));
    const id = window.setInterval(tick, 30_000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);

  const claimableQuests = useMemo(() => countClaimableQuests(questProgress), [questProgress]);

  // ---- Skill window (docs/13 P3) ----
  const newSkills = useMemo(
    () => (profile ? newUnequippedSkills(profile) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      profile?.classId,
      profile?.level,
      profile?.skillWindowSeenLevel,
      profile?.skillLoadout?.join('|'),
      profile?.skillUnlocksSeen?.join('|'),
      profile?.autoSkillIds?.join('|'),
    ],
  );
  // NEW badges captured when the window opens (opening marks them seen, but they stay visible while it is open).
  const [skillModalNewIds, setSkillModalNewIds] = useState<ReadonlySet<string>>(() => new Set());
  const handleOpenSkills = useCallback(() => {
    setSkillModalNewIds(new Set(newSkills.map((s) => s.id)));
    setProfile((prev) =>
      prev && prev.skillWindowSeenLevel !== prev.level ? { ...prev, skillWindowSeenLevel: prev.level } : prev,
    );
    setSkillOpen(true);
  }, [newSkills]);
  const handleEquipSkill = useCallback((slot: number, skillId: string | null) => {
    if (!mayDo('changeSkills')) return;
    setProfile((prev) => {
      if (!prev) return prev;
      // Normalize first so the unlock record (skillUnlocksSeen) travels with the edited loadout:
      // a just-auto-equipped skill that the player removes must not be re-added by a later normalize.
      const base = normalizeSkillLoadout(prev);
      const r = equipSkill(base, slot, skillId);
      return r.ok ? normalizeSkillLoadout({ ...base, skillLoadout: r.skillLoadout }) : base;
    });
  }, []);

  const handleEquipAutoSkill = useCallback((index: number, skillId: string | null) => {
    if (!mayDo('changeSkills')) return;
    setProfile((prev) => {
      if (!prev) return prev;
      const base = normalizeSkillLoadout(prev);
      const r = equipAutoSkill(base, index, skillId);
      return r.ok ? normalizeSkillLoadout({ ...base, autoSkillIds: r.autoSkillIds }) : base;
    });
  }, []);

  // Level-up notice for newly unlocked skills: auto-equipped → which key; no free slot → where to equip.
  // Keyed by character id + class: loading / restoring another character resets the baseline (no false "level-up").
  const prevSkillLevelRef = useRef<{ id: string; classId: string; level: number } | null>(null);
  useEffect(() => {
    if (!profile) return;
    const prev = prevSkillLevelRef.current;
    prevSkillLevelRef.current = { id: profile.id, classId: profile.classId, level: profile.level };
    if (!prev || prev.id !== profile.id || prev.classId !== profile.classId || profile.level <= prev.level) return;
    const unlockedNow = getClassSkills(profile.classId).filter(
      (s) => s.unlockLevel > prev.level && s.unlockLevel <= profile.level,
    );
    if (unlockedNow.length === 0) return;
    // normalize effect may not have committed yet: use the loadout it will produce
    const loadout = computeSkillLoadout(profile).skillLoadout;
    const lines = unlockedNow.map((s) => {
      const slot = loadout.indexOf(s.id);
      return slot >= 0
        ? `새 스킬 「${s.name}」 해금! 수동 ${COMBAT_KEYS.SKILL_LABELS[slot]} 키에 장착되었습니다.`
        : `새 스킬 「${s.name}」 해금! 슬롯이 가득 차 있어요 — 메뉴 › 스킬에서 교체할 수 있습니다.`;
    });
    setChats((c) => [
      ...c.slice(-(40 - lines.length)),
      ...lines.map((text, i) => ({
        id: `skill_${Date.now()}_${i}`,
        senderId: 'system',
        senderName: '안내',
        senderClass: 'knight' as const,
        text,
        timestamp: Date.now(),
        system: true,
      })),
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id, profile?.level, profile?.classId]);

  // One connection for the plaza and dungeons, so a matched party stays together.
  const wantsConnection = Boolean(session && profile) && (screen === 'plaza' || screen === 'dungeon');
  useEffect(() => {
    if (!wantsConnection || !session || !profile) return;
    const net = new PlazaNetworkClient(session.plazaUrl, profile.id, {
      onStatusChange: (connected, count) => {
        setWsConnected(connected);
        setOnlineCount(count);
      },
      onRemotePlayersChange: (players) => {
        if (plazaReadyRef.current) plazaSceneRef.current?.syncRemotePlayers(players);
        // Keep an open profile in sync (power / level / look can change while it is open)
        setSelectedPlayer((prev) => (prev && !prev.isNpc ? (players.find((p) => p.id === prev.id) ?? prev) : prev));
      },
      onChatMessage: (msg) => {
        setChats((prev) => (prev.some((c) => c.id === msg.id) ? prev : [...prev.slice(-39), msg]));
        plazaSceneRef.current?.showChatBubble(msg.senderId, msg.text);
      },
      onEmote: (id, emote) => plazaSceneRef.current?.playRemoteEmote(id, emote),
      onChatRefused: () => addNotice('채팅이 너무 빨라서 방금 메시지는 보내지 못했어요.'),
      onWorldLightChange: (amount) => setWorldLight(amount),
      onMatchWait: waitForMatch,
      onRoomRefused: (reason) => {
        window.clearTimeout(matchTimerRef.current);
        setMatch(null);
        setRoomNotice({ full: '방금 자리가 다 찼어요.', gone: '방이 없어졌어요.', busy: '너무 빨리 눌렀어요. 잠시 후 다시 눌러 주세요.', hunting: '이미 전투 중이에요.' }[reason]);
      },
      onRooms: setRooms,
      onChannel: (channel, asked, meta) => {
        setCurrentChannel(channel);
        sessionStorage.setItem(STORAGE_CHANNEL_KEY, String(channel));
        // On welcome (asked = false) onPlace already ran and the scene activates itself after init.
        if (asked && !innRoomRef.current && meta) {
          plazaPlaceSeqRef.current = meta.placeSeq;
          plazaSceneRef.current?.setPlaceSeq(meta.placeSeq);
          if (meta.self) {
            serverSelfRef.current = { x: meta.self.x, z: meta.self.y, facing: meta.self.facing };
            plazaSceneRef.current?.applyServerPosition({
              placeSeq: meta.placeSeq,
              ackSeq: 0,
              x: meta.self.x,
              y: meta.self.y,
              facing: meta.self.facing,
              moving: false,
              reason: 'place',
            });
          }
          netRef.current?.activateScene(meta.placeSeq);
        }
        // What was said in the channel left behind doesn't belong to this one. A room's chat stays.
        if (asked && !innRoomRef.current) setChats((prev) => prev.filter((c) => c.system));
        if (asked) addNotice(`CH.${channel}(으)로 옮겼어요. 같은 채널 사람만 광장에서 보여요.`);
      },
      onChannels: setChannelCounts,
      onInn: (list, waitMs) => {
        const now = Date.now();
        setInn({ rooms: list.map((r) => ({ ...r, endsAt: now + r.msLeft })), rentAt: now + waitMs });
      },
      onInnRefused: setInnRefusal,
      onFieldRefused: (reason) => handleFieldRefused(reason),
      onPlace: handlePlace,
      onPosCorrect: (correction) => plazaSceneRef.current?.applyServerPosition(correction),
      onPartyStart: startDungeon,
      onPartySync: (party) => huntRef.current?.syncParty(party),
      onPartyLeft: (id) => huntRef.current?.memberLeft(id),
      onPartyChat: (id, text) => huntRef.current?.memberChat(id, text),
      onPartyWorld: (state) => huntRef.current?.receiveWorld(state),
      // The last ones may come right after the hunt ended here.
      onPartyKills: (kills) => (huntRef.current?.engine.hadParty ? huntRef.current : endedHuntRef.current)?.receiveKills(kills),
      onPartyArt: (id) => huntRef.current?.loadArt(id),
      onHuntResume: resumeHunt,
      onHuntClock: (clock) => huntRef.current?.setClock(clock),
      onKillSummary: payKillSummary,
      onHuntTimeLimit: endForTimeLimit,
      onMail: () => {
        refreshLetters();
        contributeLight(0);
      },
      onEnded: (code) => session.stop(code),
      onRefused: () => void session.checkStillPlaying(),
    }, currentChannel, { enabled: isPlaza25DRequested() && !plazaFallback2D, fieldId: 'solaris_plaza' });
    netRef.current = net;
    net.connect();
    return () => {
      net.disconnect();
      netRef.current = null;
      // A new connection starts in the plaza.
      innRoomRef.current = 0;
      setInnRoom(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantsConnection, session, profile?.id]);

  // Lists are only sent while they are on screen.
  useEffect(() => {
    const net = netRef.current;
    const list = innOpen ? 'inn' : dungeonSelectOpen ? 'rooms' : serverOpen ? 'channels' : null;
    if (!net || !list) return;
    net.watch(list);
    return () => {
      net.watch(null);
      setInn(null);
      setInnRefusal(null);
      setRooms(null);
    };
  }, [innOpen, dungeonSelectOpen, serverOpen, wantsConnection]);

  // A hunt that starts tells the server itself (startDungeon); from then on only what is shown changes.
  useEffect(() => {
    if (hunt) netRef.current?.setHuntView(screen === 'dungeon' ? 'combat' : 'field');
    plazaSceneRef.current?.setSelfFighting(hunt !== null);
  }, [screen, hunt]);
  useEffect(() => {
    session?.setPace(hunt ? SAVE_PACE_HUNTING_MS : SAVE_PACE_MS);
  }, [session, hunt]);
  // Another tab or device plays on from the saved state: nothing may be earned here any more.
  useEffect(() => {
    if (saveStatus[0] !== 'stopped') return;
    window.clearTimeout(matchTimerRef.current);
    huntRef.current?.stop();
  }, [saveStatus]);
  useEffect(
    () => () => {
      window.clearTimeout(matchTimerRef.current);
      huntRef.current?.stop();
    },
    [],
  );

  // Mount & manage PixiJS v8 / Three.js 2.5D scenes cleanly
  useEffect(() => {
    if (screen === 'title' || !profile || !canvasHostRef.current) return;

    let destroyed = false;
    const host = canvasHostRef.current;
    const want25DOutdoor =
      screen === 'plaza' &&
      innRoom === null &&
      !plazaFallback2D &&
      (activeFieldId !== 'solaris_plaza' || (session ? plazaFieldMode === 'field25d' : isPlaza25DRequested()));

    const buildPlazaOptions = () => ({
      profile,
      fighting: huntRef.current !== null,
      mayGather: () => mayDo('gather'),
      inRoom: innRoom !== null,
      fromInn: fromInnRef.current,
      placeSeq: plazaPlaceSeqRef.current,
      initialSelf: serverSelfRef.current ?? undefined,
      onLeaveRoom: () => netRef.current?.leaveInn(),
      onEnterDungeon: handleEnterDungeon,
      onMiningHudChange: (snap: MiningHudSnapshot | null) => setMiningHud(snap),
      onFishingHudChange: (snap: FishingHudSnapshot | null) => setFishingHud(snap),
      onMiningLoot: handleMiningLoot,
      onLifeExp: handleLifeExp,
      onFieldNotice: addNotice,
      farm: {
        mayAct: () => mayDo('farm'),
        remote: session
          ? {
              fetchState: () => session.farmState(),
              act: async (action: FarmActionName, body: FarmActionBody) => {
                const r = await session.farmAction(action, body);
                applyFarmOutcome(r);
                return { plot: r.plot, helperExp: r.helperExp, myPlotCount: r.myPlotCount, nextPlotPrice: r.nextPlotPrice };
              },
            }
          : undefined,
        getProfile: () => profile,
        patchProfile: (fn: (p: CharacterProfile) => CharacterProfile) => setProfile((prev) => (prev ? fn(prev) : prev)),
      },
      onFieldWarp: session ? (warp: string) => { netRef.current?.warpFloor(warp); } : undefined,
      onEmoteClear: () => netRef.current?.sendEmote(null),
      onNpcTalk: (npc: { id: string; name: string; lines: string[]; appearance: AvatarAppearance; action: Exclude<TownAction, 'dungeon'> }) => {
        setPhotoMode(false);
        setNpcTalk({ ...npc, actionLabel: NPC_ACTION_LABEL[npc.action] ?? '열기' });
      },
      onTownAction: (action: 'quest' | 'enhance' | 'shop' | 'wardrobe' | 'market' | 'postbox' | 'mail' | 'bossRaid' | 'inn' | 'leave_mine') => {
        setPhotoMode(false);
        switch (action) {
          case 'quest':
            setQuestOpen(true);
            break;
          case 'enhance':
            setInventoryInitialTab('enhance');
            setInventoryOpen(true);
            break;
          case 'shop':
            setShopInitialTab('shop');
            setShopOpen(true);
            break;
          case 'wardrobe':
            setWardrobeOpen(true);
            break;
          case 'market':
            setMarketOpen(true);
            break;
          case 'postbox':
            setAtPostbox(true);
            setMailOpen(true);
            break;
          case 'mail':
            setAtPostbox(false);
            setMailOpen(true);
            break;
          case 'bossRaid':
            setBossLobbyOpen(true);
            break;
          case 'inn':
            setInnOpen(true);
            break;
          case 'leave_mine':
            handleLeaveLifeField();
            break;
        }
      },
      onSelectPlayer: (target: PlazaPlayerSnapshot) => setSelectedPlayer(target),
      onMoveSync: (x: number, y: number, facing: 1 | -1, moving: boolean, seq?: number) =>
        netRef.current?.sendMove(x, y, facing, moving, seq) ?? null,
      onSunsetStateChange: (active: boolean) => setSunsetActive(active),
      onContextLost: () => {
        if (!destroyed) {
          addNotice('3D 그래픽 연결이 끊겨 기존 광장으로 전환했어요.');
          setPlazaFallback2D(true);
          setPlazaFieldMode('legacy2d');
          plazaFieldIdRef.current = 'solaris_plaza';
          setActiveFieldId('solaris_plaza');
          setMiningHud(null);
      setFishingHud(null);
          netRef.current?.forceLegacy2D();
        }
      },
    });

    if (want25DOutdoor) {
      if (!probeWebGLSupport()) {
        console.warn('[plaza] hardware WebGL unavailable, falling back to legacy 2D');
        addNotice('이 기기에서는 3D 가속이 꺼져 있어 기존 광장으로 열었어요.');
        setPlazaFallback2D(true);
        setPlazaFieldMode('legacy2d');
        plazaFieldIdRef.current = 'solaris_plaza';
        setActiveFieldId('solaris_plaza');
        setMiningHud(null);
      setFishingHud(null);
        netRef.current?.forceLegacy2D();
        return;
      }
      let scene: PlazaSceneController | null = null;
      (async () => {
        try {
          const { Field25DScene } = await import('./game/Field25DScene');
          if (destroyed) return;
          scene = new Field25DScene(host, buildPlazaOptions(), plazaFieldIdRef.current);
          plazaSceneRef.current = scene;
          await scene.init();
          if (destroyed) {
            scene.destroy();
            if (plazaSceneRef.current === scene) plazaSceneRef.current = null;
            return;
          }
          fromInnRef.current = false;
          scene.setPlaceSeq(plazaPlaceSeqRef.current);
          if (serverSelfRef.current) {
            scene.applyServerPosition({
              placeSeq: plazaPlaceSeqRef.current,
              ackSeq: 0,
              x: serverSelfRef.current.x,
              y: serverSelfRef.current.z,
              facing: serverSelfRef.current.facing ?? 1,
              moving: false,
              reason: 'welcome',
            });
            serverSelfRef.current = null;
          }
          plazaReadyRef.current = true;
          scene.setInputPaused(plazaModalOpenRef.current);
          scene.syncRemotePlayers(netRef.current?.players ?? []);
          netRef.current?.activateScene(plazaPlaceSeqRef.current);
          if (import.meta.env.DEV) {
            (window as unknown as { __moraScenes?: unknown }).__moraScenes = {
              plaza: scene,
              dungeon: dungeonSceneRef.current,
              boss: bossSceneRef.current,
              hunt: huntRef.current,
            };
          }
        } catch (err) {
          console.warn('[plaza] 2.5D scene failed to initialize, falling back to legacy 2D', err);
          scene?.destroy();
          if (plazaSceneRef.current === scene) plazaSceneRef.current = null;
          if (!destroyed) {
            addNotice('2.5D 화면 초기화에 실패해 기존 광장으로 전환했어요.');
            setPlazaFallback2D(true);
            setPlazaFieldMode('legacy2d');
            plazaFieldIdRef.current = 'solaris_plaza';
            setActiveFieldId('solaris_plaza');
            setMiningHud(null);
      setFishingHud(null);
            netRef.current?.forceLegacy2D();
          }
        }
      })();

      return () => {
        destroyed = true;
        if (import.meta.env.DEV) delete (window as unknown as { __moraScenes?: unknown }).__moraScenes;
        plazaReadyRef.current = false;
        plazaSceneRef.current?.destroy();
        plazaSceneRef.current = null;
      };
    }

    const app = new PIXI.Application();

    (async () => {
      await app.init({
        width: host.clientWidth || viewportMetrics.stageWidth,
        height: host.clientHeight || viewportMetrics.stageHeight,
        backgroundColor: 0x151413,
        antialias: true,
        resolution: Math.min(window.devicePixelRatio || 1, 2),
        autoDensity: true,
        roundPixels: true,
        preserveDrawingBuffer: true,
      });

      if (destroyed) {
        app.destroy(true);
        return;
      }
      // Pixi writes the canvas cursor itself; give it the theme's pens.
      Object.assign(app.renderer.events.cursorStyles, PIXI_CURSORS);

      host.innerHTML = '';
      host.appendChild(app.canvas);
      pixiAppRef.current = app;

      // Sync renderer immediately in case window resized or screen aspect changed during async app.init()
      const latestW = host.clientWidth || viewportMetrics.stageWidth;
      const latestH = host.clientHeight || viewportMetrics.stageHeight;
      app.renderer.resolution = Math.min(window.devicePixelRatio || 1, 2);
      app.renderer.resize(latestW, latestH);
      app.stage.hitArea = app.screen;

      if (screen === 'plaza') {
        const scene = new PlazaScene(app, buildPlazaOptions());
        fromInnRef.current = false;
        plazaSceneRef.current = scene;
        await scene.init();

        if (destroyed) return;
        scene.setPlaceSeq(plazaPlaceSeqRef.current);
        plazaReadyRef.current = true;
        // A window may be open while the place changes around it.
        scene.setInputPaused(plazaModalOpenRef.current);
        scene.syncRemotePlayers(netRef.current?.players ?? []);
        netRef.current?.activateScene(plazaPlaceSeqRef.current);
      } else if (screen === 'dungeon' && hunt) {
        const scene = new DungeonScene(app, hunt.engine, preview ?? profile, setDungeonHud);
        dungeonSceneRef.current = scene;
        scene.init();
      } else if (screen === 'boss') {
        const scene = new BossRaidScene(
          app,
          profile,
          selectedBossId,
          useAiCompanion,
          (snap) => setBossHud(snap),
          (id) => setProfile((prev) => (prev ? adjustPotionStock(prev, id, -1) : prev)),
        );
        bossSceneRef.current = scene;
        scene.init();
      }
      // Dev-only inspection handle for in-browser QA (stripped from production builds).
      if (import.meta.env.DEV) {
        (window as unknown as { __moraScenes?: unknown }).__moraScenes = {
          plaza: plazaSceneRef.current,
          dungeon: dungeonSceneRef.current,
          boss: bossSceneRef.current,
          hunt: huntRef.current,
        };
      }
    })();

    return () => {
      destroyed = true;
      if (import.meta.env.DEV) delete (window as unknown as { __moraScenes?: unknown }).__moraScenes;
      plazaReadyRef.current = false;
      plazaSceneRef.current?.destroy();
      plazaSceneRef.current = null;
      dungeonSceneRef.current?.destroy();
      dungeonSceneRef.current = null;
      bossSceneRef.current?.destroy();
      bossSceneRef.current = null;
      if (pixiAppRef.current) {
        pixiAppRef.current.destroy(true);
        pixiAppRef.current = null;
      }
    };
    // Moving between the plaza, a room, or 2D/2.5D mode rebuilds the scene; a running dungeon is left alone.
  }, [
    screen,
    raidRunId,
    screen === 'dungeon' ? hunt : null,
    screen === 'plaza' ? (innRoom?.room ?? 0) : 0,
    screen === 'plaza' && innRoom === null ? plazaFieldMode : 'legacy2d',
    screen === 'dungeon' ? false : plazaFallback2D,
    screen === 'dungeon' ? null : activeFieldId,
  ]);

  // Single source of truth: any plaza window open → pause plaza input and make the HUD inert
  const plazaModalOpen =
    wardrobeOpen ||
    profileOpen ||
    mailOpen ||
    serverOpen ||
    settingsOpen ||
    inventoryOpen ||
    shopOpen ||
    marketOpen ||
    questOpen ||
    npcTalk !== null ||
    skillOpen ||
    bossLobbyOpen ||
    dungeonSelectOpen ||
    innOpen ||
    eventOpen !== null ||
    Boolean(selectedPlayer);
  plazaModalOpenRef.current = plazaModalOpen;

  // Pause Plaza input while any modal is open, and allow Escape to close modals
  useEffect(() => {
    const anyModal = plazaModalOpen;
    plazaSceneRef.current?.setInputPaused(anyModal);
    if (!anyModal) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNpcTalk(null);
        setInitialLook(undefined);
        setWardrobeOpen(false);
        setInventoryOpen(false);
        setShopOpen(false);
        setMarketOpen(false);
        setQuestOpen(false);
        setBossLobbyOpen(false);
        setDungeonSelectOpen(false);
        setInnOpen(false);
        setEventOpen(null);
        setSelectedPlayer(null);
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [plazaModalOpen]);

  // Live-update Plaza avatar when appearance/level changes without remounting PixiJS!
  useEffect(() => {
    if (screen === 'plaza' && profile && plazaSceneRef.current) {
      plazaSceneRef.current.updateSelfProfile(profile);
    }
  }, [profile, screen]);

  const handleSendChat = (text: string) => {
    if (!profile) return;
    if (session) {
      if (!netRef.current?.sendChat(text)) return addNotice('광장과 연결이 끊겨서 보내지 못했어요. 다시 연결하는 중이에요.');
    } else {
      const msg: ChatMessage = {
        id: `loc_${Date.now()}`,
        senderId: profile.id,
        senderName: profile.nickname,
        senderClass: profile.classId,
        text,
        timestamp: Date.now(),
      };
      setChats((prev) => [...prev.slice(-39), msg]);
      plazaSceneRef.current?.showChatBubble(profile.id, text);
    }
    reportQuest('chat');
  };

  const handleEmote = (emote: EmoteId) => {
    const shown = plazaSceneRef.current?.playSelfEmote(emote) ?? null;
    netRef.current?.sendEmote(shown);
  };

  const handleSaveWardrobe = (
    nextAppearance: AvatarAppearance,
    didDye: boolean,
  ) => {
    if (!mayDo('changeLook')) return;
    setProfile((prev) =>
      prev
        ? {
            ...prev,
            appearance: nextAppearance,
          }
        : prev,
    );
    if (didDye) reportQuest('dye');
    audioManager.playCoin();
  };

  /** Returns a message when the change was refused. */
  const handleSaveProfile = async (nextNickname: string, nextBio: string): Promise<string | null> => {
    if (!mayDo('editProfile')) return HUNTING_REFUSAL;
    let nickname = nextNickname;
    if (session && nickname !== profile?.nickname) {
      try {
        nickname = await session.rename(nickname);
      } catch (err) {
        return messageOf(err);
      }
    }
    setProfile((prev) => (prev ? { ...prev, nickname, bio: nextBio } : prev));
    audioManager.playCoin();
    return null;
  };

  const handleBuyItem = (item: ShopItemDef) => {
    if (!mayDo('shop')) return;
    setProfile((prev) => {
      if (!prev) return prev;
      if (prev.gold < item.goldCost || prev.starShards < item.shardCost) return prev;
      const next: CharacterProfile = {
        ...prev,
        gold: prev.gold - item.goldCost,
        starShards: prev.starShards - item.shardCost,
        appearance: { ...prev.appearance },
        unlockedOutfits: [...prev.unlockedOutfits],
        unlockedWeapons: [...prev.unlockedWeapons],
        unlockedAccessories: [...prev.unlockedAccessories],
      };

      if (item.category === 'outfit') {
        const oid = item.targetId as OutfitId;
        if (!next.unlockedOutfits.includes(oid)) next.unlockedOutfits.push(oid);
        next.appearance = applyCosmetic(next.appearance, 'top', oid);
      } else if (item.category === 'weapon') {
        const wid = item.targetId as WeaponId;
        if (!next.unlockedWeapons.includes(wid)) next.unlockedWeapons.push(wid);
        next.appearance = applyCosmetic(next.appearance, 'weapon', wid);
      } else if (item.category === 'accessory') {
        const aid = item.targetId as AccessoryId;
        if (!next.unlockedAccessories.includes(aid)) next.unlockedAccessories.push(aid);
        const accSlot = LEGACY_ACCESSORY_SLOT[aid];
        if (accSlot) next.appearance = applyCosmetic(next.appearance, accSlot, aid);
      }
      audioManager.playCoin();
      return next;
    });
  };

  const handleBuyPotion = (id: PotionId, qty: number) => {
    if (!mayDo('shop')) return;
    const def = POTION_DEFS[id];
    setProfile((prev) => {
      if (!prev || qty <= 0 || def.source !== 'shop' || prev.level < def.minLevel) return prev;
      const room = POTION_MAX_STACK - (prev.potionStock?.[id] ?? 0);
      if (room < qty) return prev;
      const cost = def.price * qty;
      if (prev.gold < cost) return prev;
      audioManager.playCoin();
      return { ...adjustPotionStock(prev, id, qty), gold: prev.gold - cost };
    });
  };

  const handleCraftPotion = (id: CraftedPotionId, qty: number): { ok: boolean; msg: string } => {
    if (!mayDo('craft')) return { ok: false, msg: HUNTING_REFUSAL };
    if (!profile || craftPotion(profile, id, qty) === profile) return { ok: false, msg: '제작할 수 없습니다.' };
    setProfile((prev) => (prev ? craftPotion(prev, id, qty) : prev));
    audioManager.playHeal();
    return { ok: true, msg: `「${POTION_DEFS[id].name}」 ×${qty} 제작 완료!` };
  };

  const handleChangePotionSettings = (patch: Partial<PotionSettings>) => {
    if (!mayDo('changeHuntSettings')) return;
    setProfile((prev) =>
      prev ? { ...prev, potionSettings: normalizePotionSettings({ ...prev.potionSettings, ...patch }) } : prev,
    );
  };

  /** Returns true only when the reward was actually paid (the ledger plays its signature/seal on true). */
  const handleClaimQuest = (questId: string): boolean => {
    if (!mayDo('claimReward')) return false;
    const def = getQuestDef(questId);
    if (!def) return false;
    // Roll over first (expired quests cannot pay) and use the ref so double invocations cannot both pass
    const claimed = claimQuestEntry(rolloverQuestState(questRef.current), questId);
    if (!claimed) return false;
    questRef.current = claimed;
    setQuestProgress(claimed);
    const { rewards } = def;
    setProfile((prev) => {
      if (!prev) return prev;
      let next: CharacterProfile = {
        ...prev,
        gold: prev.gold + rewards.gold,
        residualLight: prev.residualLight + rewards.light,
        starShards: prev.starShards + rewards.shards,
        enhanceStones: (prev.enhanceStones ?? 0) + rewards.stones,
      };
      for (const p of rewards.potions ?? []) next = adjustPotionStock(next, p.id, p.qty);
      return next;
    });
    setWorldLight((w) => w + rewards.light);
    contributeLight(rewards.light);
    audioManager.playCoin();
    return true;
  };

  const handleEquipItem = (item: EquipmentItem) => {
    if (!mayDo('equip')) return;
    setProfile((prev) => {
      if (!prev) return prev;
      if (prev.level < (item.levelReq ?? 1)) {
        audioManager.playHit();
        return prev;
      }
      const curGear = { ...createEmptyGear(), ...prev.equippedGear };
      const oldEquipped = curGear[item.slot];
      const nextInv = (prev.inventory ?? []).filter((i) => i.id !== item.id);
      if (oldEquipped) nextInv.push(oldEquipped);
      audioManager.playCoin();
      return {
        ...prev,
        equippedGear: { ...curGear, [item.slot]: item },
        inventory: nextInv,
      };
    });
  };

  /** Equip the highest combat-power loadout from equipped + bag (pure search in shared/combatPower.ts). null: refused, and already said so. */
  const handleAutoEquip = (): { changed: number; before: number; after: number } | null => {
    if (!mayDo('equip')) return null;
    if (!profile) return { changed: 0, before: 0, after: 0 };
    const r = findBestGearLoadout(profile);
    if (r.changedSlots.length > 0) {
      setProfile((prev) => {
        if (!prev) return prev;
        // Recompute from the latest state so a queued update is never overwritten with stale gear.
        const latest = findBestGearLoadout(prev);
        if (latest.changedSlots.length === 0) return prev;
        return { ...prev, equippedGear: latest.gear, inventory: latest.inventory };
      });
      audioManager.playCoin();
    }
    return { changed: r.changedSlots.length, before: r.powerBefore, after: r.powerAfter };
  };

  const handleUnequipSlot = (slot: EquipSlot) => {
    if (!mayDo('equip')) return;
    setProfile((prev) => {
      if (!prev) return prev;
      const curGear = { ...createEmptyGear(), ...prev.equippedGear };
      const item = curGear[slot];
      if (!item) return prev;
      const nextInv = [...(prev.inventory ?? [])];
      if (nextInv.length >= BAG_MAX_SLOTS) return prev;
      nextInv.push(item);
      return {
        ...prev,
        equippedGear: { ...curGear, [slot]: null },
        inventory: nextInv,
      };
    });
  };

  const handleEnhanceItem = (itemId: string, isEquipped: boolean): { ok: boolean; success?: boolean; msg: string } => {
    if (!mayDo('enhance')) return { ok: false, msg: HUNTING_REFUSAL };
    if (!profile) return { ok: false, msg: '프로필을 찾을 수 없습니다.' };
    const curGear = { ...createEmptyGear(), ...profile.equippedGear };
    const targetItem = isEquipped
      ? EQUIP_SLOTS.map((s) => curGear[s]).find((i) => i?.id === itemId) ?? null
      : (profile.inventory ?? []).find((i) => i.id === itemId) ?? null;

    if (!targetItem) return { ok: false, msg: '대상 장비를 찾을 수 없습니다.' };
    const nextRow = ENHANCE_TABLE.find((r) => r.level === targetItem.enhanceLevel + 1);
    if (!nextRow) return { ok: false, msg: '이미 최대 강화(+10)입니다!' };
    const curStones = profile.enhanceStones ?? 0;
    if (profile.gold < nextRow.goldCost || curStones < nextRow.stoneCost) {
      return { ok: false, msg: '골드 또는 강화석이 부족합니다.' };
    }

    const effectiveRate = getEffectiveEnhanceSuccessRate(nextRow.successRate, targetItem.enhanceFailCount ?? 0);
    const success = Math.random() * 100 < effectiveRate;
    reportQuest('enhance_attempt');
    setProfile((prev) => {
      if (!prev) return prev;
      const updatedItem: EquipmentItem = {
        ...targetItem,
        enhanceLevel: success ? targetItem.enhanceLevel + 1 : targetItem.enhanceLevel,
        enhanceFailCount: success ? 0 : (targetItem.enhanceFailCount ?? 0) + 1,
      };
      const nextGear = { ...createEmptyGear(), ...prev.equippedGear };
      let nextInv = [...(prev.inventory ?? [])];
      if (isEquipped) {
        nextGear[targetItem.slot] = updatedItem;
      } else {
        nextInv = nextInv.map((i) => (i.id === itemId ? updatedItem : i));
      }
      return {
        ...prev,
        gold: prev.gold - nextRow.goldCost,
        enhanceStones: (prev.enhanceStones ?? 0) - nextRow.stoneCost,
        equippedGear: nextGear,
        inventory: nextInv,
      };
    });

    if (success) {
      audioManager.playHeal();
      return { ok: true, success: true, msg: `✨ 강화 성공! ${targetItem.name} (+${targetItem.enhanceLevel + 1})` };
    }
    audioManager.playHit();
    return {
      ok: true,
      success: false,
      msg: `강화에 실패했지만 장비는 안전합니다. (다음 시도 성공률 +5% 보정 누적)`,
    };
  };

  const handleDismantleItem = (itemId: string) => {
    if (!mayDo('dismantle')) return;
    let dismantled = false;
    setProfile((prev) => {
      if (!prev) return prev;
      const item = (prev.inventory ?? []).find((i) => i.id === itemId);
      if (!item) return prev;
      dismantled = true;
      const conv = dismantleItems([item]);
      return {
        ...prev,
        gold: prev.gold + conv.gold,
        enhanceStones: (prev.enhanceStones ?? 0) + conv.stones,
        inventory: (prev.inventory ?? []).filter((i) => i.id !== itemId),
      };
    });
    if (dismantled) audioManager.playCoin();
  };

  const handleBulkDismantle = (maxRarity: ItemRarity) => {
    if (!mayDo('dismantle')) return;
    const rank = ['common', 'uncommon', 'rare', 'epic'];
    let dismantled = false;
    setProfile((prev) => {
      if (!prev) return prev;
      const toDismantle: EquipmentItem[] = [];
      const keep: EquipmentItem[] = [];
      for (const item of prev.inventory ?? []) {
        if (rank.indexOf(item.rarity) <= rank.indexOf(maxRarity)) {
          toDismantle.push(item);
        } else {
          keep.push(item);
        }
      }
      if (toDismantle.length === 0) return prev;
      dismantled = true;
      const conv = dismantleItems(toDismantle);
      return {
        ...prev,
        gold: prev.gold + conv.gold,
        enhanceStones: (prev.enhanceStones ?? 0) + conv.stones,
        inventory: keep,
      };
    });
    if (dismantled) audioManager.playCoin();
  };

  const handleToggleAutoDismantle = (enabled: boolean) => {
    if (!mayDo('changeHuntSettings')) return;
    setProfile((prev) => (prev ? { ...prev, autoDismantleBelowRare: enabled } : prev));
  };

  /** Everything earned already belongs to the character, so there is nothing to settle. */
  const handleEndHunt = () => {
    huntRef.current?.stop();
    // The server may still owe something from a party's hunt; one alone never has anything to come.
    if (huntRef.current?.engine.hadParty) endedHuntRef.current = huntRef.current;
    huntRef.current = null;
    netRef.current?.leaveDungeon();
    setHunt(null);
    setPreview(null);
    setDungeonHud(null);
    setScreen('plaza');
  };
  /** A button of the fight; what it did shows at once. */
  const inFight = (act: (engine: HuntSession['engine']) => void) => () => {
    if (!hunt) return;
    act(hunt.engine);
    dungeonSceneRef.current?.refreshHud();
  };

  // Ranked the moment the boss falls, so the result screen already shows the board and closing the tab loses nothing.
  const clearedSec = screen === 'boss' && bossHud?.status === 'victory' ? (bossHud.clearTimeSec ?? Number(bossHud.elapsedSec.toFixed(1))) : null;
  useEffect(() => {
    if (clearedSec !== null && profile) recordClear(profile, clearedSec);
    // Once per victory: the profile changes while the result screen is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clearedSec]);

  const handleExitBossRaid = (claimReward: boolean) => {
    if (claimReward && bossHud?.status === 'victory' && bossHud.reward && profile) {
      const r = bossHud.reward;
      const clearSec = bossHud.clearTimeSec ?? Number(bossHud.elapsedSec.toFixed(1));
      setProfile((prev) => {
        // Ranking and quest progress count on every clear; loot only once per boss per week.
        if (!prev || !canClaimWeeklyReward(prev.raidRewardWeeks?.[selectedBossId])) return prev;
        const gained = applyExpGain(prev.level, prev.exp, r.exp, prev.honorPoints);
        const existingInv = prev.inventory ?? [];
        const hasSpace = existingInv.length < BAG_MAX_SLOTS;
        const mergedInv = hasSpace ? [...existingInv, r.epicDrop] : existingInv;
        const overflowConv = hasSpace ? { gold: 0, stones: 0 } : dismantleItems([r.epicDrop]);
        return {
          ...prev,
          title: '탐욕을 꺾은 자',
          raidRewardWeeks: { ...prev.raidRewardWeeks, [selectedBossId]: getKstWeekKey() },
          level: gained.level,
          exp: gained.exp,
          maxExp: gained.maxExp,
          honorPoints: gained.honorPoints,
          lastActiveAt: Date.now(),
          gold: prev.gold + r.gold + overflowConv.gold,
          starShards: prev.starShards + r.starShards,
          enhanceStones: (prev.enhanceStones ?? 0) + r.enhanceStones + overflowConv.stones,
          inventory: mergedInv,
        };
      });
      reportQuest('boss_raid_clear');
    }
    setBossHud(null);
    setScreen('plaza');
  };

  const handleClaimAttendance = () => {
    if (!mayDo('claimReward')) return;
    const today = new Date().toISOString().slice(0, 10);
    if (profile && profile.lastAttendanceDate !== today) reportQuest('attendance');
    setProfile((prev) => {
      if (!prev || prev.lastAttendanceDate === today) return prev;
      const nextDay = ((prev.attendanceDays ?? 0) % 7) + 1;
      const rew = ATTENDANCE_REWARDS[nextDay - 1];
      audioManager.playCoin();
      const withPotions = rew.potions ? adjustPotionStock(prev, 'hp_minor', rew.potions) : prev;
      return {
        ...withPotions,
        attendanceDays: nextDay,
        lastAttendanceDate: today,
        gold: prev.gold + rew.gold,
        enhanceStones: (prev.enhanceStones ?? 0) + rew.stones,
        starShards: prev.starShards + rew.shards,
      };
    });
  };

  const handleClaimOfflineReward = () => {
    if (!mayDo('claimReward')) return;
    if (!offlineRewardAvailable || !profile) return;
    const reward = calculateOfflineReward(profile.level, offlinePendingSec);
    setOfflinePendingSec(0);
    if (reward.clampedSec < OFFLINE_REWARD_MIN_SEC) return;
    const now = Date.now();
    setProfile((prev) => {
      if (!prev) return prev;
      const gained = applyExpGain(prev.level, prev.exp, reward.exp, prev.honorPoints);
      audioManager.playHeal();
      return {
        ...prev,
        level: gained.level,
        exp: gained.exp,
        maxExp: gained.maxExp,
        honorPoints: gained.honorPoints,
        lastActiveAt: now,
        gold: prev.gold + reward.gold,
        enhanceStones: (prev.enhanceStones ?? 0) + reward.enhanceStones,
      };
    });
  };

  const handleClaimWelcomeMail = () => {
    if (!mayDo('claimReward')) return;
    setProfile((prev) => {
      if (!prev || prev.claimedMailIds?.includes(WELCOME_MAIL.id)) return prev;
      audioManager.playCoin();
      return {
        ...prev,
        starShards: prev.starShards + WELCOME_MAIL.starShards,
        claimedMailIds: [...(prev.claimedMailIds ?? []), WELCOME_MAIL.id],
      };
    });
  };

  const handleAdvanceClass = () => {
    if (!mayDo('advanceClass')) return;
    setProfile((prev) => {
      if (!prev || prev.advancedClass || prev.level < 5) return prev;
      const adv = ADVANCEMENT_META[prev.classId];
      audioManager.playHeal();
      return {
        ...prev,
        advancedClass: adv.name,
        title: adv.title,
      };
    });
  };

  const handleToggleBookmark = (target: PlazaPlayerSnapshot): string => {
    const saved = profile?.bookmarkedOcs ?? [];
    const removing = saved.some((b) => b.id === target.id);
    if (!removing && saved.length >= BOOKMARKS_MAX) return `관심 자캐는 ${BOOKMARKS_MAX}명까지 등록할 수 있어요.`;
    setProfile((prev) => {
      if (!prev) return prev;
      const cur = prev.bookmarkedOcs ?? [];
      const exists = cur.some((b) => b.id === target.id);
      const next = exists
        ? cur.filter((b) => b.id !== target.id)
        : [
            ...cur,
            {
              id: target.id,
              nickname: target.nickname,
              classId: target.classId,
              level: target.level,
              title: target.title,
              bio: '',
              appearance: target.appearance,
            },
          ];
      return { ...prev, bookmarkedOcs: next };
    });
    return removing ? '관심 자캐에서 해제했습니다.' : '관심 자캐로 등록했습니다.';
  };

  const handleWhisper = (target: PlazaPlayerSnapshot, msg: string) => {
    if (!profile) return;
    setChats((prev) => [
      ...prev.slice(-39),
      {
        id: `wh_${Date.now()}`,
        senderId: profile.id,
        senderName: `귓속말 → ${target.nickname}`,
        senderClass: profile.classId,
        text: msg,
        timestamp: Date.now(),
        system: true,
      },
    ]);
  };

  const handleBlockPlayer = (target: PlazaPlayerSnapshot) => {
    if ((profile?.blockedIds?.length ?? 0) >= BLOCKED_MAX) {
      addNotice(`차단은 ${BLOCKED_MAX}명까지 할 수 있어요. 설정에서 먼저 정리해 주세요.`);
      return;
    }
    setProfile((prev) => {
      if (!prev) return prev;
      const next = Array.from(new Set([...(prev.blockedIds ?? []), target.id]));
      return { ...prev, blockedIds: next };
    });
    addNotice(`${target.nickname}님을 차단했어요.${session ? ' 설정에서 풀 수 있어요.' : ''}`);
  };

  const handleUnblockPlayer = (id: string) => {
    setProfile((prev) => {
      if (!prev) return prev;
      return { ...prev, blockedIds: (prev.blockedIds ?? []).filter((b) => b !== id) };
    });
  };

  const handleSellEquipment = (item: EquipmentItem): { ok: boolean; msg: string } => {
    if (!mayDo('sellGear')) return { ok: false, msg: HUNTING_REFUSAL };
    if (!profile?.inventory?.some((i) => i.id === item.id)) return { ok: false, msg: '이미 가방에 없는 장비입니다.' };
    const { netGold } = computeMarketNetGold(appraiseMarketPrice(item));
    const feePct = Math.round(MARKET_FEE_RATE * 100);
    setProfile((prev) => {
      if (!prev?.inventory?.some((i) => i.id === item.id)) return prev;
      return {
        ...prev,
        gold: prev.gold + netGold,
        inventory: (prev.inventory ?? []).filter((i) => i.id !== item.id),
      };
    });
    audioManager.playCoin();
    return { ok: true, msg: `「${item.name}」 판매 완료! 수수료 ${feePct}% 제외 +${netGold}G 수령.` };
  };

  const handleGatherMaterials = (): { msg: string } => {
    if (!mayDo('gather')) return { msg: HUNTING_REFUSAL };
    const gHerb = 1 + Math.floor(Math.random() * 2);
    const gWheat = 1 + Math.floor(Math.random() * 2);
    const gBerry = Math.random() < 0.65 ? 1 : 0;
    setProfile((prev) =>
      prev
        ? {
            ...prev,
            herbs: (prev.herbs ?? 0) + gHerb,
            wheat: (prev.wheat ?? 0) + gWheat,
            starBerries: (prev.starBerries ?? 0) + gBerry,
          }
        : prev,
    );
    audioManager.playCoin();
    return { msg: `🌿 여명 허브 +${gHerb}, 🌾 황금 밀 +${gWheat}${gBerry ? `, 🫐 별빛 열매 +${gBerry}` : ''} 채집!` };
  };

  const handleMeal = (action: MealAction, id: string, qty: number, replace = false) => {
    if (!mayDo(action === 'eat' ? 'useFood' : action === 'cook' ? 'craft' : 'shop')) return false;
    const now = Date.now();
    if (!profile || !foodChange(profile, action, id, qty, now, replace)) return false;
    setProfile(prev => prev ? foodChange(prev, action, id, qty, now, replace) ?? prev : prev);
    if (action === 'cook') reportQuest('cook');
    if (action === 'buy') audioManager.playCoin();
    else audioManager.playHeal();
    return true;
  };

  const handleCookFood = (id: string) => {
    const rec = COOKING_RECIPES.find(r => r.id === id);
    if (!mayDo('craft')) return { ok: false, msg: HUNTING_REFUSAL };
    if (!rec || !profile) return { ok: false, msg: '레시피를 찾을 수 없습니다.' };
    if ((profile.foodStock?.[id] ?? 0) >= FOOD_STACK) return { ok: false, msg: '요리 보관 한도에 도달했습니다.' };
    return handleMeal('cook', id, 1)
      ? { ok: true, msg: rec.name + ' 1개를 가방에 담았습니다. 소비 탭에서 먹을 수 있어요.' }
      : { ok: false, msg: '채집 재료가 부족합니다.' };
  };

  const eventNotification = profile ? PLAZA_EVENTS.some((ev) => ev.hasAlert(profile)) : false;

  if (screen === 'title' || !profile) {
    return (
      <TitleCreateScreen
        existingProfile={savedProfile}
        onContinue={() => {
          if (savedProfile) {
            setProfile(savedProfile);
            setScreen('plaza');
          }
        }}
        onCreate={(created) => {
          setProfile(created);
          setScreen('plaza');
        }}
      />
    );
  }

  const isLetterboxed =
    viewportMetrics.stageWidth < viewportMetrics.windowWidth - 2 ||
    viewportMetrics.stageHeight < viewportMetrics.windowHeight - 2;

  return (
    <div
      ref={outerShellRef}
      className="relative w-screen h-[100dvh] overflow-hidden bg-[#0D1326] flex items-center justify-center select-none"
    >
      {/* Clamped Game Stage Frame (Canvas + HUD stay locked to this aspect-safe viewport) */}
      <div
        ref={stageFrameRef}
        className={`relative overflow-hidden bg-[#1E1E1E] ${
          isLetterboxed ? 'border border-[#E5C989]/20 shadow-[0_0_70px_rgba(0,0,0,0.75)]' : ''
        }`}
        style={
          {
            width: `${viewportMetrics.stageWidth}px`,
            height: `${viewportMetrics.stageHeight}px`,
            '--gx': `${viewportMetrics.stageX}px`,
            '--gy': `${viewportMetrics.stageY}px`,
            '--gw': `${viewportMetrics.stageWidth}px`,
            '--gh': `${viewportMetrics.stageHeight}px`,
            '--ui-scale': String(viewportMetrics.uiScale),
            '--stage-w': `${viewportMetrics.stageWidth}px`,
            '--stage-h': `${viewportMetrics.stageHeight}px`,
            fontSize: `${viewportMetrics.rootFontPx}px`,
          } as React.CSSProperties
        }
      >
        {/* Imperative PixiJS v8 Viewport */}
        <div ref={canvasHostRef} className="absolute inset-0 w-full h-full" />

        {/* Plaza HUD or Photo Mode */}
        {screen === 'plaza' && !photoMode && (
          <div
            className="contents"
            inert={plazaModalOpen ? true : undefined}
          >
          <PlazaHUD
            profile={profile}
            worldLight={worldLight}
            onlineCount={onlineCount}
            currentChannel={session ? currentChannel : undefined}
            wsConnected={wsConnected}
            sunsetActive={sunsetActive}
            innRoom={innRoom}
            onLeaveInn={() => netRef.current?.leaveInn()}
            bgmOn={bgmOn}
            chats={profile.blockedIds?.length ? chats.filter((c) => !profile.blockedIds?.includes(c.senderId)) : chats}
            questState={questProgress}
            claimableQuests={claimableQuests}
            skillAlert={newSkills.length > 0 || (profile ? canAdvanceClass(profile) : false)}
            eventNotification={eventNotification}
            mailNotification={offlineRewardAvailable || !!profile.letters?.some(l => !l.claimed && l.items.length)}
            onSendChat={handleSendChat}
            onEmote={handleEmote}
            onOpenWardrobe={() => setWardrobeOpen(true)}
            onOpenInventory={() => {
              setInventoryInitialTab('bag');
              setInventoryOpen(true);
            }}
            onOpenEnhance={() => {
              setInventoryInitialTab('enhance');
              setInventoryOpen(true);
            }}
            onOpenShop={() => {
              setShopInitialTab('shop');
              setShopOpen(true);
            }}
            onOpenCraft={() => {
              setShopInitialTab('craft');
              setShopOpen(true);
            }}
            onOpenMarket={() => setMarketOpen(true)}
            onOpenQuests={() => setQuestOpen(true)}
            onOpenSkills={handleOpenSkills}
            onOpenEvents={(id) => setEventOpen(id ?? PLAZA_EVENTS[0].id)}
            onOpenProfile={() => setProfileOpen(true)}
            onOpenMail={() => { setAtPostbox(false); setMailOpen(true); }}
            onOpenServer={() => setServerOpen(true)}
            onCheat={() => {
              if (mayStartHunt()) startDungeon('zone5_iris', undefined, masterPreview(profile));
            }}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenPhotoMode={() => {
              setPhotoMode(true);
              plazaSceneRef.current?.setZoom(1.25);
            }}
            hunt={hunt}
            onEnterDungeon={handleEnterDungeon}
            onOpenBossRaid={() => setBossLobbyOpen(true)}
            onTriggerSunset={() => plazaSceneRef.current?.triggerGiantHandSunset()}
            onToggleBgm={() => setBgmOn(audioManager.toggleBgm())}
            activeFieldId={activeFieldId}
            miningHud={miningHud}
            fishingHud={fishingHud}
            onEnterLifeField={handleEnterLifeField}
            onLeaveMine={handleLeaveLifeField}
            onTriggerMine={() => plazaSceneRef.current?.triggerMineAction?.()}
            onCancelMine={() => plazaSceneRef.current?.cancelMining?.()}
            onTriggerFishing={() => plazaSceneRef.current?.triggerFishingAction?.()}
            onCancelFishing={() => plazaSceneRef.current?.cancelFishing?.()}
          />
          </div>
        )}

        {screen === 'plaza' && photoMode && (
          <PhotoModeOverlay
            profile={profile}
            onClose={() => setPhotoMode(false)}
            onLightingChange={(m: LightingMode) => plazaSceneRef.current?.setLightingMode(m)}
            onZoomChange={(z) => plazaSceneRef.current?.setZoom(z)}
            onEmote={handleEmote}
            onCaptureCanvas={() => plazaSceneRef.current?.captureCanvasDataUrl() ?? ''}
          />
        )}

        {/* Dungeon HUD */}
        {screen === 'dungeon' && dungeonHud && (
          <DungeonHUD
            preview={Boolean(preview)}
            outside={innRoom ? '여관 방' : activeFieldId === 'solaris_plaza' ? '광장' : FIELD_MAPS[activeFieldId].name}
            profile={preview ?? profile}
            hud={dungeonHud}
            hidden={combatUiHidden}
            onBasicAttack={inFight((e) => e.triggerBasicAttack())}
            onSkill={(idx) => inFight((e) => e.triggerSkill(idx))()}
            onDash={inFight((e) => e.triggerDash())}
            onPotion={inFight((e) => e.triggerPotion('hp'))}
            onMpPotion={inFight((e) => e.triggerPotion('mp'))}
            onToggleAuto={inFight((e) => e.setAutoHunt(!e.autoHunt))}
            onToggleSpeed={inFight((e) => e.toggleSpeed())}
            onGoToPlaza={preview ? undefined : handleGoToPlaza}
            onEndHunt={handleEndHunt}
            onSetPartySize={(n) => inFight((e) => e.setPartySize(n))()}
            onSendPartyChat={(txt) => {
              inFight((e) => e.sendPartyChat(txt))();
              netRef.current?.sendPartyChat(txt);
            }}
            onInputLock={(locked) => dungeonSceneRef.current?.setInputLocked(locked)}
          />
        )}

        {/* Boss Raid HUD */}
        {screen === 'boss' && bossHud && (
          <BossRaidHUD
            profile={profile}
            hud={bossHud}
            leaderboard={raidLeaderboard}
            rewardLocked={!canClaimWeeklyReward(profile.raidRewardWeeks?.[selectedBossId])}
            onMoveDir={(dx, dy) => bossSceneRef.current?.setVirtualMove(dx, dy)}
            onBasicAttack={() => bossSceneRef.current?.triggerBasicAttack()}
            onSkill={(idx) => bossSceneRef.current?.triggerSkill(idx)}
            onDash={() => bossSceneRef.current?.triggerDash()}
            onPotion={() => bossSceneRef.current?.triggerPotion()}
            onMpPotion={() => bossSceneRef.current?.triggerMpPotion()}
            onExitPlaza={handleExitBossRaid}
            onRetry={() => setRaidRunId((n) => n + 1)}
            onInputLock={(locked) => bossSceneRef.current?.setInputLocked(locked)}
          />
        )}
      </div>

      {/* Boss Raid Lobby Modal */}
      {dungeonSelectOpen && (
        <DungeonSelectModal
          playerLevel={profile.level}
          combatPower={computeCombatPower(profile)}
          gold={profile.gold}
          starShards={profile.starShards}
          selfId={profile.id}
          online={Boolean(session)}
          match={match}
          rooms={rooms}
          roomNotice={roomNotice}
          onMatch={startMatch}
          onCreateRoom={(zoneId) => enterRoom(zoneId, (net) => net.createRoom(zoneId))}
          onJoinRoom={(room) => enterRoom(room.zoneId, (net) => net.joinRoom(room.id))}
          onStartRoom={() => netRef.current?.startRoom()}
          onCancelMatch={cancelMatch}
          onClose={() => setDungeonSelectOpen(false)}
        />
      )}

      {innOpen && (
        <InnModal
          selfId={profile.id}
          online={Boolean(session)}
          connected={wsConnected}
          inn={inn}
          refusal={innRefusal}
          onRent={(room, hours) => {
            if (!mayDo('rentInn')) return;
            setInnRefusal(null);
            netRef.current?.rentInn(room, hours);
          }}
          onEnter={(room) => {
            setInnRefusal(null);
            netRef.current?.enterInn(room);
          }}
          onClose={() => setInnOpen(false)}
        />
      )}

      {bossLobbyOpen && (
        <div className="fixed inset-0 z-50 bg-[#121420]/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="fantasy-panel w-full max-w-lg p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#C2B59D] pb-2.5">
              <div>
                <div className="text-[11px] font-black text-[#C2410C]">수동 액션 · 주간 보스 로테이션 (2종)</div>
                <h2 className="font-serif-kr text-xl font-bold text-[#241C15]">{BOSS_ROSTER[selectedBossId].name}</h2>
              </div>
              <button
                onClick={() => setBossLobbyOpen(false)}
                className="px-2.5 py-1 rounded bg-[#EFE2C6] text-xs font-bold cursor-pointer"
              >
                닫기
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {(['rubric', 'selene'] as BossId[]).map((bid) => {
                const b = BOSS_ROSTER[bid];
                const active = selectedBossId === bid;
                return (
                  <button
                    key={bid}
                    onClick={() => setSelectedBossId(bid)}
                    className={`p-2.5 rounded border-2 text-left cursor-pointer ${
                      active ? 'bg-[#1E1E1E] text-white border-[#FACC15]' : 'bg-[#FBF9F4] border-[#C2B59D] text-[#241C15]'
                    }`}
                  >
                    <div className="text-xs font-black">{b.name}</div>
                    <div className={`text-[10px] mt-0.5 ${active ? 'text-[#FFE07A]' : 'text-[#6E6254]'}`}>
                      {b.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="bg-[#FBF9F4] border border-[#C2B59D] rounded p-3 text-xs text-[#4A3D2F] space-y-1">
              <div>• <strong>보스 보상</strong>: 확정 희귀~영웅 장비 + 500G + 강화석 10개 + 칭호 <strong>「{BOSS_ROSTER[selectedBossId].rewardTitle}」</strong></div>
              {!canClaimWeeklyReward(profile.raidRewardWeeks?.[selectedBossId]) && (
                <div className="font-black text-[#C2410C]">이번 주 보상은 받았습니다. 월요일 0시(KST)까지는 기록 도전만 가능합니다.</div>
              )}
            </div>

            <label className="flex items-center justify-between bg-[#F1EBDF] border-2 border-[#B3262E] rounded p-3 cursor-pointer">
              <div>
                <div className="text-xs font-black text-[#1E1E1E]">동료 치유사 세라와 함께 입장 (AI 지원)</div>
                <div className="text-[11px] text-[#6E6254]">7초마다 체력을 회복해 주며, 솔로 도전 시 해제할 수 있습니다.</div>
              </div>
              <input
                type="checkbox"
                checked={useAiCompanion}
                onChange={(e) => setUseAiCompanion(e.target.checked)}
                className="w-5 h-5 accent-[#B3262E]"
              />
            </label>

            <div className="bg-[#FBF9F4] border border-[#C2B59D] rounded p-3">
              <div className="text-xs font-black text-[#1E1E1E] mb-1.5">{session ? '🏆 주간 타임어택 랭킹 TOP 5' : '🏆 이번 주 내 기록'}</div>
              <div className="space-y-1">
                {!raidLeaderboard.length && <div className="text-xs text-[#6E6254] px-2 py-1">이번 주 기록이 아직 없어요.</div>}
                {raidLeaderboard.map((r, i) => (
                  <div key={`${r.nickname}_${i}`} className="flex justify-between text-xs px-2 py-1 rounded bg-[#FAF4E8]">
                    <span>
                      <strong>#{i + 1}</strong> {r.nickname} ({r.className})
                    </span>
                    <span className="font-mono font-bold">{r.clearTimeSec.toFixed(1)}초</span>
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={() => {
                if (!mayDo('boss')) return;
                setBossLobbyOpen(false);
                setPhotoMode(false);
                setScreen('boss');
              }}
              className="fantasy-btn-gold w-full py-3 text-sm cursor-pointer"
            >
              🔥 보스 레이드 출격!
            </button>
          </div>
        </div>
      )}

      {/* Modals */}
      {wardrobeOpen && (
        <WardrobeModal
          profile={profile}
          initialLook={initialLook}
          onClose={() => { setInitialLook(undefined); setWardrobeOpen(false); }}
          onSave={handleSaveWardrobe}
        />
      )}

      {inventoryOpen && (
        <InventoryModal
          initialTab={inventoryInitialTab}
          onEat={(id, qty, replace) => handleMeal('eat', id, qty, replace)}
          onWear={appearance => handleSaveWardrobe(appearance, false)}
          onLook={(slot, appearance) => {
            setInventoryOpen(false);
            setInitialLook({ slot, appearance });
            setWardrobeOpen(true);
          }}
          profile={profile}
          onClose={() => setInventoryOpen(false)}
          onEquip={handleEquipItem}
          onUnequip={handleUnequipSlot}
          onAutoEquip={handleAutoEquip}
          onEnhance={handleEnhanceItem}
          onDismantleItem={handleDismantleItem}
          onBulkDismantle={handleBulkDismantle}
          onToggleAutoDismantle={handleToggleAutoDismantle}
        />
      )}

      {shopOpen && (
        <ShopCraftModal
          initialTab={shopInitialTab}
          profile={profile}
          onClose={() => setShopOpen(false)}
          onBuyItem={handleBuyItem}
          onBuyPotion={handleBuyPotion}
          onCraftPotion={handleCraftPotion}
          onGather={handleGatherMaterials}
          onBuyPaper={id => mayDo('shop') && setProfile(prev => prev && buyPaper(prev, id))}
          onCookFood={handleCookFood}
          onBuyFood={(id, qty) => handleMeal('buy', id, qty)}
        />
      )}

      {marketOpen && (
        <SellGearModal
          profile={profile}
          onClose={() => setMarketOpen(false)}
          onSellEquipment={handleSellEquipment}
        />
      )}

      {skillOpen && profile && (
        <SkillModal
          profile={profile}
          newSkillIds={skillModalNewIds}
          onClose={() => setSkillOpen(false)}
          onEquip={handleEquipSkill}
          onEquipAuto={handleEquipAutoSkill}
          onAdvanceClass={handleAdvanceClass}
        />
      )}

      {npcTalk && (
        <NpcDialog
          key={npcTalk.id}
          talk={npcTalk}
          onClose={() => setNpcTalk(null)}
          onAction={() => {
            const act = npcTalk.action;
            setNpcTalk(null);
            plazaSceneRef.current?.triggerTownAction?.(act as never);
          }}
        />
      )}

      {questOpen && (        <QuestModal
          worldLight={worldLight}
          questState={questProgress}
          nickname={profile?.nickname ?? ''}
          onClose={() => setQuestOpen(false)}
          onClaim={handleClaimQuest}
        />
      )}

      {eventOpen && (
        <EventModal
          key={eventOpen}
          profile={profile}
          initialEventId={eventOpen}
          onClose={() => setEventOpen(null)}
          onClaimAttendance={handleClaimAttendance}
        />
      )}

      {profileOpen && !profileEditing && (
        <MyInfoModal profile={profile} onClose={() => setProfileOpen(false)} onEdit={() => setProfileEditing(true)} />
      )}
      {profileOpen && profileEditing && (
        <ProfileEditModal profile={profile} onClose={() => setProfileEditing(false)} onSave={handleSaveProfile} />
      )}

      {mailOpen && (
        <PostOffice profile={profile} compose={atPostbox} save={setProfile} session={session} mayTransact={() => mayDo('mail')}
          offlineReward={offlineRewardAvailable ? calculateOfflineReward(profile.level, offlinePendingSec) : null}
          welcomeClaimed={Boolean(profile.claimedMailIds?.includes(WELCOME_MAIL.id))}
          onClaimOfflineReward={handleClaimOfflineReward}
          onClaimWelcome={handleClaimWelcomeMail}
          onClose={() => setMailOpen(false)}
        />
      )}

      {serverOpen && (
        <ServerModal
          currentChannel={currentChannel}
          counts={channelCounts}
          onChangeChannel={(ch) => netRef.current?.changeChannel(ch)}
          onClose={() => setServerOpen(false)}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          bgmOn={bgmOn}
          sfxOn={sfxOn}
          potionSettings={normalizePotionSettings(profile.potionSettings)}
          onChangePotionSettings={handleChangePotionSettings}
          session={session}
          blockedIds={profile.blockedIds ?? []}
          onUnblock={handleUnblockPlayer}
          onToggleBgm={() => setBgmOn(audioManager.toggleBgm())}
          onToggleSfx={() => setSfxOn(audioManager.toggleSfx())}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {selectedPlayer && (
        <PlayerProfileModal
          target={selectedPlayer}
          myCombatPower={computeCombatPower(profile)}
          isBookmarked={(profile.bookmarkedOcs ?? []).some((b) => b.id === selectedPlayer.id)}
          onClose={() => setSelectedPlayer(null)}
          onToggleBookmark={handleToggleBookmark}
          onWhisper={session ? undefined : handleWhisper}
          onReport={session ? (target, reason) => session.report(target.id, reason) : undefined}
          onBlock={handleBlockPlayer}
        />
      )}

      <HuntRefusal notice={refusal} />

      {session && (
        <OnlineStatus save={saveStatus[0]} error={saveStatus[1] instanceof RequestError ? saveStatus[1] : undefined}
          plazaLost={screen === 'plaza' && !wsConnected} />
      )}
    </div>
  );
}
export default App;

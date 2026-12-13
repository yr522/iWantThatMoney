import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as PIXI from 'pixi.js';
import type {
  AccessoryId,
  AvatarAppearance,
  BossId,
  CharacterProfile,
  QuestMetric,
  QuestState,
  ChatMessage,
  DungeonZoneId,
  EmoteId,
  EquipSlot,
  EquipmentItem,
  MarketListing,
  OutfitId,
  PlazaPlayerSnapshot,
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
  BALANCE_SCHEMA_VERSION,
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
  migratePotionsV1,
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
  migrateGearAndAppearance,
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
} from '@moratorium/shared';
import { PlazaScene, type LightingMode } from './game/PlazaScene';
import { DungeonScene, type DungeonHudSnapshot } from './game/DungeonScene';
import { BossRaidScene, type BossRaidHudSnapshot } from './game/BossRaidScene';
import {
  applyStageCssVars,
  computeStageViewport,
  VIEWPORT_POLICIES,
  type StageViewportMetrics,
} from './game/viewport';
import { PlazaNetworkClient } from './network/plazaClient';
import { audioManager } from './game/audioManager';
import { COMBAT_KEYS } from './game/combatKeys';
import { TitleCreateScreen } from './components/TitleCreateScreen';
import { PlazaHUD } from './components/PlazaHUD';
import { DungeonHUD } from './components/DungeonHUD';
import { DungeonSelectModal } from './components/DungeonSelectModal';
import { BossRaidHUD, type RaidRankEntry } from './components/BossRaidHUD';
import { WardrobeModal } from './components/WardrobeModal';
import { InventoryModal } from './components/InventoryModal';
import { ShopCraftModal } from './components/ShopCraftModal';
import { QuestModal } from './components/QuestModal';
import { SkillModal } from './components/SkillModal';
import { PlayerProfileModal } from './components/PlayerProfileModal';
import { EventModal } from './components/EventModal';
import { PLAZA_EVENTS, type PlazaEventId } from './components/plazaEvents';
import { canAdvanceClass } from './components/AdvancementCard';
import { MarketLifeModal } from './components/MarketLifeModal';
import { PhotoModeOverlay } from './components/PhotoModeOverlay';
import { SettingsModal } from './components/SettingsModal';
import { ProfileEditModal } from './components/ProfileEditModal';
import { PostOffice, postServer, readLetters } from './components/PostOffice';
import { buyPaper } from '@moratorium/shared';
import { ServerModal } from './components/ServerModal';

const STORAGE_PROFILE_KEY = 'moratorium_beta_profile_v1';
const STORAGE_QUESTS_KEY = 'moratorium_beta_quests_v2';
const STORAGE_WORLD_LIGHT_KEY = 'moratorium_beta_world_light_v1';
const STORAGE_RAID_RANK_KEY = 'moratorium_beta_raid_rank_v1';

type ScreenMode = 'title' | 'plaza' | 'dungeon' | 'boss';

const DEFAULT_LEADERBOARD: RaidRankEntry[] = [
  { nickname: '기사단장 발렌', className: '기사', clearTimeSec: 38.4 },
  { nickname: '별빛 리나', className: '마법사', clearTimeSec: 44.7 },
  { nickname: '청풍 카이', className: '검사', clearTimeSec: 51.2 },
  { nickname: '안내원 세라', className: '치유사', clearTimeSec: 63.5 },
];

const POTION_BACKUP_STORAGE_KEY = 'moratorium_profile_backup_potion_v1';

function loadLeaderboard(): RaidRankEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_RAID_RANK_KEY);
    if (raw) return JSON.parse(raw) as RaidRankEntry[];
  } catch {
    // ignore
  }
  return DEFAULT_LEADERBOARD;
}

function loadProfile(): CharacterProfile | null {
  try {
    const raw = localStorage.getItem(STORAGE_PROFILE_KEY);
    if (!raw) return null;
    let parsed = JSON.parse(raw) as CharacterProfile;
    if ((parsed.gearSchemaVersion ?? 1) < GEAR_SCHEMA_VERSION) {
      // One-time raw backup before the destructive 4-slot -> 8-slot migration (never overwrite an existing backup)
      try {
        if (!localStorage.getItem(GEAR_BACKUP_STORAGE_KEY)) {
          localStorage.setItem(GEAR_BACKUP_STORAGE_KEY, raw);
        }
      } catch {
        // storage full / unavailable: continue; migration is pure and in-memory
      }
      parsed = migrateGearAndAppearance(parsed);
    }
    if ((parsed.potionSchemaVersion ?? 0) < POTION_SCHEMA_VERSION) {
      // One-time raw backup before the single-potion -> HP/MP potion migration (never overwrite an existing backup)
      try {
        if (!localStorage.getItem(POTION_BACKUP_STORAGE_KEY)) localStorage.setItem(POTION_BACKUP_STORAGE_KEY, raw);
      } catch {
        // storage full / unavailable: migration is pure and in-memory
      }
    }
    parsed = migratePotionsV1(parsed);
    const normalizedLevel = Math.max(1, Math.min(SEASON_0_MAX_LEVEL, Math.floor(parsed.level || 1)));
    const normalizedMaxExp = maxExpForLevel(normalizedLevel);
    let normalizedExp: number;
    if (parsed.balanceSchemaVersion !== BALANCE_SCHEMA_VERSION) {
      // Migrate legacy save proportionally so players keep their exact level & EXP bar ratio
      const oldMax = Math.max(1, Number(parsed.maxExp || 1));
      const ratio = Math.max(0, Math.min(0.99, Number(parsed.exp || 0) / oldMax));
      normalizedExp = normalizedLevel >= SEASON_0_MAX_LEVEL ? 0 : Math.round(ratio * normalizedMaxExp);
    } else {
      normalizedExp =
        normalizedLevel >= SEASON_0_MAX_LEVEL
          ? 0
          : Math.max(0, Math.min(Math.floor(parsed.exp || 0), normalizedMaxExp - 1));
    }
    return normalizeSkillLoadout({
      ...parsed,
      level: normalizedLevel,
      maxExp: normalizedMaxExp,
      exp: normalizedExp,
      balanceSchemaVersion: BALANCE_SCHEMA_VERSION,
      honorPoints: Math.max(0, Math.floor(parsed.honorPoints ?? 0)),
      bossEpicPityCount: Math.max(0, Math.floor(parsed.bossEpicPityCount ?? 0)),
      lastActiveAt: parsed.lastActiveAt ?? Date.now(),
    });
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

export function App() {
  const [preview, setPreview] = useState<CharacterProfile | null>(null);
  const [savedProfile] = useState<CharacterProfile | null>(() => loadProfile());
  const [profile, setProfile] = useState<CharacterProfile | null>(() => loadProfile());
  // Skill loadout follows level / class: auto-equips newly unlocked skills (new character, level-up, restore).
  // normalizeSkillLoadout returns the same object when nothing changes, so this never loops.
  useEffect(() => {
    setProfile((prev) => (prev ? normalizeSkillLoadout(prev) : prev));
  }, [profile?.level, profile?.classId]);
  const [screen, setScreen] = useState<ScreenMode>('title');
  const [worldLight, setWorldLight] = useState<number>(() => {
    const raw = localStorage.getItem(STORAGE_WORLD_LIGHT_KEY);
    return raw ? Number(raw) || 6240 : 6240;
  });
  const [questProgress, setQuestProgress] = useState<QuestState>(() => loadQuests());

  // Modals & UI state
  const [initialLook, setInitialLook] = useState<{ slot: EquipSlot; appearance: AvatarAppearance }>();
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [inventoryInitialTab, setInventoryInitialTab] = useState<'bag' | 'enhance'>('bag');
  const [shopOpen, setShopOpen] = useState(false);
  const [shopInitialTab, setShopInitialTab] = useState<'shop' | 'craft'>('shop');
  const [marketOpen, setMarketOpen] = useState(false);
  const [questOpen, setQuestOpen] = useState(false);
  const [skillOpen, setSkillOpen] = useState(false);
  const [eventOpen, setEventOpen] = useState<PlazaEventId | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mailOpen, setMailOpen] = useState(false);
  const [atPostbox, setAtPostbox] = useState(false);
  useEffect(() => {
    if (!profile?.recoveryCode || !postServer || screen !== 'plaza') return;
    let cancelled = false;
    const refresh = async () => {
      try {
        const letters = await readLetters(profile);
        if (!cancelled) setProfile(prev => prev && prev.mailRevision === profile.mailRevision &&
          JSON.stringify(prev.letters ?? []) !== JSON.stringify(letters) ? { ...prev, letters } : prev);
      } catch { /* Existing local inbox remains available. */ }
    };
    void refresh();
    const timer = window.setInterval(refresh, 15000);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, [screen, profile?.id, profile?.recoveryCode, profile?.mailRevision, mailOpen]);
  const [serverOpen, setServerOpen] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState<PlazaPlayerSnapshot | null>(null);
  const [currentChannel, setCurrentChannel] = useState(1);
  // Snapshot actual offline elapsed seconds ONCE on session start (never counts active online time!)
  const [offlinePendingSec, setOfflinePendingSec] = useState<number>(() => {
    const p = loadProfile();
    if (!p?.lastActiveAt) return 0;
    const elapsed = Math.floor((Date.now() - p.lastActiveAt) / 1000);
    return elapsed >= OFFLINE_REWARD_MIN_SEC ? elapsed : 0;
  });
  const offlineRewardAvailable = offlinePendingSec >= OFFLINE_REWARD_MIN_SEC;
  const [bossLobbyOpen, setBossLobbyOpen] = useState(false);
  const [dungeonSelectOpen, setDungeonSelectOpen] = useState(false);
  const [selectedZoneId, setSelectedZoneId] = useState<DungeonZoneId>('zone1_forest');
  const [selectedBossId, setSelectedBossId] = useState<BossId>('rubric');
  const [marketListings, setMarketListings] = useState<MarketListing[]>(() => [
    {
      id: 'mkt_1',
      sellerName: '재봉사 루미',
      itemName: '강화석 묶음 (x5)',
      kind: 'stones',
      amount: 5,
      price: 220,
    },
    {
      id: 'mkt_2',
      sellerName: '별빛 리나',
      itemName: '별빛 조각 (x3)',
      kind: 'shards',
      amount: 3,
      price: 260,
    },
    (() => {
      const { item: eq } = rollEquipmentDropForZone('zone1_forest', true);
      return {
        id: 'mkt_3',
        sellerName: '기사단장 발렌',
        itemName: eq.name,
        kind: 'equipment' as const,
        price: 420,
        equipment: eq,
      };
    })(),
  ]);
  const [useAiCompanion, setUseAiCompanion] = useState(true);
  const [raidLeaderboard, setRaidLeaderboard] = useState<RaidRankEntry[]>(() => loadLeaderboard());
  const [photoMode, setPhotoMode] = useState(false);
  const [sunsetActive, setSunsetActive] = useState(false);
  const [bgmOn, setBgmOn] = useState(false);
  const [sfxOn, setSfxOn] = useState(() => audioManager.isSfxEnabled());
  const [wsConnected, setWsConnected] = useState(false);
  const [onlineCount, setOnlineCount] = useState(1);
  const [dungeonRunId, setDungeonRunId] = useState(0);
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
  ]);

  // Imperative PixiJS v8 refs (zero @pixi/react overhead)
  const outerShellRef = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const stageFrameRef = useRef<HTMLDivElement | null>(null);
  const pixiAppRef = useRef<PIXI.Application | null>(null);
  const plazaSceneRef = useRef<PlazaScene | null>(null);
  const dungeonSceneRef = useRef<DungeonScene | null>(null);
  const [tabHideCombatUi, setTabHideCombatUi] = useState(false);
  // Only while auto hunting: manual play, the result screen and menus always show the UI.
  const canHideCombatUi = screen === 'dungeon' && Boolean(dungeonHud?.autoHunt) && dungeonHud?.status === 'fighting';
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
  const netRef = useRef<PlazaNetworkClient | null>(null);
  const settlingDungeonRef = useRef<string | null>(null);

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

  // Persist state locally + auto-sync to server (protects X in-app WKWebView users!)
  useEffect(() => {
    if (!profile) return;
    localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify({ ...profile, lastActiveAt: Date.now() }));
    const timer = window.setTimeout(async () => {
      try {
        const host = window.location.hostname || 'localhost';
        if (host !== 'localhost' && host !== '127.0.0.1') return;
        const res = await fetch(`http://${host}:2567/api/profile/save`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ profile }),
        });
        if (res.ok) {
          const data = (await res.json()) as { ok: boolean; recoveryCode?: string };
          if (data.ok && data.recoveryCode && data.recoveryCode !== profile.recoveryCode) {
            setProfile((prev) => (prev ? { ...prev, recoveryCode: data.recoveryCode } : prev));
          }
        }
      } catch {
        // Offline / server not running — local persistence still works
      }
    }, 600);
    return () => window.clearTimeout(timer);
  }, [profile]);

  useEffect(() => {
    localStorage.setItem(STORAGE_QUESTS_KEY, JSON.stringify(questProgress));
  }, [questProgress]);

  useEffect(() => {
    localStorage.setItem(STORAGE_WORLD_LIGHT_KEY, String(worldLight));
  }, [worldLight]);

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

  // Mount & manage PixiJS v8 scenes cleanly
  useEffect(() => {
    if (screen === 'title' || !profile || !canvasHostRef.current) return;

    let destroyed = false;
    const host = canvasHostRef.current;
    const app = new PIXI.Application();

    (async () => {
      await app.init({
        width: host.clientWidth || viewportMetrics.stageWidth,
        height: host.clientHeight || viewportMetrics.stageHeight,
        backgroundColor: 0x0d1326,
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
        const scene = new PlazaScene(app, {
          profile,
          onEnterDungeon: () => {
            setPhotoMode(false);
            setDungeonSelectOpen(true);
          },
          onTownAction: (action) => {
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
            }
          },
          onSelectPlayer: (target) => setSelectedPlayer(target),
          onMoveSync: (x, y, facing, moving) => {
            netRef.current?.sendMove(x, y, facing, moving);
          },
          onSunsetStateChange: (active) => setSunsetActive(active),
        });
        plazaSceneRef.current = scene;
        await scene.init();

        // Connect optional real-time Plaza WebSocket server
        const net = new PlazaNetworkClient({
          onStatusChange: (connected, count) => {
            setWsConnected(connected);
            setOnlineCount(count);
          },
          onRemotePlayersChange: (players) => {
            plazaSceneRef.current?.syncRemotePlayers(players);
            // Keep an open profile in sync (power / level / look can change while it is open)
            setSelectedPlayer((prev) => (prev && !prev.isNpc ? (players.find((p) => p.id === prev.id) ?? prev) : prev));
          },
          onChatMessage: (msg) => {
            setChats((prev) => (prev.some((c) => c.id === msg.id) ? prev : [...prev.slice(-39), msg]));
            plazaSceneRef.current?.showChatBubble(msg.senderId, msg.text);
          },
          onWorldLightChange: (amount) => setWorldLight(amount),
        });
        netRef.current = net;
        net.connect({
          id: profile.id,
          nickname: profile.nickname,
          title: profile.title,
          classId: profile.classId,
          level: profile.level,
          combatPower: computeCombatPower(profile),
          x: 610,
          y: 470,
          facing: 1,
          moving: false,
          appearance: profile.appearance,
        });
      } else if (screen === 'dungeon') {
        const scene = new DungeonScene(
          app,
          preview ?? profile,
          (snap) => setDungeonHud(snap),
          {
            onConsume: (id) => !preview && setProfile((prev) => (prev ? adjustPotionStock(prev, id, -1) : prev)),
            onBuy: (id, qty, cost) =>
              !preview && setProfile((prev) =>
                prev ? { ...adjustPotionStock(prev, id, qty), gold: Math.max(0, prev.gold - cost) } : prev,
              ),
          },
          selectedZoneId,
        );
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
          dungeon: dungeonSceneRef.current,
          boss: bossSceneRef.current,
        };
      }
    })();

    return () => {
      destroyed = true;
      if (import.meta.env.DEV) delete (window as unknown as { __moraScenes?: unknown }).__moraScenes;
      netRef.current?.disconnect();
      netRef.current = null;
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
  }, [screen, dungeonRunId, selectedZoneId]);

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
    skillOpen ||
    bossLobbyOpen ||
    dungeonSelectOpen ||
    eventOpen !== null ||
    Boolean(selectedPlayer);

  // Pause Plaza input while any modal is open, and allow Escape to close modals
  useEffect(() => {
    const anyModal = plazaModalOpen;
    plazaSceneRef.current?.setInputPaused(anyModal);
    if (!anyModal) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setInitialLook(undefined);
        setWardrobeOpen(false);
        setInventoryOpen(false);
        setShopOpen(false);
        setMarketOpen(false);
        setQuestOpen(false);
        setBossLobbyOpen(false);
        setDungeonSelectOpen(false);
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
      netRef.current?.sendAppearance(profile.appearance, profile.nickname, profile.level, computeCombatPower(profile));
    }
  }, [profile, screen]);

  const handleSendChat = (text: string) => {
    if (!profile) return;
    if (wsConnected) {
      netRef.current?.sendChat(text);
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
    plazaSceneRef.current?.playSelfEmote(emote);
    netRef.current?.sendEmote(emote);
  };

  const handleSaveWardrobe = (
    nextAppearance: AvatarAppearance,
    didDye: boolean,
  ) => {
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

  const handleSaveProfile = (nextNickname: string, nextBio: string) => {
    setProfile((prev) => (prev ? { ...prev, nickname: nextNickname, bio: nextBio } : prev));
    audioManager.playCoin();
  };

  const handleBuyItem = (item: ShopItemDef) => {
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
    if (!profile || craftPotion(profile, id, qty) === profile) return { ok: false, msg: '제작할 수 없습니다.' };
    setProfile((prev) => (prev ? craftPotion(prev, id, qty) : prev));
    audioManager.playHeal();
    return { ok: true, msg: `「${POTION_DEFS[id].name}」 ×${qty} 제작 완료!` };
  };

  const handleChangePotionSettings = (patch: Partial<PotionSettings>) => {
    setProfile((prev) =>
      prev ? { ...prev, potionSettings: normalizePotionSettings({ ...prev.potionSettings, ...patch }) } : prev,
    );
  };

  const handleClaimQuest = (questId: string) => {
    const def = getQuestDef(questId);
    if (!def) return;
    // Roll over first (expired quests cannot pay) and use the ref so double invocations cannot both pass
    const claimed = claimQuestEntry(rolloverQuestState(questRef.current), questId);
    if (!claimed) return;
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
    netRef.current?.sendContributeLight(rewards.light);
    audioManager.playCoin();
  };

  const handleEquipItem = (item: EquipmentItem) => {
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

  /** Equip the highest combat-power loadout from equipped + bag (pure search in shared/combatPower.ts). */
  const handleAutoEquip = (): { changed: number; before: number; after: number } => {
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

  const handleBulkDismantle = () => {
    let dismantled = false;
    setProfile((prev) => {
      if (!prev) return prev;
      const toDismantle: EquipmentItem[] = [];
      const keep: EquipmentItem[] = [];
      for (const item of prev.inventory ?? []) {
        if (item.rarity === 'common' || item.rarity === 'uncommon') {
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
    dungeonSceneRef.current?.setAutoDismantleBelowRare(enabled);
    setProfile((prev) => (prev ? { ...prev, autoDismantleBelowRare: enabled } : prev));
  };

  const handleRestoreCode = async (code: string): Promise<{ ok: boolean; msg: string }> => {
    try {
      const host = window.location.hostname || 'localhost';
      const res = await fetch(`http://${host}:2567/api/profile/${encodeURIComponent(code.toUpperCase())}`);
      const data = (await res.json()) as { ok: boolean; profile?: CharacterProfile; error?: string };
      if (!data.ok || !data.profile) return { ok: false, msg: data.error ?? '복구 코드를 찾을 수 없습니다.' };
      setProfile(normalizeSkillLoadout(migratePotionsV1(data.profile)));
      const restoredElapsed = data.profile.lastActiveAt
        ? Math.floor((Date.now() - data.profile.lastActiveAt) / 1000)
        : 0;
      setOfflinePendingSec(restoredElapsed >= OFFLINE_REWARD_MIN_SEC ? restoredElapsed : 0);
      audioManager.playHeal();
      return { ok: true, msg: `✨ ${data.profile.nickname} (Lv.${data.profile.level}) 캐릭터를 복구했습니다!` };
    } catch {
      return { ok: false, msg: '서버에 연결할 수 없습니다.' };
    }
  };

  const handleExitDungeon = async (claimReward: boolean, destination: 'plaza' | 'retry' = 'plaza') => {
    const scene = dungeonSceneRef.current;
    if (!scene) return;
    const summary = scene.getSessionSummary();
    if (settlingDungeonRef.current === summary.runId) return;
    // Keep the run locked through React's effect cleanup, including offline settlement.
    settlingDungeonRef.current = summary.runId;
    scene.setInputLocked(true);
    try {
      if (
        !preview && claimReward &&
        (summary.gold > 0 || summary.exp > 0 || summary.residualLight > 0 ||
          summary.starShards > 0 || summary.enhanceStones > 0 || summary.droppedItems.length > 0 ||
          summary.bossDefeatedCount > 0 || summary.blessingUsedSec > 0)
      ) {
        let grantedGold = summary.gold;
        let grantedExp = summary.exp;
        let grantedLight = summary.residualLight;
        let grantedShards = summary.starShards;
        let grantedStones = summary.enhanceStones;
        let isDuplicate = false;

        // Server-verified idempotent run settlement (with graceful offline fallback)
        try {
          const host = window.location.hostname || 'localhost';
          if (host !== 'localhost' && host !== '127.0.0.1') throw new Error('static');
          const res = await fetch(`http://${host}:2567/api/dungeon/settle`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              runId: summary.runId,
              zoneId: summary.zoneId,
              recoveryCode: profile?.recoveryCode,
              gold: summary.gold,
              exp: summary.exp,
              residualLight: summary.residualLight,
              starShards: summary.starShards,
              enhanceStones: summary.enhanceStones,
              elapsedSec: summary.elapsedSec,
            }),
          });
          if (res.ok) {
            const data = (await res.json()) as {
              ok: boolean;
              duplicate?: boolean;
              grantedGold?: number;
              grantedExp?: number;
              grantedLight?: number;
              grantedShards?: number;
              grantedStones?: number;
            };
            if (data.duplicate) {
              isDuplicate = true;
            } else if (data.ok) {
              grantedGold = data.grantedGold ?? grantedGold;
              grantedExp = data.grantedExp ?? grantedExp;
              grantedLight = data.grantedLight ?? grantedLight;
              grantedShards = data.grantedShards ?? grantedShards;
              grantedStones = data.grantedStones ?? grantedStones;
            }
          }
        } catch {
          // Offline fallback uses local summary
        }

        if (!isDuplicate) {
          const todayKey = getKstDateKey();
          setProfile((prev) => {
            if (!prev) return prev;
            const gained = applyExpGain(prev.level, prev.exp, grantedExp, prev.honorPoints);
            const prevUsed = prev.daylightBlessingDate === todayKey ? (prev.daylightBlessingSecUsed ?? 0) : 0;
            const nextUsed = Math.min(DAYLIGHT_BLESSING_DURATION_SEC, prevUsed + (summary.blessingUsedSec ?? 0));
            const existingInv = prev.inventory ?? [];
            const freeSlots = Math.max(0, BAG_MAX_SLOTS - existingInv.length);
            const keptDrops = summary.droppedItems.slice(0, freeSlots);
            const overflowDrops = summary.droppedItems.slice(freeSlots);
            const overflowConv = dismantleItems(overflowDrops);
            const mergedInv = [...existingInv, ...keptDrops];
            return {
              ...prev,
              level: gained.level,
              exp: gained.exp,
              maxExp: gained.maxExp,
              honorPoints: gained.honorPoints,
              daylightBlessingDate: todayKey,
              daylightBlessingSecUsed: nextUsed,
              bossEpicPityCount: summary.bossEpicPityCount ?? prev.bossEpicPityCount ?? 0,
              lastActiveAt: Date.now(),
              gold: Math.max(0, prev.gold + grantedGold + overflowConv.gold),
              residualLight: prev.residualLight + grantedLight,
              starShards: prev.starShards + grantedShards,
              enhanceStones: (prev.enhanceStones ?? 0) + grantedStones + overflowConv.stones,
              inventory: mergedInv,
            };
          });
          setWorldLight((w) => w + grantedLight);
          netRef.current?.sendContributeLight(grantedLight);
          reportQuest('dungeon_clear', summary.bossDefeatedCount);
        }
      }
      setDungeonHud(null);
      if (destination === 'retry') setDungeonRunId((n) => n + 1);
      else {
        setPreview(null);
        setScreen('plaza');
      }
    } catch (error) {
      settlingDungeonRef.current = null;
      scene.setInputLocked(false);
      throw error;
    }
  };

  const handleExitBossRaid = (claimReward: boolean) => {
    if (claimReward && bossHud?.status === 'victory' && bossHud.reward && profile) {
      const r = bossHud.reward;
      const clearSec = bossHud.clearTimeSec ?? Number(bossHud.elapsedSec.toFixed(1));
      // Re-runs are for the record only, so a slower clear must not overwrite your best time.
      const bestSec = Math.min(clearSec, ...raidLeaderboard.filter((x) => x.isSelf).map((x) => x.clearTimeSec));
      const nextBoard = [
        ...raidLeaderboard.filter((e) => !e.isSelf),
        {
          nickname: profile.nickname,
          className: STARTER_CLASSES[profile.classId].name,
          clearTimeSec: bestSec,
          isSelf: true,
        },
      ]
        .sort((a, b) => a.clearTimeSec - b.clearTimeSec)
        .slice(0, 5);
      setRaidLeaderboard(nextBoard);
      localStorage.setItem(STORAGE_RAID_RANK_KEY, JSON.stringify(nextBoard));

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

  const handleToggleBookmark = (target: PlazaPlayerSnapshot) => {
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
  };

  const handleProposeOath = (target: PlazaPlayerSnapshot) => {
    setProfile((prev) => {
      if (!prev) return prev;
      audioManager.playHeal();
      return {
        ...prev,
        oathPartner: { id: target.id, nickname: target.nickname, date: new Date().toISOString().slice(0, 10) },
      };
    });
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
    setProfile((prev) => {
      if (!prev) return prev;
      const next = Array.from(new Set([...(prev.blockedIds ?? []), target.id]));
      return { ...prev, blockedIds: next };
    });
  };

  const handleUnblockPlayer = (id: string) => {
    setProfile((prev) => {
      if (!prev) return prev;
      return { ...prev, blockedIds: (prev.blockedIds ?? []).filter((b) => b !== id) };
    });
  };

  const handleBuyMarketListing = (listingId: string): { ok: boolean; msg: string } => {
    const target = marketListings.find((l) => l.id === listingId);
    if (!target || !profile) return { ok: false, msg: '매물을 찾을 수 없습니다.' };
    if (profile.gold < target.price) return { ok: false, msg: '골드가 부족합니다.' };
    if (target.kind === 'equipment' && (profile.inventory?.length ?? 0) >= BAG_MAX_SLOTS) {
      return { ok: false, msg: '가방이 가득 차서 구매할 수 없습니다.' };
    }
    setMarketListings((prev) => prev.filter((l) => l.id !== listingId));
    setProfile((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        gold: prev.gold - target.price,
        enhanceStones: (prev.enhanceStones ?? 0) + (target.kind === 'stones' ? (target.amount ?? 1) : 0),
        starShards: prev.starShards + (target.kind === 'shards' ? (target.amount ?? 1) : 0),
        inventory: target.equipment ? [...(prev.inventory ?? []), target.equipment] : prev.inventory,
      };
    });
    audioManager.playCoin();
    return { ok: true, msg: `거래소에서 「${target.itemName}」을(를) 구매했습니다!` };
  };

  const handleSellEquipment = (item: EquipmentItem): { ok: boolean; msg: string } => {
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
        className={`relative overflow-hidden bg-[#1E2944] ${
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
            currentChannel={currentChannel}
            wsConnected={wsConnected}
            sunsetActive={sunsetActive}
            bgmOn={bgmOn}
            chats={chats}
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
              setPreview(masterPreview(profile));
              setSelectedZoneId('zone5_iris');
              setPhotoMode(false);
              setScreen('dungeon');
            }}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenPhotoMode={() => {
              setPhotoMode(true);
              plazaSceneRef.current?.setZoom(1.25);
            }}
            onEnterDungeon={() => setDungeonSelectOpen(true)}
            onOpenBossRaid={() => setBossLobbyOpen(true)}
            onTriggerSunset={() => plazaSceneRef.current?.triggerGiantHandSunset()}
            onToggleBgm={() => setBgmOn(audioManager.toggleBgm())}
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
            profile={preview ?? profile}
            hud={dungeonHud}
            hidden={combatUiHidden}
            onBasicAttack={() => dungeonSceneRef.current?.triggerBasicAttack()}
            onSkill={(idx) => dungeonSceneRef.current?.triggerSkill(idx)}
            onDash={() => dungeonSceneRef.current?.triggerDash()}
            onPotion={() => dungeonSceneRef.current?.triggerPotion()}
            onMpPotion={() => dungeonSceneRef.current?.triggerMpPotion()}
            onToggleAuto={() => dungeonSceneRef.current?.toggleAutoHunt()}
            onToggleSpeed={() => dungeonSceneRef.current?.toggleSpeed()}
            onTogglePause={() => dungeonSceneRef.current?.togglePause()}
            onExitPlaza={handleExitDungeon}
            onRetry={() => void handleExitDungeon(true, 'retry')}
            onSetPartySize={(n) => dungeonSceneRef.current?.setPartySize(n)}
            onSendPartyChat={(txt) => dungeonSceneRef.current?.sendPartyChat(txt, 0)}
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
            onRetry={() => setDungeonRunId((n) => n + 1)}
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
          onSelectAndEnter={(zoneId) => {
            setSelectedZoneId(zoneId);
            setDungeonSelectOpen(false);
            setPhotoMode(false);
            setScreen('dungeon');
          }}
          onClose={() => setDungeonSelectOpen(false)}
        />
      )}

      {bossLobbyOpen && (
        <div className="fixed inset-0 z-50 bg-[#121420]/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="fantasy-panel w-full max-w-lg p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#D4BA8B] pb-2.5">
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
                      active ? 'bg-[#1E2944] text-white border-[#FACC15]' : 'bg-[#FFFDF7] border-[#D4BA8B] text-[#241C15]'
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

            <div className="bg-[#FFFDF7] border border-[#D4BA8B] rounded p-3 text-xs text-[#4A3D2F] space-y-1">
              <div>• <strong>보스 보상</strong>: 확정 희귀~영웅 장비 + 500G + 강화석 10개 + 칭호 <strong>「{BOSS_ROSTER[selectedBossId].rewardTitle}」</strong></div>
              {!canClaimWeeklyReward(profile.raidRewardWeeks?.[selectedBossId]) && (
                <div className="font-black text-[#C2410C]">이번 주 보상은 받았습니다. 월요일 0시(KST)까지는 기록 도전만 가능합니다.</div>
              )}
            </div>

            <label className="flex items-center justify-between bg-[#F6EEDC] border-2 border-[#C9963B] rounded p-3 cursor-pointer">
              <div>
                <div className="text-xs font-black text-[#1E2944]">동료 치유사 세라와 함께 입장 (AI 지원)</div>
                <div className="text-[11px] text-[#6E6254]">7초마다 체력을 회복해 주며, 솔로 도전 시 해제할 수 있습니다.</div>
              </div>
              <input
                type="checkbox"
                checked={useAiCompanion}
                onChange={(e) => setUseAiCompanion(e.target.checked)}
                className="w-5 h-5 accent-[#C9963B]"
              />
            </label>

            <div className="bg-[#FFFDF7] border border-[#D4BA8B] rounded p-3">
              <div className="text-xs font-black text-[#1E2944] mb-1.5">🏆 주간 타임어택 랭킹 TOP 5</div>
              <div className="space-y-1">
                {raidLeaderboard.slice(0, 5).map((r, i) => (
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
          onBuyPaper={id => setProfile(prev => prev && buyPaper(prev, id))}
          onCookFood={handleCookFood}
          onBuyFood={(id, qty) => handleMeal('buy', id, qty)}
        />
      )}

      {marketOpen && (
        <MarketLifeModal
          profile={profile}
          listings={marketListings}
          onClose={() => setMarketOpen(false)}
          onBuyListing={handleBuyMarketListing}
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

      {questOpen && (        <QuestModal
          worldLight={worldLight}
          questState={questProgress}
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

      {profileOpen && (
        <ProfileEditModal profile={profile} onClose={() => setProfileOpen(false)} onSave={handleSaveProfile} />
      )}

      {mailOpen && (
        <PostOffice profile={profile} compose={atPostbox} save={setProfile}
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
          onChangeChannel={(ch) => {
            setCurrentChannel(ch);
            setChats((prev) => [
              ...prev.slice(-39),
              {
                id: `ch_${Date.now()}`,
                senderId: 'system',
                senderName: '안내',
                senderClass: 'knight',
                text: `솔라리스 중앙 광장 CH.${ch}(으)로 이동했습니다.`,
                timestamp: Date.now(),
                system: true,
              },
            ]);
          }}
          onClose={() => setServerOpen(false)}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          bgmOn={bgmOn}
          sfxOn={sfxOn}
          potionSettings={normalizePotionSettings(profile.potionSettings)}
          onChangePotionSettings={handleChangePotionSettings}
          recoveryCode={profile.recoveryCode}
          onToggleBgm={() => setBgmOn(audioManager.toggleBgm())}
          onToggleSfx={() => setSfxOn(audioManager.toggleSfx())}
          onRestoreCode={handleRestoreCode}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {selectedPlayer && (
        <PlayerProfileModal
          target={selectedPlayer}
          myCombatPower={computeCombatPower(profile)}
          isBookmarked={(profile.bookmarkedOcs ?? []).some((b) => b.id === selectedPlayer.id)}
          isOathPartner={profile.oathPartner?.id === selectedPlayer.id}
          onClose={() => setSelectedPlayer(null)}
          onToggleBookmark={handleToggleBookmark}
          onProposeOath={handleProposeOath}
          onWhisper={handleWhisper}
          onBlock={handleBlockPlayer}
        />
      )}
    </div>
  );
}
export default App;

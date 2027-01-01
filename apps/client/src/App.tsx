import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as PIXI from 'pixi.js';
import {
  plateDish, BAG_MAX_SLOTS, adjustPotionStock, normalizePotionSettings, computeCombatPower, WELCOME_MAIL, canClaimWeeklyReward, claimQuestEntry, getQuestDef,
  parseQuestState, rolloverQuestState, addTimeAway, claimRaidReward, payQuest, pendingOfflineReward, DUNGEON_ZONES, FIELD_MAPS, HUNTING_REFUSAL,
  PRODUCE_PRICES, isAllowedWhileHunting, isPlazaChannel, buyPaper, MAX_OWNED_PETS, PET_BOND_MAX_LEVEL, PET_FULLNESS_INITIAL, PET_GATHER_FULLNESS_COST, PET_SPECIES, PET_TIMID_METRES_PER_BOND, pickPetTemperament, strokePetState, walkPetState, adoptServerPet, applyPetUpdate, drainPetFullness, feedPetState, ownedPetFoods, petFoodOf, petFoodSpendPatch, type OwnedPet, STARTER_CLASSES, createStarterProfile, starterAccessory, applyClassReselect, needsLocalClassReselect,
  type AvatarAppearance, type BossId, type CharacterProfile, type ChatMessage, type EmoteId,
  type EquipSlot, type FieldMapDef, type GatherNodeState, type MineDropItem, type InnRefusal, type LifeSkillId, type PlazaPlayerSnapshot, type GameAction, type StarterClassId,
} from '@moratorium/shared';
import type { MiningHudSnapshot } from './game/mineController';
import type { FishingHudSnapshot } from './game/fishingController';
import { isPlaza25DRequested } from './game/plazaFeatureFlag';
import type { GatherEvent, GatherRewardCredit, LightingMode, PlazaSceneController, PlazaSceneOptions, WildPetEvent } from './game/plazaSceneTypes';
import type { WildPetHud } from './game/wildPetController';
import type { TownAction } from './game/plazaTownLayout';
import { DungeonScene } from './game/DungeonScene';
import type { HuntScene } from './game/huntScene';
import { HuntSession } from './hunt/huntSession';
import { HuntRefusal } from './components/HuntStatus';
import { connectArt } from './game/customArt';
import { BossRaidScene, type BossRaidHudSnapshot } from './game/BossRaidScene';
import { PracticeScene, type PracticeHudSnapshot } from './game/PracticeScene';
import type { Practice3DScene, PracticeSceneController } from './game/Practice3DScene';
import { messageOf, RequestError } from './network/api';
import type { FarmOutcome, OnlineStart } from './network/online';
import type { FarmActionBody, FarmActionName } from './game/farmTypes';
import { PlazaNetworkClient } from './network/plazaClient';
import type { SaveStatus } from './network/saveQueue';
import { audioManager } from './game/audioManager';
import { TitleCreateScreen } from './components/TitleCreateScreen';
import { ClassReselectModal } from './components/ClassReselectModal';
import { PlazaHUD, licenseSkillOfPlace } from './components/PlazaHUD';
import { RestaurantModal } from './components/RestaurantModal';
import { RanchCheeseModal } from './components/RanchCheeseModal';
import { RanchKeeperModal } from './components/RanchKeeperModal';
import { RanchPetOverlay, type PetOverlayState } from './components/RanchPetOverlay';
import { PetModal, type PetFeedShown } from './components/PetModal';
import { InnModal, type InnState } from './components/InnModal';
import { DungeonHUD } from './components/DungeonHUD';
import { DungeonSelectModal } from './components/DungeonSelectModal';
import { BossRaidHUD } from './components/BossRaidHUD';
import { RaidHUD } from './components/RaidHUD';
import { PracticeHUD } from './components/PracticeHUD';
import { WardrobeModal } from './components/WardrobeModal';
import { InventoryModal } from './components/InventoryModal';
import { ShopCraftModal } from './components/ShopCraftModal';
import { QuestModal } from './components/QuestModal';
import { LifeLicenseModal } from './components/LifeLicenseModal';
import { NpcDialog, type NpcTalk } from './components/NpcDialog';
import { NPC_VOICES } from './config/npcVoices';
import { SkillModal } from './components/SkillModal';
import { PlayerProfileModal } from './components/PlayerProfileModal';
import { EventModal } from './components/EventModal';
import { PLAZA_EVENTS, type PlazaEventId } from './components/plazaEvents';
import { canAdvanceClass } from './components/AdvancementCard';
import { SellGearModal } from './components/SellGearModal';
import { useRaidRanking } from './raidRanking';
import { PhotoModeOverlay } from './components/PhotoModeOverlay';
import { SettingsModal } from './components/SettingsModal';
import { MyInfoModal } from './components/MyInfoModal';
import { ProfileEditModal } from './components/ProfileEditModal';
import { PostOffice } from './components/PostOffice';
import { MegaphoneBand } from './components/MegaphoneBand';
import { MegaphoneModal } from './components/MegaphoneModal';
import { NoticeModal } from './components/NoticeModal';
import { ServerModal } from './components/ServerModal';
import { OnlineStatus } from './components/OnlineStatus';
import { BossLobby } from './components/BossLobby';
import { LoadingScreen } from './components/LoadingScreen';
import { FpsMeter } from './components/FpsMeter';
import { storedShowFps, storeShowFps } from './game/frameRate';
import { graphicsPreset, storeQuality, storedQuality, type GraphicsQuality } from './game/graphicsQuality';
import type { GameCore, ScreenMode } from './app/core';
import { useCombatUiHidden } from './app/useCombatUiHidden';
import { useGameScenes } from './app/useGameScenes';
import { useHunting } from './app/useHunting';
import { raidPeople, useRaid, type RaidRun } from './app/useRaid';
import { MANUAL_DUNGEON_NAME, WEEKLY_BOSS_RAID_OPEN } from './config/features';
import { useRanch } from './app/useRanch';
import { usePlazaPlace } from './app/usePlazaPlace';
import { STORAGE_PROFILE_KEY, STORAGE_QUESTS_KEY, STORAGE_WORLD_LIGHT_KEY, loadProfile, masterPreview } from './app/localSave';
import { testProfile } from './app/testProfile';
import { useCharacterActions } from './app/useCharacterActions';
import { staysOnMove, useChatLog } from './app/useChatLog';
import { useMegaphone } from './app/useMegaphone';
import { useNotices } from './app/useNotices';
import { useLifeSkills } from './app/useLifeSkills';
import { usePlayerRelations } from './app/usePlayerRelations';
import { useQuestLog } from './app/useQuestLog';
import { useSkillBook } from './app/useSkillBook';
import { useStage } from './app/useStage';
import { WindowScope, WindowStackProvider, useWindowStack } from './components/windowStack';
import { usePlazaMenuHotkeys, type MenuOpeners } from './components/windowHotkeys';

const NPC_ACTION_LABEL: Record<string, string> = {
  quest: '의뢰 보기',
  enhance: '장비 강화',
  shop: '상점 열기',
  wardrobe: '옷장 열기',
  market: '거래하기',
  mail: '우편 확인',
  bossRaid: MANUAL_DUNGEON_NAME,
  inn: '방 빌리기',
  ranch: '목장 일 보기',
};

const STORAGE_CHANNEL_KEY = 'moratorium_channel';

function getPracticeParam(): StarterClassId | null {
  if (typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get('practice')?.toLowerCase();
  if (raw === 'witch' || raw === 'mage' || raw === '1') return 'mage';
  if (raw === 'cupid' || raw === 'archer' || raw === '2') return 'archer';
  if (raw === 'priest' || raw === 'healer' || raw === '3') return 'healer';
  if (raw === 'knight' || raw === '4') return 'knight';
  return null;
}

const createPracticeProfile = (classId: StarterClassId): CharacterProfile => masterPreview(testProfile(classId));

interface AppProps {
  /** Set when playing on the private server; without it the game is the solo demo kept in this browser. */
  online?: OnlineStart;
}

/** The game, inside the one window stack every plaza window registers with. */
export function App(props: AppProps) {
  return (
    <WindowStackProvider>
      <GameApp {...props} />
    </WindowStackProvider>
  );
}

function GameApp({ online }: AppProps) {
  const session = online?.session;
  const [savedProfile, setSavedProfile] = useState<CharacterProfile | null>(() => {
    const saved = online ? null : loadProfile();
    return saved && addTimeAway(saved, saved.lastActiveAt ? (Date.now() - saved.lastActiveAt) / 1000 : 0);
  });
  const [profile, showProfile] = useState<CharacterProfile | null>(() => (online ? addTimeAway(online.profile, online.offlineSec) : savedProfile));
  // The character as it is right now. A hunt earns and spends outside of rendering, so every change counts at once
  // and is drawn afterwards.
  const profileRef = useRef(profile);
  const setProfile = useCallback((change: React.SetStateAction<CharacterProfile | null>) => {
    const next = typeof change === 'function' ? change(profileRef.current) : change;
    profileRef.current = next;
    showProfile(next);
  }, []);
  /** Does one of the shared character actions; false when it was not possible and nothing changed. */
  const act = (action: (p: CharacterProfile) => CharacterProfile | null): boolean => {
    const next = profileRef.current && action(profileRef.current);
    if (next) setProfile(next);
    return Boolean(next);
  };
  const [practiceClass] = useState<StarterClassId | null>(() => (online ? null : getPracticeParam()));
  const [practiceProfile, setPracticeProfile] = useState<CharacterProfile | null>(() =>
    practiceClass ? createPracticeProfile(practiceClass) : null,
  );
  const [practiceHud, setPracticeHud] = useState<PracticeHudSnapshot | null>(null);
  const [screen, setScreen] = useState<ScreenMode>(() => (online ? 'plaza' : practiceClass ? 'practice' : 'title'));
  /** Solo demo: the free class choice of an old save is open on the title screen. */
  const [localReselect, setLocalReselect] = useState(false);
  const [worldLight, setWorldLight] = useState<number>(() => {
    const raw = online ? null : localStorage.getItem(STORAGE_WORLD_LIGHT_KEY);
    return raw ? Number(raw) || 6240 : 6240;
  });
  // Kept in this order: everything below uses the notices and the quest list.
  const { chats, setChats, addNotice } = useChatLog(online?.notices);
  const megaphone = useMegaphone();
  const board = useNotices(session);
  const { questNow, questProgress, setQuestProgress, questRef, reportQuest, claimableQuests } = useQuestLog(online, profile?.id || 'local', !!profile?.pets?.length);

  // Modals & UI state
  const windows = useWindowStack();
  /** Opens a window, or only brings it to the front when it is open already (it keeps its place and state). */
  const showWindow = (id: string, open: () => void) => {
    if (windows.isOpen(id)) windows.focus(id);
    else open();
  };
  const [initialLook, setInitialLook] = useState<{ slot: EquipSlot; appearance: AvatarAppearance }>();
  // Every plaza window has its own open state, so any of them can be open at once (components/windowStack.tsx).
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  /** Counts "look at this in the wardrobe" requests, so an open wardrobe starts over with the new look. */
  const [lookSeq, setLookSeq] = useState(0);
  const [bagOpen, setBagOpen] = useState(false);
  const [enhanceOpen, setEnhanceOpen] = useState(false);
  const [restaurantOpen, setRestaurantOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [craftOpen, setCraftOpen] = useState(false);
  const [marketOpen, setMarketOpen] = useState(false);
  const [questOpen, setQuestOpen] = useState(false);
  /** 생활 면허첩: the licence it opens on, or null when closed (docs/31). */
  const [licenseOpen, setLicenseOpen] = useState<LifeSkillId | null>(null);
  const [npcTalk, setNpcTalk] = useState<(NpcTalk & { action: string }) | null>(null);
  const [skillOpen, setSkillOpen] = useState(false);
  const [eventOpen, setEventOpen] = useState<PlazaEventId | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  /** 펫 (docs/40-pets.md), and the taming prompt and rubbing step of a field with wild pets. */
  const [petOpen, setPetOpen] = useState(false);
  const [wildPetHud, setWildPetHud] = useState<WildPetHud | null>(null);
  const [petStrokeHud, setPetStrokeHud] = useState<PetOverlayState | null>(null);
  /** The edit window stands in for the card; closing it goes back to the card. */
  const [profileEditing, setProfileEditing] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [megaphoneOpen, setMegaphoneOpen] = useState(false);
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
  const offlineReward = profile && pendingOfflineReward(profile);
  const [bossLobbyOpen, setBossLobbyOpen] = useState(false);
  const [dungeonSelectOpen, setDungeonSelectOpen] = useState(false);
  const [raidSelectOpen, setRaidSelectOpen] = useState(false);
  /** Set at once, before anything is drawn, so nothing forbidden slips in between. */
  const huntRef = useRef<HuntSession | null>(null);
  const raidRef = useRef<RaidRun | null>(null);
  const [refusal, setRefusal] = useState<{ text: string } | null>(null);
  /** Whether `action` is possible right now, by the table in shared/huntPolicy.ts. Says so when it is not. */
  const mayDo = useCallback((action: GameAction): boolean => {
    if ((!huntRef.current && !raidRef.current) || isAllowedWhileHunting(action)) return true;
    setRefusal({ text: HUNTING_REFUSAL });
    return false;
  }, []);
  const core: GameCore = { session, profile, profileRef, setProfile, act, mayDo, addNotice, reportQuest };
  const { newSkills, skillModalNewIds, markSkillsSeen, handleEquipSkill, handleEquipAutoSkill } = useSkillBook(core, setChats);
  const { handleMiningLoot, handleLifeExp } = useLifeSkills(core);
  const {
    handleBuyItem, handleBuyPotion, handleCraftPotion, handleChangePotionSettings, handleEquipItem, handleAutoEquip, handleUnequipSlot, handleEnhanceItem,
    handleDismantleItem, handleBulkDismantle, handleToggleAutoDismantle, handleSellEquipment, handleGatherMaterials, handleMeal, handleCookFood,
    handleSaveWardrobe, handleClaimAttendance, handleClaimOfflineReward, handleClaimWelcomeMail, handleAdvanceClass,
  } = useCharacterActions(core);
  const { handleToggleBookmark, handleWhisper, handleBlockPlayer, handleUnblockPlayer } = usePlayerRelations(core, setChats);
  const [selectedBossId, setSelectedBossId] = useState<BossId>('rubric');
  const [useAiCompanion, setUseAiCompanion] = useState(true);
  const [photoMode, setPhotoMode] = useState(false);
  const [sunsetActive, setSunsetActive] = useState(false);
  const [showFps, setShowFps] = useState(storedShowFps);
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>(storedQuality);
  const [sfxOn, setSfxOn] = useState(() => audioManager.isSfxEnabled());
  const [wsConnected, setWsConnected] = useState(false);
  const [onlineCount, setOnlineCount] = useState(1);
  const [raidRunId, setRaidRunId] = useState(0);
  const [bossHud, setBossHud] = useState<BossRaidHudSnapshot | null>(null);
  const [raidLeaderboard, recordClear] = useRaidRanking(session, selectedBossId, bossLobbyOpen || screen === 'boss', addNotice);

  // Imperative PixiJS v8 refs (zero @pixi/react overhead)
  const outerShellRef = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const stageFrameRef = useRef<HTMLDivElement | null>(null);
  const pixiAppRef = useRef<PIXI.Application | null>(null);
  const plazaSceneRef = useRef<PlazaSceneController | null>(null);
  /** The last mine or lumber yard nodes the server told, for a scene that is built after the message came. */
  const gatherSyncRef = useRef<{ fieldId: string; nodes: GatherNodeState[] } | null>(null);
  /** Gather events that came after that sync while the scene could not show them yet, in order. */
  const gatherPendingRef = useRef<GatherEvent[]>([]);
  /** Credits a won gather reward (loot + licence EXP); always the latest render's handlers. */
  const gatherRewardRef = useRef<((fieldId: string, reward: { drops: readonly MineDropItem[]; lifeExp: number }) => GatherRewardCredit[]) | null>(null);
  gatherRewardRef.current = (fieldId, reward) => {
    handleLifeExp((FIELD_MAPS as Record<string, FieldMapDef | undefined>)[fieldId]?.mining?.activity ?? 'mining', reward.lifeExp);
    return reward.drops.map((d) => handleMiningLoot({ kind: d.kind, materialId: d.materialId, name: d.name, color: d.color, amount: d.amount }));
  };
  const deliverGatherEvent = (ev: GatherEvent) => {
    const scene = plazaSceneRef.current;
    const shown = ev.type === 'spawn' ? scene?.applyGatherNodeSpawn?.(ev.fieldId, ev.node)
      : ev.type === 'hit' ? scene?.applyGatherNodeHit?.(ev.fieldId, ev.hit)
        : scene?.applyGatherNodeBreak?.(ev.fieldId, ev.info);
    if (shown) return;
    gatherPendingRef.current.push(ev);
    // Long gone events never matter: a node dies after a few hits, so only the newest are worth keeping.
    if (gatherPendingRef.current.length > 300) gatherPendingRef.current.splice(0, gatherPendingRef.current.length - 300);
  };
  /** Wild-pet messages a scene could not show yet (it is still being built), for the scene of that field. */
  const wildPetPendingRef = useRef<WildPetEvent[]>([]);
  const keepPet = (pet: OwnedPet) => setProfile((prev) => {
    const pets = prev?.pets ?? [];
    if (!prev || pets.length >= MAX_OWNED_PETS || pets.some((p) => p.id === pet.id)) return prev;
    return { ...prev, pets: [...pets, pet] };
  });
  const updatePet = (pets: readonly OwnedPet[] = [], pet: OwnedPet | null) =>
    pets.map((cur) => applyPetUpdate(cur, pet) ?? cur);
  const handleFollowPet = async (petId: string) => {
    const roster = session ? await session.followPet(petId) : null;
    setProfile((prev) => {
      const active = prev?.pets?.find((p) => p.id === petId);
      if (!prev || !active) return prev;
      if (roster) {
        // Apply the server order only to pets still present. A later release or tame wins.
        const current = prev.pets ?? [];
        if (current.some((p) => p.rev > (roster.find((it) => it.id === p.id)?.rev ?? -1))) return prev;
        return { ...prev, pets: roster.filter((p) => current.some((it) => it.id === p.id)) };
      }
      const rest = (prev.pets ?? []).filter((p) => p.id !== petId).sort((a, b) => a.tamedAt - b.tamedAt);
      return { ...prev, pets: [active, ...rest] };
    });
  };
  const deliverWildPet = (ev: WildPetEvent) => {
    if (ev.type === 'tame_ok') {
      // Kept whether or not the field is still open: the server stored it.
      keepPet(ev.pet);
      setPetOpen(true);
    }
    const shown = plazaSceneRef.current?.applyWildPetEvent?.(ev) ?? false;
    if (shown || ev.type === 'refused' || ev.type === 'tame_ok') return;
    const pending = wildPetPendingRef.current;
    // A full sync is a new starting point for its field.
    wildPetPendingRef.current = ev.type === 'sync' ? pending.filter((e) => 'fieldId' in e && e.fieldId !== ev.fieldId) : pending;
    wildPetPendingRef.current.push(ev);
    if (wildPetPendingRef.current.length > 200) wildPetPendingRef.current.splice(0, wildPetPendingRef.current.length - 200);
  };
  /**
   * News of our pet that may come late (pet_sync, a rename or feeding answered): kept only for the pet still kept and
   * not older than ours (applyPetUpdate), so it never brings back a pet let go or undoes a newer change.
   */
  const keepNewerPet = (pet: OwnedPet | null) =>
    setProfile((prev) => {
      return prev ? { ...prev, pets: updatePet(prev.pets, pet) } : prev;
    });
  const handleRenamePet = async (petId: string, name: string) => {
    if (session) return keepNewerPet(await session.renamePet(petId, name));
    setProfile((prev) => (prev ? { ...prev, pets: (prev.pets ?? []).map((p) => (p.id === petId ? { ...p, name } : p)) } : prev));
  };
  /**
   * One food to the pet. Online the server stores it and the page takes the food off its own character, as after a
   * ranch action; the demo does both here by the same shared rules. Throws when it is not possible (full, no food).
   */
  const handleFeedPet = async (petId: string, foodId: string): Promise<PetFeedShown> => {
    const food = petFoodOf(foodId);
    if (!food) throw new Error('알 수 없는 먹이예요.');
    let shown: PetFeedShown;
    if (session) {
      const r = await session.feedPet(petId, foodId);
      setProfile((prev) => {
        if (!prev) return prev;
        return { ...prev, ...(petFoodSpendPatch(prev, food) ?? {}), pets: updatePet(prev.pets, r.pet) };
      });
      // A repeat of a feeding whose pet was let go since: the food went to it, but there is nobody to cheer.
      if (!r.pet) throw new Error('이 펫은 이미 곁에 없어요.');
      shown = { gained: r.gained, bondGained: r.bondGained, leveledUp: r.leveledUp, bondLevel: r.pet.bondLevel };
    } else {
      const prev = profileRef.current;
      const pet = prev?.pets?.find((p) => p.id === petId);
      if (!prev || !pet) throw new Error('이 펫은 이미 곁에 없어요.');
      const patch = petFoodSpendPatch(prev, food);
      if (!patch) throw new Error('선택한 먹이가 없어요.');
      const out = feedPetState(pet, foodId, Date.now());
      if (!out) throw new Error('펫이 이미 배불러요.');
      setProfile({ ...prev, ...patch, pets: updatePet(prev.pets, out.pet) });
      shown = { gained: out.gained, bondGained: out.bondGained, leveledUp: out.leveledUp, bondLevel: out.pet.bondLevel };
    }
    if (profileRef.current?.pets?.[0]?.id === petId) plazaSceneRef.current?.playPetFed?.(profileRef.current.id);
    reportQuest('petMeal');
    return shown;
  };
  /** Our pet was rubbed to the end; the server says whether it counts (once every two hours). */
  const handleStrokePet = async (petId: string) => {
    try {
      let out: { pet: OwnedPet; bondGained: number; leveledUp: boolean } | null;
      if (session) out = await session.strokePet(petId);
      else {
        const pet = profileRef.current?.pets?.find((p) => p.id === petId);
        out = pet ? strokePetState(pet, Date.now()) : null;
      }
      if (!out) return;
      const { pet, bondGained, leveledUp } = out;
      const wasTop = profileRef.current?.pets?.find((p) => p.id === petId)?.bondLevel === PET_BOND_MAX_LEVEL;
      reportQuest('stroke');
      keepNewerPet(pet);
      if (profileRef.current) plazaSceneRef.current?.playPetFed?.(profileRef.current.id, true);
      addNotice(`${pet.name} 쓰다듬기 완료!${wasTop ? '' : ` 친밀도 +${bondGained}`}${leveledUp ? ` · 레벨 업! Lv.${pet.bondLevel}` : ''}`);
    } catch (err) {
      addNotice(messageOf(err));
    }
  };
  /** The demo's timid pets, by id: metres walked that are not worth an EXP yet (online the server counts). */
  const demoWalkRef = useRef<Record<string, number>>({});
  const walkDemoPet = (metres: number) => {
    const pet = profileRef.current?.pets?.[0];
    if (pet?.temperament !== 'timid') return;
    const total = (demoWalkRef.current[pet.id] ?? 0) + metres;
    const gained = total >= PET_TIMID_METRES_PER_BOND;
    demoWalkRef.current[pet.id] = gained ? total - PET_TIMID_METRES_PER_BOND : total;
    if (gained) setProfile((prev) => (prev?.pets ? { ...prev, pets: prev.pets.map((p) => (p.id === pet.id ? walkPetState(p, 1) : p)) } : prev));
  };
  /** The demo's pet landed a headbutt while gathering (online the server counts it). */
  const drainDemoPet = () =>
    setProfile((prev) => {
      const pet = prev?.pets?.[0];
      return prev && pet ? { ...prev, pets: [drainPetFullness(pet, PET_GATHER_FULLNESS_COST, Date.now()), ...(prev.pets ?? []).slice(1)] } : prev;
    });
  const handleReleasePet = async (petId: string) => {
    if (session) await session.releasePet(petId);
    setProfile((prev) => (prev ? { ...prev, pets: (prev.pets ?? []).filter((p) => p.id !== petId) } : prev));
  };
  const dungeonSceneRef = useRef<HuntScene | null>(null);
  const bossSceneRef = useRef<BossRaidScene | null>(null);
  const practiceSceneRef = useRef<PracticeSceneController | null>(null);
  const raidSceneRef = useRef<Practice3DScene | null>(null);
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

  const hunting = useHunting(core, {
    huntRef, netRef, dungeonSceneRef, saveStatus: saveStatus[0], dungeonSelectOpen, setDungeonSelectOpen, setScreen, setPhotoMode, setRefusal,
    gainLight: (amount) => {
      setWorldLight((w) => w + amount);
      contributeLight(amount);
    },
  });
  const { hunt, preview, dungeonHud, mayStartHunt, startDungeon, handleEnterDungeon, handleEndHunt, inFight } = hunting;
  const raid = useRaid(core, {
    raidRef, netRef, raidSceneRef, saveStatus: saveStatus[0], windowOpen: raidSelectOpen, setWindowOpen: setRaidSelectOpen, mayStartHunt, setScreen, setPhotoMode, setChats,
    gainLight: (amount) => {
      setWorldLight((w) => w + amount);
      contributeLight(amount);
    },
  });
  const matchingOf = (manual: boolean) => (manual ? raid.matching : hunting.matching);
  /** What took the boss raid's place: the button and 기사단장 발렌. */
  const openManualDungeon = () =>
    WEEKLY_BOSS_RAID_OPEN
      ? showWindow('bossLobby', () => setBossLobbyOpen(true))
      : mayStartHunt() && showWindow('raidSelect', () => setRaidSelectOpen(true));
  const combatUiHidden = useCombatUiHidden(screen, dungeonHud, dungeonSceneRef);

  // The inn (docs/19-inn-and-rooms.md)
  const [innOpen, setInnOpen] = useState(false);
  const [inn, setInn] = useState<InnState | null>(null);
  const [innRefusal, setInnRefusal] = useState<InnRefusal | null>(null);
  const place = usePlazaPlace(core, { netRef, plazaSceneRef, plazaReadyRef, setChats, setInnOpen, setSelectedPlayer, setPhotoMode });
  const { innRoom, activeFieldId } = place;

  const ranch = useRanch(core, { activeFieldId, netRef, plazaSceneRef, handleLifeExp });

  /** After a farm write on the private server: the server's character replaces the local one (letters stay local). */
  const applyFarmOutcome = (r: FarmOutcome) => {
    setProfile((prev) => (prev ? { ...prev, ...r.profile, letters: prev.letters } : prev));
    if (r.quests) setQuestProgress(parseQuestState(r.quests,questNow()));
  };

  const viewportMetrics = useStage(screen, { outerShellRef, stageFrameRef }, (width, height) => {
    plazaSceneRef.current?.resize(width, height);
    practiceSceneRef.current?.resize(width, height);
    raidSceneRef.current?.resize(width, height);
    dungeonSceneRef.current?.resize?.(width, height);
    const app = pixiAppRef.current;
    if (!app?.renderer) return;
    app.renderer.resolution = Math.min(window.devicePixelRatio || 1, graphicsPreset().maxPixelRatio);
    app.renderer.resize(width, height);
    app.stage.hitArea = app.screen;
  });

  const handleChangeGraphicsQuality = useCallback((q: GraphicsQuality) => {
    storeQuality(q);
    if (screen === 'plaza') {
      const pos = plazaSceneRef.current?.getSelfWirePosition?.();
      if (pos) place.serverSelfRef.current = pos;
    }
    setGraphicsQuality(q);
  }, [screen, place.serverSelfRef]);

  // Keep progress: on the private server through the save queue, in the solo demo in this browser only
  useEffect(() => {
    if (session) {
      if (profile) session.save(profile, questProgress);
      return;
    }
    try {
      if (profile) localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify({ ...profile, lastActiveAt: Date.now() }));
      localStorage.setItem(STORAGE_QUESTS_KEY, JSON.stringify(questProgress));
    } catch {
      // storage full / unavailable: the game goes on in memory, and the next change tries again
    }
  }, [session, profile, questProgress]);

  useEffect(() => {
    if (session) return;
    try {
      localStorage.setItem(STORAGE_WORLD_LIGHT_KEY, String(worldLight));
    } catch {
      // storage full / unavailable: only the light setting is not kept
    }
  }, [session, worldLight]);

  // One connection for the plaza and dungeons, so a matched party stays together.
  const wantsConnection = Boolean(session && profile) && (screen === 'plaza' || screen === 'dungeon' || screen === 'raid');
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
      onMatchWait: (info) => matchingOf(info.raid).waitForMatch(info),
      onRoomRefused: (reason, manual) => matchingOf(manual).roomRefused(reason),
      onRooms: (rooms, manual) => matchingOf(manual).setRooms(rooms),
      onRaidStart: raid.start,
      onRaidWorld: raid.hearWorld,
      onRaidResult: (result, runId) => raid.settle(result, runId),
      onRaidLeft: raid.left,
      onRaidOver: raid.over,
      onChannel: (channel, asked, meta) => {
        setCurrentChannel(channel);
        sessionStorage.setItem(STORAGE_CHANNEL_KEY, String(channel));
        // On welcome (asked = false) onPlace already ran and the scene activates itself after init.
        if (asked && !place.innRoomRef.current && meta) {
          place.plazaPlaceSeqRef.current = meta.placeSeq;
          plazaSceneRef.current?.setPlaceSeq(meta.placeSeq);
          if (meta.self) {
            place.serverSelfRef.current = { x: meta.self.x, z: meta.self.y, facing: meta.self.facing };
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
        if (asked && !place.innRoomRef.current) setChats((prev) => prev.filter(staysOnMove));
        if (asked) addNotice(`CH.${channel}(으)로 옮겼어요. 같은 채널 사람만 광장에서 보여요.`);
      },
      onChannels: setChannelCounts,
      onInn: (list, waitMs) => {
        const now = Date.now();
        setInn({ rooms: list.map((r) => ({ ...r, endsAt: now + r.msLeft })), rentAt: waitMs > 0 ? now + waitMs : 0 });
      },
      onInnRefused: setInnRefusal,
      onRanch: ranch.receive,
      onFieldRefused: place.handleFieldRefused,
      onPlace: place.handlePlace,
      onPosCorrect: (correction) => plazaSceneRef.current?.applyServerPosition(correction),
      onGatherSync: (fieldId, nodes) => {
        gatherSyncRef.current = { fieldId, nodes };
        // A full sync is a new starting point: whatever was waiting belongs to the old picture.
        gatherPendingRef.current = [];
        plazaSceneRef.current?.applyGatherSync?.(fieldId, nodes);
      },
      onWildPet: deliverWildPet,
      onPetSync: keepNewerPet,
      // Let in (again): the server's stored pet is the whole truth, including that there is none any more.
      onOwnPets: (pets) =>
        setProfile((prev) => prev ? {
          ...prev, pets: pets.map((pet) => adoptServerPet(prev.pets?.find((p) => p.id === pet.id), pet) ?? pet),
        } : prev),
      // Our own feeding shows from its answer; this is everybody else's (and ours, should another screen do it).
      onPetFed: (playerId, _pet, stroked) => plazaSceneRef.current?.playPetFed?.(playerId, stroked),
      onGatherNodeSpawn: (fieldId, node) => deliverGatherEvent({ type: 'spawn', fieldId, node }),
      onGatherNodeHit: (fieldId, hit) => deliverGatherEvent({ type: 'hit', fieldId, hit }),
      onGatherNodeBreak: (fieldId, info) => deliverGatherEvent({ type: 'break', fieldId, info }),
      onGatherReward: (fieldId, reward) => {
        // Credit at once, scene or not: a reward must not vanish because the field was left a moment after the break.
        const apply = gatherRewardRef.current;
        const credits = apply ? apply(fieldId, reward) : [];
        plazaSceneRef.current?.applyGatherReward?.(fieldId, reward, credits);
      },
      onPartyStart: startDungeon,
      onPartySync: (party) => huntRef.current?.syncParty(party),
      onPartyLeft: (id) => huntRef.current?.memberLeft(id),
      onPartyChat: (id, text) => (raidRef.current ? raid.hearChat(id, text) : huntRef.current?.memberChat(id, text)),
      onPartyWorld: (state) => huntRef.current?.receiveWorld(state),
      // The last ones may come right after the hunt ended here.
      onPartyKills: (kills) => (huntRef.current?.engine.hadParty ? huntRef.current : hunting.endedHuntRef.current)?.receiveKills(kills),
      onPartyArt: (id) => (raidRef.current ? raid.loadArt(id) : huntRef.current?.loadArt(id)),
      onHuntResume: hunting.resumeHunt,
      onHuntClock: (clock) => huntRef.current?.setClock(clock),
      onKillSummary: hunting.payKillSummary,
      onHuntTimeLimit: hunting.endForTimeLimit,
      onMail: () => {
        refreshLetters();
        contributeLight(0);
      },
      onMegaphone: (call) => {
        megaphone.receive(call);
        const line: ChatMessage = { id: `mega_${call.id}`, senderId: 'megaphone', senderName: call.name, senderClass: 'knight', text: call.text, timestamp: Date.now(), megaphone: true };
        setChats((prev) => [...prev.slice(-39), line]);
      },
      onNotice: () => void board.refresh(),
      onEnded: (code) => session.stop(code),
      onRefused: () => void session.checkStillPlaying(),
    }, currentChannel, { enabled: isPlaza25DRequested() && !place.plazaFallback2D, fieldId: place.plazaFieldIdRef.current });
    netRef.current = net;
    net.connect();
    return () => {
      net.disconnect();
      netRef.current = null;
      // A new connection (after a boss raid) starts outdoors, in the field the player was in.
      place.innRoomRef.current = 0;
      place.setInnRoom(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantsConnection, session, profile?.id]);

  // Lists are only sent while they are on screen.
  useEffect(() => {
    const net = netRef.current;
    const list = innOpen ? 'inn' : dungeonSelectOpen ? 'rooms' : raidSelectOpen ? 'raids' : serverOpen ? 'channels' : null;
    if (!net || !list) return;
    net.watch(list);
    return () => {
      net.watch(null);
      setInn(null);
      setInnRefusal(null);
      hunting.matching.setRooms(null);
      raid.matching.setRooms(null);
    };
  }, [innOpen, dungeonSelectOpen, raidSelectOpen, serverOpen, wantsConnection]);

  // A hunt that starts tells the server itself (startDungeon); from then on only what is shown changes.
  useEffect(() => {
    if (hunt) netRef.current?.setHuntView(screen === 'dungeon' ? 'combat' : 'field');
    plazaSceneRef.current?.setSelfFighting(hunt !== null);
  }, [screen, hunt]);
  const plazaOptions = (): PlazaSceneOptions => ({
    profile: profile!,
    gm: session?.gm === true,
    fighting: huntRef.current !== null,
    mayGather: () => mayDo('gather'),
    inRoom: innRoom !== null,
    fromInn: place.fromInnRef.current,
    placeSeq: place.plazaPlaceSeqRef.current,
    initialSelf: place.serverSelfRef.current ?? undefined,
    onLeaveRoom: () => netRef.current?.leaveInn(),
    onEnterDungeon: handleEnterDungeon,
    onMiningHudChange: (snap: MiningHudSnapshot | null) => place.setMiningHud(snap),
    onFishingHudChange: (snap: FishingHudSnapshot | null) => place.setFishingHud(snap),
    onMiningLoot: handleMiningLoot,
    onLifeExp: handleLifeExp,
    onFieldNotice: addNotice,
    gather: session && profile
      ? {
          selfId: profile.id,
          sendHit: (fieldId, nodeId, grade) => { netRef.current?.sendGatherHit(fieldId, nodeId, grade); },
          sendPetHit: (fieldId, nodeId) => { netRef.current?.sendGatherPetHit(fieldId, nodeId); },
          initialNodes: (fieldId) => (gatherSyncRef.current?.fieldId === fieldId ? gatherSyncRef.current.nodes : null),
          takePendingEvents: (fieldId) => {
            const mine = gatherPendingRef.current.filter((e) => e.fieldId === fieldId);
            gatherPendingRef.current = gatherPendingRef.current.filter((e) => e.fieldId !== fieldId);
            return mine;
          },
        }
      : undefined,
    farm: {
      mayAct: () => mayDo('farm'),
      onSuccess:(action,qty)=>{if(action==='plant'||action==='water'||action==='harvest')reportQuest(action,qty)},
      remote: session
        ? {
            fetchState: () => session.farmState(),
            act: async (action: FarmActionName, body: FarmActionBody) => {
              const r = await session.farmAction(action, body);
              applyFarmOutcome(r);
              return { plot: r.plot, helperExp: r.helperExp, harvest: r.harvest, myPlotCount: r.myPlotCount, nextPlotPrice: r.nextPlotPrice, waterLeft: r.waterLeft, tillResult: r.tillResult };
            },
          }
        : undefined,
      getProfile: () => profile!,
      patchProfile: (fn: (p: CharacterProfile) => CharacterProfile) => setProfile((prev) => (prev ? fn(prev) : prev)),
    },
    ranch: ranch.host,
    wildPets: session && profile
      ? {
          selfId: profile.id,
          sendHold: (fieldId, petId) => { netRef.current?.sendWildPetHold(fieldId, petId); },
          sendRelease: (fieldId) => { netRef.current?.sendWildPetRelease(fieldId); },
          sendTame: (fieldId, petId) => { netRef.current?.sendWildPetTame(fieldId, petId); },
          takePending: (fieldId) => {
            const mine = wildPetPendingRef.current.filter((e) => 'fieldId' in e && e.fieldId === fieldId);
            wildPetPendingRef.current = wildPetPendingRef.current.filter((e) => !('fieldId' in e) || e.fieldId !== fieldId);
            return mine;
          },
        }
      : undefined,
    mayTamePet: () => mayDo('pet'),
    onWildPetHudChange: setWildPetHud,
    onPetGatherDrain: session ? undefined : drainDemoPet,
    onDemoPetWalk: session ? undefined : walkDemoPet,
    onPetStroked: handleStrokePet,
    onPetStrokeHudChange: setPetStrokeHud,
    onDemoPetTamed: session
      ? undefined
      : ({ species, color }) => {
          const now = Date.now();
          keepPet({ id: crypto.randomUUID(), species, color, name: PET_SPECIES[species].defaultName, tamedAt: now, fullness: PET_FULLNESS_INITIAL, fullnessAt: now, bondLevel: 1, bondExp: 0, temperament: pickPetTemperament(Math.random), strokedAt: now, rev: 0 });
          setPetOpen(true);
        },
    onEnterLifeField: place.handleEnterLifeField,
    onFieldWarp: session ? (warp: string) => { netRef.current?.warpFloor(warp); } : undefined,
    onEmoteClear: () => netRef.current?.sendEmote(null),
    onNpcTalk: (npc: { id: string; name: string; lines: string[]; appearance: AvatarAppearance; action: Exclude<TownAction, 'dungeon'> }) => {
      setPhotoMode(false);
      setNpcTalk({ ...npc, actionLabel: NPC_ACTION_LABEL[npc.action] ?? '열기' });
    },
    onTownAction: (action) => {
      setPhotoMode(false);
      switch (action) {
        case 'quest':
          showWindow('quest', () => setQuestOpen(true));
          break;
        case 'enhance':
          showWindow('enhance', () => setEnhanceOpen(true));
          break;
        case 'restaurant':
          showWindow('restaurant', () => setRestaurantOpen(true));
          break;
        case 'shop':
          showWindow('shop', () => setShopOpen(true));
          break;
        case 'wardrobe':
          showWindow('wardrobe', () => setWardrobeOpen(true));
          break;
        case 'market':
          showWindow('dismantle', () => setMarketOpen(true));
          break;
        case 'postbox':
          showWindow('mail', () => {
            setAtPostbox(true);
            setMailOpen(true);
          });
          break;
        case 'mail':
          showWindow('mail', () => {
            setAtPostbox(false);
            setMailOpen(true);
          });
          break;
        case 'bossRaid':
          openManualDungeon();
          break;
        case 'inn':
          showWindow('inn', () => setInnOpen(true));
          break;
        case 'ranch':
          showWindow('ranchKeeper', () => ranch.setKeeperOpen(true));
          break;
        case 'leave_mine':
          place.handleLeaveLifeField();
          break;
      }
    },
    onSelectPlayer: (target: PlazaPlayerSnapshot) => setSelectedPlayer(target),
    onMoveSync: (x: number, y: number, facing: 1 | -1, moving: boolean, seq?: number) =>
      netRef.current?.sendMove(x, y, facing, moving, seq) ?? null,
    onSunsetStateChange: (active: boolean) => setSunsetActive(active),
  });

  const sceneProfile = screen === 'practice' && practiceProfile ? practiceProfile : profile;
  const sceneLoad = useGameScenes({
    session, profile: sceneProfile, screen, graphicsQuality, hunt, raid: raid.run, raidRunId, bossId: selectedBossId, viewportMetrics, place, canvasHostRef, pixiAppRef, plazaSceneRef, dungeonSceneRef, bossSceneRef, practiceSceneRef, raidSceneRef,
    plazaReadyRef, plazaModalOpenRef, netRef, huntRef, plazaOptions,
    dungeonScene: (app, current) => new DungeonScene(app, current.engine, preview ?? profile!, hunting.setDungeonHud),
    dungeon3DScene: async (host, current, onFailure) => {
      const { HuntRoadScene } = await import('./game/hunt3d/HuntRoadScene');
      return () => new HuntRoadScene(host, current.engine, preview ?? profile!, { onHud: hunting.setDungeonHud, onFailure });
    },
    bossScene: (app) =>
      new BossRaidScene(app, profile!, selectedBossId, useAiCompanion, setBossHud, (id) => setProfile((prev) => prev && adjustPotionStock(prev, id, -1))),
    practiceScene: (app) =>
      new PracticeScene(app, sceneProfile!, setPracticeHud),
    practice3DScene: async (host) => {
      const { Practice3DScene } = await import('./game/Practice3DScene');
      return new Practice3DScene(host, sceneProfile!, setPracticeHud);
    },
    raidScene: (host, run, wanted, onProgress) => raid.makeScene(host, run, profileRef.current!, wanted, onProgress),
    onRaidFailed: raid.failed,
  });

  // Everyone begins together: the loading screen stays until the last one is there.
  const raidParty = raid.run && raid.run.mates.length > 0
    ? raidPeople(raid.run, profile!).map((p) => ({ id: p.id, nickname: p.nickname, ready: raid.arrived.includes(p.seat) }))
    : undefined;
  const raidWaits = screen === 'raid' && !sceneLoad && !raid.hud?.view.started && !raid.outcome && { title: DUNGEON_ZONES[raid.zoneId].name, progress: 1, failed: false, opening: false };
  const loading = sceneLoad ?? (raidWaits || null);

  // Single source of truth: any plaza window open → pause plaza field input and show the click shield.
  // The HUD stays usable, so a second window can be opened next to the first.
  const plazaModalOpen =
    wardrobeOpen ||
    profileOpen ||
    petOpen ||
    noticeOpen ||
    megaphoneOpen ||
    mailOpen ||
    serverOpen ||
    settingsOpen ||
    bagOpen ||
    enhanceOpen ||
    restaurantOpen ||
    shopOpen ||
    craftOpen ||
    marketOpen ||
    questOpen ||
    licenseOpen !== null ||
    npcTalk !== null ||
    skillOpen ||
    bossLobbyOpen ||
    dungeonSelectOpen ||
    raidSelectOpen ||
    innOpen ||
    ranch.keeperOpen ||
    ranch.dairyOpen ||
    eventOpen !== null ||
    Boolean(selectedPlayer);
  plazaModalOpenRef.current = plazaModalOpen;
  // 대화를 시작하고 끝낼 때: NPC를 비추는 카메라와 음성. 어떤 방법으로 닫아도 여기서 한 번에 처리한다
  const talkingNpcId = npcTalk?.id;
  useEffect(() => {
    if (!talkingNpcId) return;
    const voice = NPC_VOICES[talkingNpcId];
    const scene = plazaSceneRef.current;
    scene?.focusNpc?.(talkingNpcId);
    if (voice) audioManager.playVoice(voice.greet);
    return () => {
      scene?.focusNpc?.(null);
      if (voice) audioManager.playVoice(voice.bye);
    };
  }, [talkingNpcId]);
  /** Closes every plaza window at once, without their close animations. */
  const closeAllWindows = () => {
    setInitialLook(undefined);
    setWardrobeOpen(false);
    setProfileEditing(false);
    setProfileOpen(false);
    setPetOpen(false);
    setNoticeOpen(false);
    setMegaphoneOpen(false);
    setMailOpen(false);
    setServerOpen(false);
    setSettingsOpen(false);
    setBagOpen(false);
    setEnhanceOpen(false);
    setRestaurantOpen(false);
    setShopOpen(false);
    setCraftOpen(false);
    setMarketOpen(false);
    setQuestOpen(false);
    setLicenseOpen(null);
    setNpcTalk(null);
    setSkillOpen(false);
    setBossLobbyOpen(false);
    setDungeonSelectOpen(false);
    setRaidSelectOpen(false);
    setInnOpen(false);
    ranch.setKeeperOpen(false);
    ranch.setDairyOpen(false);
    setEventOpen(null);
    setSelectedPlayer(null);
  };

  // Pause plaza field input while any window is open. Escape is the window stack's: it closes the topmost only.
  useEffect(() => {
    plazaSceneRef.current?.setInputPaused(plazaModalOpen);
  }, [plazaModalOpen]);

  // Menu shortcuts (windowHotkeys.ts): closed → open, behind → front, on top → close.
  const menuOpeners: MenuOpeners = {
    bag: { isOpen: bagOpen, open: () => setBagOpen(true) },
    myInfo: {
      isOpen: profileOpen,
      open: () => setProfileOpen(true),
      // The key closes the whole card, also while it is being edited (Escape there only goes back to the card).
      close: () => {
        setProfileEditing(false);
        setProfileOpen(false);
      },
    },
    pet: { isOpen: petOpen, open: () => setPetOpen(true) },
    skill: { isOpen: skillOpen, open: () => { markSkillsSeen(); setSkillOpen(true); } },
    quest: { isOpen: questOpen, open: () => setQuestOpen(true) },
    lifeLicense: { isOpen: licenseOpen !== null, open: () => setLicenseOpen(licenseSkillOfPlace(activeFieldId, innRoom !== null)) },
    wardrobe: { isOpen: wardrobeOpen, open: () => setWardrobeOpen(true) },
    enhance: { isOpen: enhanceOpen, open: () => setEnhanceOpen(true) },
    shop: { isOpen: shopOpen, open: () => setShopOpen(true) },
    craft: { isOpen: craftOpen, open: () => setCraftOpen(true) },
    dismantle: { isOpen: marketOpen, open: () => setMarketOpen(true) },
    mail: { isOpen: mailOpen, open: () => { setAtPostbox(false); setMailOpen(true); } },
    event: { isOpen: eventOpen !== null, open: () => setEventOpen(PLAZA_EVENTS[0].id) },
    notice: { isOpen: noticeOpen, open: () => setNoticeOpen(true) },
    settings: { isOpen: settingsOpen, open: () => setSettingsOpen(true) },
  };
  usePlazaMenuHotkeys(Boolean(profile) && screen === 'plaza' && !photoMode, menuOpeners);

  // Live-update Plaza avatar when appearance/level changes without remounting PixiJS!
  useEffect(() => {
    if (screen === 'plaza' && profile && plazaSceneRef.current) {
      plazaSceneRef.current.updateSelfProfile(profile);
    }
  }, [profile, screen]);

  const blocked = profile?.blockedIds;
  const heardChats = blocked?.length ? chats.filter((c) => !blocked.includes(c.senderId)) : chats;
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
    audioManager.play('send');
    reportQuest('chat');
  };

  const handleEmote = (emote: EmoteId) => {
    const shown = plazaSceneRef.current?.playSelfEmote(emote) ?? null;
    netRef.current?.sendEmote(shown);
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
    audioManager.play('notify');
    return null;
  };

  /** Returns true only when the reward was actually paid (the ledger plays its signature/seal on true). */
  const handleClaimQuest = (questId: string): boolean => {
    if (!mayDo('claimReward')) return false;
    const current = rolloverQuestState(questRef.current, questNow(), !!profile?.pets?.length);
    const def = getQuestDef(questId, current);
    if (!def) return false;
    // Roll over first (expired quests cannot pay) and use the ref so double invocations cannot both pass
    const claimed = claimQuestEntry(current, questId);
    if (!claimed) return false;
    questRef.current = claimed;
    setQuestProgress(claimed);
    const { rewards } = def;
    setProfile((prev) => prev && payQuest(prev, rewards));
    setWorldLight((w) => w + rewards.light);
    contributeLight(rewards.light);
    audioManager.playCoin();
    return true;
  };

  // Ranked and paid the moment the boss falls, so closing the tab on the result screen loses nothing.
  const clearedSec = screen === 'boss' && bossHud?.status === 'victory' ? (bossHud.clearTimeSec ?? Number(bossHud.elapsedSec.toFixed(1))) : null;
  const [raidPaid, setRaidPaid] = useState(true);
  const [raidDropDismantled, setRaidDropDismantled] = useState(false);
  useEffect(() => {
    const drop = bossHud?.reward?.epicDrop;
    if (clearedSec === null || !profile || !drop) return;
    recordClear(profile, clearedSec);
    // Ranking and quest progress count on every clear; loot only once per boss per week.
    reportQuest('boss_raid_clear');
    setRaidDropDismantled((profileRef.current?.inventory ?? []).length >= BAG_MAX_SLOTS);
    setRaidPaid(act((p) => claimRaidReward(p, selectedBossId, drop)));
    // Once per victory: the profile changes while the result screen is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clearedSec]);

  /** Where the player stands once a fight is left. */
  const outside = innRoom ? '여관 방' : activeFieldId === 'solaris_plaza' ? '광장' : FIELD_MAPS[activeFieldId].name;
  const handleExitBossRaid = () => {
    setBossHud(null);
    setScreen('plaza');
  };

  const eventNotification = profile ? PLAZA_EVENTS.some((ev) => ev.hasAlert(profile)) : false;

  const handleExitPractice = () => {
    setPracticeHud(null);
    setScreen(profile ? 'plaza' : 'title');
  };

  if (screen === 'title' || (screen !== 'practice' && !profile) || (screen === 'practice' && !practiceProfile)) {
    return (
      <>
      <TitleCreateScreen
        existingProfile={savedProfile}
        onContinue={() => {
          if (!savedProfile) return;
          // Solo demo: a save from before the class change chooses its class once more first (classMigration.ts).
          if (needsLocalClassReselect(savedProfile)) {
            setLocalReselect(true);
            return;
          }
          setProfile(savedProfile);
          setScreen('plaza');
        }}
        onCreate={(created) => {
          setProfile(created);
          setScreen('plaza');
        }}
        onEnterPractice={
          online
            ? undefined
            : (classId) => {
                setPracticeProfile(createPracticeProfile(classId));
                setPracticeHud(null);
                setScreen('practice');
              }
        }
      />
      {localReselect && savedProfile && !online && (
        <ClassReselectModal
          profile={savedProfile}
          busy={false}
          error=""
          onConfirm={(classId, applyDefaultLook) => {
            const next = applyClassReselect(savedProfile, classId, { applyDefaultLook });
            // Stored at once, so closing the page now never asks again; the save effect keeps it from here on.
            try {
              localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify({ ...next, lastActiveAt: Date.now() }));
            } catch {
              // storage full / unavailable: the game still starts with the choice in memory
            }
            setSavedProfile(next);
            setLocalReselect(false);
            setProfile(next);
            setScreen('plaza');
          }}
        />
      )}
      </>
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
        {showFps && !photoMode && !loading && <FpsMeter screen={screen} />}
        {loading && <LoadingScreen {...loading} party={screen === 'raid' ? raidParty : undefined} onLeave={screen === 'raid' ? raid.leave : undefined} />}

        {/* Practice Arena HUD */}
        {screen === 'practice' && practiceHud && practiceProfile && (
          <PracticeHUD
            profile={practiceProfile}
            hud={practiceHud}
            onMoveDir={(dx, dy) => practiceSceneRef.current?.setVirtualMove(dx, dy)}
            onSkill={(idx, held) => practiceSceneRef.current?.triggerSkill(idx, held)}
            onSkillRelease={(idx) => practiceSceneRef.current?.releaseHeldSkill?.(idx)}
            onBasicAttack={() => practiceSceneRef.current?.triggerBasicAttack()}
            onToggleNoCooldown={() => practiceSceneRef.current?.toggleNoCooldown()}
            onToggleShowHitboxes={() => practiceSceneRef.current?.toggleShowHitboxes()}
            onToggleEnemyAttack={() => practiceSceneRef.current?.toggleEnemyAttack?.()}
            onToggleControls={() => practiceSceneRef.current?.toggleControls?.()}
            onReset={() => practiceSceneRef.current?.resetArena()}
            onExit={handleExitPractice}
          />
        )}

        {/* Plaza HUD or Photo Mode */}
        {profile && (
          <>
        {screen === 'plaza' && !photoMode && (
          <PlazaHUD
            profile={profile}
            onlineCount={onlineCount}
            currentChannel={session ? currentChannel : undefined}
            wsConnected={wsConnected}
            sunsetActive={sunsetActive}
            innRoom={innRoom}
            onLeaveInn={() => netRef.current?.leaveInn()}
            chats={heardChats}
            questState={questProgress}
            claimableQuests={claimableQuests}
            skillAlert={newSkills.length > 0 || (profile ? canAdvanceClass(profile) : false)}
            eventNotification={eventNotification}
            mailNotification={!!offlineReward || !profile.claimedMailIds?.includes(WELCOME_MAIL.id) || !!profile.letters?.some(l => !l.claimed && l.items.length)}
            onSendChat={handleSendChat}
            onEmote={handleEmote}
            onOpenWardrobe={() => showWindow('wardrobe', () => setWardrobeOpen(true))}
            onOpenInventory={() => showWindow('bag', () => setBagOpen(true))}
            onOpenEnhance={() => showWindow('enhance', () => setEnhanceOpen(true))}
            onOpenShop={() => showWindow('shop', () => setShopOpen(true))}
            onOpenCraft={() => showWindow('craft', () => setCraftOpen(true))}
            onOpenMarket={() => showWindow('dismantle', () => setMarketOpen(true))}
            onOpenQuests={() => showWindow('quest', () => setQuestOpen(true))}
            onOpenSkills={() => showWindow('skill', () => { markSkillsSeen(); setSkillOpen(true); })}
            onOpenEvents={(id) => {
              // Another event than the open one opens anew on that event (EventModal is keyed by it).
              setEventOpen(id ?? eventOpen ?? PLAZA_EVENTS[0].id);
              windows.focus('event');
            }}
            onOpenProfile={() => showWindow('myInfo', () => setProfileOpen(true))}
            noticeUnread={board.unread}
            onOpenNotice={() => showWindow('notice', () => setNoticeOpen(true))}
            onOpenMegaphone={session?.gm ? () => showWindow('megaphone', () => setMegaphoneOpen(true)) : undefined}
            onOpenMail={() => showWindow('mail', () => { setAtPostbox(false); setMailOpen(true); })}
            onOpenServer={() => showWindow('server', () => setServerOpen(true))}
            onCheat={() => {
              if (mayStartHunt()) startDungeon('zone5_iris', undefined, masterPreview(profile));
            }}
            onOpenSettings={() => showWindow('settings', () => setSettingsOpen(true))}
            onOpenPhotoMode={() => {
              // Photo mode shows the field alone: open windows close first.
              closeAllWindows();
              setPhotoMode(true);
              plazaSceneRef.current?.setZoom(1.25);
            }}
            hunt={hunt}
            onEnterDungeon={handleEnterDungeon}
            onOpenManualDungeon={openManualDungeon}
            onTriggerSunset={() => plazaSceneRef.current?.triggerGiantHandSunset()}
            activeFieldId={activeFieldId}
            miningHud={place.miningHud}
            fishingHud={place.fishingHud}
            ranch={{
              hud: ranch.hud,
              onDeed: () => plazaSceneRef.current?.triggerRanchDeed?.(),
              onGather: () => plazaSceneRef.current?.gatherAnimals?.(),
              onDropSack: () => plazaSceneRef.current?.dropSack?.(),
              onTakeSack: (feed) => plazaSceneRef.current?.takeSack?.(feed),
            }}
            getMinimap={() => plazaSceneRef.current?.getMinimap() ?? null}
            onEnterLifeField={place.handleEnterLifeField}
            onLeaveMine={place.handleLeaveLifeField}
            onOpenLicense={(skill) => {
              // Another licence than the open one opens the book anew on it (LifeLicenseModal is keyed by it).
              setLicenseOpen(skill);
              windows.focus('lifeLicense');
            }}
            onTriggerMine={() => plazaSceneRef.current?.triggerMineAction?.()}
            onCancelMine={() => plazaSceneRef.current?.cancelMining?.()}
            onTriggerFishing={() => plazaSceneRef.current?.triggerFishingAction?.()}
            onCancelFishing={() => plazaSceneRef.current?.cancelFishing?.()}
            onOpenPet={() => showWindow('pet', () => setPetOpen(true))}
            wildPetPrompt={wildPetHud?.prompt === true}
            wildPetBusy={wildPetHud?.busy === true}
            onTameWildPet={() => plazaSceneRef.current?.triggerWildPet?.()}
          />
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
            outside={outside}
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
            onGoToPlaza={preview ? undefined : hunting.handleGoToPlaza}
            onEndHunt={handleEndHunt}
            onSetPartySize={(n) => inFight((e) => e.setPartySize(n))()}
            onSendPartyChat={(txt) => {
              inFight((e) => e.sendPartyChat(txt))();
              netRef.current?.sendPartyChat(txt);
            }}
            onInputLock={(locked) => dungeonSceneRef.current?.setInputLocked(locked)}
          />
        )}

        {/* 수동 던전 */}
        {screen === 'raid' && raid.run && raid.hud && !loading && (
          <RaidHUD
            profile={profile}
            run={raid.run}
            snap={raid.hud.snap}
            view={raid.hud.view}
            outcome={raid.outcome}
            says={raid.says}
            art={raid.art}
            connected={!session || wsConnected}
            outside={outside}
            scene={() => raidSceneRef.current}
            chats={heardChats}
            onChat={(text, party) => (party ? raid.sendChat : handleSendChat)(text)}
            onLeave={raid.leave}
          />
        )}

        {/* Boss Raid HUD (put away, config/features.ts) */}
        {screen === 'boss' && bossHud && (
          <BossRaidHUD
            profile={profile}
            outside={outside}
            hud={bossHud}
            leaderboard={raidLeaderboard}
            rewardLocked={!raidPaid}
            dropDismantled={raidDropDismantled}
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
          </>
        )}
      </div>

      {/* One shared shield under all windows (z 50+) and the HUD (z 20), above the field: a press on the empty
          background neither walks on the field nor closes a window. Windows close only by ×, Escape or their key. */}
      {profile && screen === 'plaza' && plazaModalOpen && (
        <div aria-hidden className="fixed inset-0 z-10 bg-[color-mix(in_srgb,var(--theme-sub)_18%,transparent)]" />
      )}

      {/* Plaza windows. Each one registers in the window stack under its WindowScope id (windowHotkeys.ts ids). */}
      {profile && (
        <>
      {dungeonSelectOpen && (
        <WindowScope id="dungeonSelect">
        <DungeonSelectModal
          playerLevel={profile.level}
          combatPower={computeCombatPower(profile)}
          gold={profile.gold}
          starShards={profile.starShards}
          selfId={profile.id}
          online={Boolean(session)}
          match={hunting.matching.match}
          rooms={hunting.matching.rooms}
          roomNotice={hunting.matching.roomNotice}
          onMatch={hunting.matching.startMatch}
          onCreateRoom={(zoneId) => hunting.matching.enterRoom(zoneId, (net) => net.createRoom(zoneId))}
          onJoinRoom={(room) => hunting.matching.enterRoom(room.zoneId, (net) => net.joinRoom(room.id))}
          onStartRoom={() => netRef.current?.startRoom()}
          onCancelMatch={hunting.matching.cancelMatch}
          onClose={() => setDungeonSelectOpen(false)}
        />
        </WindowScope>
      )}

      {raidSelectOpen && (
        <WindowScope id="raidSelect">
        <DungeonSelectModal
          manual={{ weeklyTaken: !canClaimWeeklyReward(profile.raidRewardWeeks?.forest) }}
          playerLevel={profile.level}
          combatPower={computeCombatPower(profile)}
          gold={profile.gold}
          starShards={profile.starShards}
          selfId={profile.id}
          online={Boolean(session)}
          match={raid.matching.match}
          rooms={raid.matching.rooms}
          roomNotice={raid.matching.roomNotice}
          onMatch={raid.matching.startMatch}
          onCreateRoom={(zoneId) => raid.matching.enterRoom(zoneId, (net) => net.createRoom(zoneId, true))}
          onJoinRoom={(room) => raid.matching.enterRoom(room.zoneId, (net) => net.joinRoom(room.id, true))}
          onStartRoom={() => netRef.current?.startRoom()}
          onCancelMatch={raid.matching.cancelMatch}
          onClose={() => setRaidSelectOpen(false)}
        />
        </WindowScope>
      )}

      {ranch.alert && <div key={ranch.alert.id} className="rn-alert" role="alert">{ranch.alert.text}</div>}
      {ranch.hud?.petting && !plazaModalOpen && (
        <RanchPetOverlay
          petting={ranch.hud.petting}
          onRub={(x, w) => plazaSceneRef.current?.rubRanchPet?.(x, w)}
          onLift={() => plazaSceneRef.current?.liftRanchPet?.()}
          onCancel={() => plazaSceneRef.current?.cancelRanchPet?.()}
        />
      )}
      {wildPetHud?.petting && !plazaModalOpen && (
        <RanchPetOverlay
          petting={wildPetHud.petting}
          onRub={(x, w) => plazaSceneRef.current?.rubWildPet?.(x, w)}
          onLift={() => plazaSceneRef.current?.liftWildPet?.()}
          onCancel={() => plazaSceneRef.current?.cancelWildPet?.()}
        />
      )}
      {petStrokeHud && !plazaModalOpen && (
        <RanchPetOverlay
          petting={petStrokeHud}
          onRub={(x, w) => plazaSceneRef.current?.rubPet?.(x, w)}
          onLift={() => plazaSceneRef.current?.liftPet?.()}
          onCancel={() => plazaSceneRef.current?.cancelPetStroke?.()}
        />
      )}
      {ranch.dairyOpen && (
        <WindowScope id="ranchDairy">
        <RanchCheeseModal
          profile={profile}
          mirror={ranch.mirror}
          backend={ranch.backend}
          mayAct={() => mayDo('ranch')}
          onClose={() => ranch.setDairyOpen(false)}
        />
        </WindowScope>
      )}
      {ranch.keeperOpen && (
        <WindowScope id="ranchKeeper">
        <RanchKeeperModal
          profile={profile}
          mirror={ranch.mirror}
          backend={ranch.backend}
          mayAct={() => mayDo('ranch')}
          onClose={() => ranch.setKeeperOpen(false)}
        />
        </WindowScope>
      )}

      {innOpen && (
        <WindowScope id="inn">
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
        </WindowScope>
      )}

      {WEEKLY_BOSS_RAID_OPEN && bossLobbyOpen && (
        <WindowScope id="bossLobby">
        <BossLobby
          bossId={selectedBossId}
          rewardTaken={!canClaimWeeklyReward(profile.raidRewardWeeks?.[selectedBossId])}
          leaderboard={raidLeaderboard}
          online={Boolean(session)}
          companion={useAiCompanion}
          onSelect={setSelectedBossId}
          onCompanion={setUseAiCompanion}
          onClose={() => setBossLobbyOpen(false)}
          onStart={() => {
            if (!mayDo('boss')) return;
            setBossLobbyOpen(false);
            setPhotoMode(false);
            setScreen('boss');
          }}
        />
        </WindowScope>
      )}

      {wardrobeOpen && (
        <WindowScope id="wardrobe">
        <WardrobeModal
          key={lookSeq}
          profile={profile}
          initialLook={initialLook}
          onClose={() => { setInitialLook(undefined); setWardrobeOpen(false); }}
          onSave={handleSaveWardrobe}
        />
        </WindowScope>
      )}

      {(['bag', 'enhance'] as const).map((tab) =>
        (tab === 'bag' ? bagOpen : enhanceOpen) ? (
          <WindowScope key={tab} id={tab}>
          <InventoryModal
            initialTab={tab}
            onSellProduce={id=>{
              const price=PRODUCE_PRICES[id];
              if(!price||!mayDo('sellGear'))return;
              act(p=>{
                const n=p.lifeMaterials?.[id]??0;
                return n<1?null:{...p,gold:p.gold+price,lifeMaterials:{...p.lifeMaterials,[id]:n-1}};
              });
            }}
            onEat={(id, qty, replace) => handleMeal('eat', id, qty, replace)}
            onWear={appearance => handleSaveWardrobe(appearance, false)}
            onLook={(slot, appearance) => {
              // The item is shown on the character in the wardrobe; an open wardrobe starts over with it.
              (tab === 'bag' ? setBagOpen : setEnhanceOpen)(false);
              setInitialLook({ slot, appearance });
              setLookSeq((n) => n + 1);
              setWardrobeOpen(true);
            }}
            profile={profile}
            onClose={() => (tab === 'bag' ? setBagOpen : setEnhanceOpen)(false)}
            onEquip={handleEquipItem}
            onUnequip={handleUnequipSlot}
            onAutoEquip={handleAutoEquip}
            onEnhance={handleEnhanceItem}
            onDismantleItem={handleDismantleItem}
            onBulkDismantle={handleBulkDismantle}
            onToggleAutoDismantle={handleToggleAutoDismantle}
          />
          </WindowScope>
        ) : null,
      )}

      {restaurantOpen && (
        <WindowScope id="restaurant">
        <RestaurantModal profile={profile} onClose={() => setRestaurantOpen(false)}
          mayCook={() => mayDo('craft')}
          finish={(id, picks) => {
            if (!mayDo('craft') || !act(p => plateDish(p, id, picks))) return false;
            reportQuest('cook');
            if(id==='food_milk_bread')reportQuest('bread');
            if(['food_omelet','food_cake','food_pasta'].includes(id))reportQuest('eggDish');
            return true;
          }}
        />
        </WindowScope>
      )}
      {(['shop', 'craft'] as const).map((tab) =>
        (tab === 'shop' ? shopOpen : craftOpen) ? (
          <WindowScope key={tab} id={tab}>
          <ShopCraftModal
            initialTab={tab}
            profile={profile}
            onClose={() => (tab === 'shop' ? setShopOpen : setCraftOpen)(false)}
            onBuyItem={handleBuyItem}
            onBuyPotion={handleBuyPotion}
            onCraftPotion={handleCraftPotion}
            onGather={handleGatherMaterials}
            onBuyPaper={id => mayDo('shop') && setProfile(prev => prev && buyPaper(prev, id))}
            onCookFood={handleCookFood}
            onBuyFood={(id, qty) => handleMeal('buy', id, qty)}
          />
          </WindowScope>
        ) : null,
      )}

      {marketOpen && (
        <WindowScope id="dismantle">
        <SellGearModal
          profile={profile}
          onClose={() => setMarketOpen(false)}
          onSellEquipment={handleSellEquipment}
        />
        </WindowScope>
      )}

      {skillOpen && (
        <WindowScope id="skill">
        <SkillModal
          profile={profile}
          newSkillIds={skillModalNewIds}
          onClose={() => setSkillOpen(false)}
          onEquip={handleEquipSkill}
          onEquipAuto={handleEquipAutoSkill}
          onAdvanceClass={handleAdvanceClass}
        />
        </WindowScope>
      )}

      {npcTalk && (
        <WindowScope id="npc">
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
        </WindowScope>
      )}

      {questOpen && (
        <WindowScope id="quest">
        <QuestModal
          worldLight={worldLight}
          questState={questProgress}
          nickname={profile.nickname}
          onClose={() => setQuestOpen(false)}
          onClaim={handleClaimQuest}
        />
        </WindowScope>
      )}

      {licenseOpen && (
        <WindowScope id="lifeLicense">
        <LifeLicenseModal key={licenseOpen} profile={profile} initialSkill={licenseOpen} onClose={() => setLicenseOpen(null)} />
        </WindowScope>
      )}

      {eventOpen && (
        <WindowScope id="event">
        <EventModal
          key={eventOpen}
          profile={profile}
          initialEventId={eventOpen}
          onClose={() => setEventOpen(null)}
          onClaimAttendance={handleClaimAttendance}
        />
        </WindowScope>
      )}

      {/* The card and its edit window are one window (`myInfo`): only one of them is mounted at a time. */}
      {profileOpen && !profileEditing && (
        <WindowScope id="myInfo">
        <MyInfoModal
          profile={profile}
          onClose={() => setProfileOpen(false)}
          onEdit={() => setProfileEditing(true)}
          onOpenLicense={(skill) => {
            setProfileOpen(false);
            setLicenseOpen(skill);
            windows.focus('lifeLicense');
          }}
        />
        </WindowScope>
      )}
      {profileOpen && profileEditing && (
        <WindowScope id="myInfo">
        <ProfileEditModal profile={profile} onClose={() => setProfileEditing(false)} onSave={handleSaveProfile} />
        </WindowScope>
      )}

      {petOpen && (
        <WindowScope id="pet">
        <PetModal
          pets={profile.pets ?? []}
          foods={ownedPetFoods(profile)}
          onFollow={handleFollowPet}
          onFeed={handleFeedPet}
          onRename={handleRenamePet}
          onRelease={handleReleasePet}
          onFoodShown={(shown) => plazaSceneRef.current?.setPetFoodShown?.(shown)}
          onClose={() => setPetOpen(false)}
        />
        </WindowScope>
      )}

      {noticeOpen && (
        <WindowScope id="notice">
        <NoticeModal notices={board.notices} failed={board.failed} refresh={board.refresh} markRead={board.markRead} session={session} onClose={() => setNoticeOpen(false)} />
        </WindowScope>
      )}
      {megaphoneOpen && session && (
        <WindowScope id="megaphone">
        <MegaphoneModal nickname={profile.nickname} onSend={session.callOut} onClose={() => setMegaphoneOpen(false)} />
        </WindowScope>
      )}

      {mailOpen && (
        <WindowScope id="mail">
        <PostOffice
          profile={profile}
          compose={atPostbox}
          save={(change) => setProfile((prev) => (prev ? (typeof change === 'function' ? change(prev) : change) : prev))}
          session={session}
          mayTransact={(action) => mayDo(action === 'send' ? 'sendMail' : 'claimMail')}
          offlineReward={offlineReward}
          welcomeClaimed={Boolean(profile.claimedMailIds?.includes(WELCOME_MAIL.id))}
          onClaimOfflineReward={handleClaimOfflineReward}
          onClaimWelcome={handleClaimWelcomeMail}
          onClose={() => setMailOpen(false)}
        />
        </WindowScope>
      )}

      {serverOpen && (
        <WindowScope id="server">
        <ServerModal
          currentChannel={currentChannel}
          counts={channelCounts}
          onChangeChannel={(ch) => netRef.current?.changeChannel(ch)}
          onClose={() => setServerOpen(false)}
        />
        </WindowScope>
      )}

      {settingsOpen && (
        <WindowScope id="settings">
        <SettingsModal
          sfxOn={sfxOn}
          showFps={showFps}
          onShowFps={(on) => {
            storeShowFps(on);
            setShowFps(on);
          }}
          graphicsQuality={graphicsQuality}
          onChangeGraphicsQuality={handleChangeGraphicsQuality}
          potionSettings={normalizePotionSettings(profile.potionSettings)}
          onChangePotionSettings={handleChangePotionSettings}
          session={session}
          blockedIds={profile.blockedIds ?? []}
          onUnblock={handleUnblockPlayer}
          onToggleSfx={() => setSfxOn(audioManager.toggleSfx())}
          onClose={() => setSettingsOpen(false)}
        />
        </WindowScope>
      )}

      {selectedPlayer && (
        <WindowScope id="playerProfile">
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
        </WindowScope>
      )}
        </>
      )}

      <HuntRefusal notice={refusal} />
      {megaphone.call && <MegaphoneBand key={megaphone.call.id} call={megaphone.call} />}

      {session && (
        <OnlineStatus save={saveStatus[0]} error={saveStatus[1] instanceof RequestError ? saveStatus[1] : undefined}
          plazaLost={screen === 'plaza' && !wsConnected} />
      )}
    </div>
  );
}
export default App;

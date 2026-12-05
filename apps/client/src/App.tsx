import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as PIXI from 'pixi.js';
import type {
  AccessoryId,
  AvatarAppearance,
  CharacterProfile,
  ChatMessage,
  EmoteId,
  EquipSlot,
  EquipmentItem,
  OutfitId,
  QuestProgress,
  ShopItemDef,
  WeaponId,
} from '@moratorium/shared';
import { BAG_MAX_SLOTS, DAILY_QUESTS, ENHANCE_TABLE, RARITY_META } from '@moratorium/shared';
import { PlazaScene, type LightingMode } from './game/PlazaScene';
import { DungeonScene, type DungeonHudSnapshot } from './game/DungeonScene';
import { PlazaNetworkClient } from './network/plazaClient';
import { audioManager } from './game/audioManager';
import { TitleCreateScreen } from './components/TitleCreateScreen';
import { PlazaHUD } from './components/PlazaHUD';
import { DungeonHUD } from './components/DungeonHUD';
import { WardrobeModal } from './components/WardrobeModal';
import { InventoryModal } from './components/InventoryModal';
import { ShopCraftModal } from './components/ShopCraftModal';
import { QuestModal } from './components/QuestModal';
import { PhotoModeOverlay } from './components/PhotoModeOverlay';

const STORAGE_PROFILE_KEY = 'moratorium_beta_profile_v1';
const STORAGE_QUESTS_KEY = 'moratorium_beta_quests_v1';
const STORAGE_WORLD_LIGHT_KEY = 'moratorium_beta_world_light_v1';

type ScreenMode = 'title' | 'plaza' | 'dungeon';

function loadProfile(): CharacterProfile | null {
  try {
    const raw = localStorage.getItem(STORAGE_PROFILE_KEY);
    return raw ? (JSON.parse(raw) as CharacterProfile) : null;
  } catch {
    return null;
  }
}

function loadQuests(): Record<string, QuestProgress> {
  try {
    const raw = localStorage.getItem(STORAGE_QUESTS_KEY);
    if (raw) return JSON.parse(raw) as Record<string, QuestProgress>;
  } catch {
    // ignore
  }
  const init: Record<string, QuestProgress> = {};
  DAILY_QUESTS.forEach((q) => {
    init[q.id] = { questId: q.id, current: 0, claimed: false };
  });
  return init;
}

export function App() {
  const [savedProfile] = useState<CharacterProfile | null>(() => loadProfile());
  const [profile, setProfile] = useState<CharacterProfile | null>(() => loadProfile());
  const [screen, setScreen] = useState<ScreenMode>('title');
  const [worldLight, setWorldLight] = useState<number>(() => {
    const raw = localStorage.getItem(STORAGE_WORLD_LIGHT_KEY);
    return raw ? Number(raw) || 6240 : 6240;
  });
  const [questProgress, setQuestProgress] = useState<Record<string, QuestProgress>>(() => loadQuests());

  // Modals & UI state
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [questOpen, setQuestOpen] = useState(false);
  const [photoMode, setPhotoMode] = useState(false);
  const [sunsetActive, setSunsetActive] = useState(false);
  const [bgmOn, setBgmOn] = useState(false);
  const [wsConnected, setWsConnected] = useState(false);
  const [onlineCount, setOnlineCount] = useState(1);
  const [dungeonRunId, setDungeonRunId] = useState(0);
  const [dungeonHud, setDungeonHud] = useState<DungeonHudSnapshot | null>(null);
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
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const pixiAppRef = useRef<PIXI.Application | null>(null);
  const plazaSceneRef = useRef<PlazaScene | null>(null);
  const dungeonSceneRef = useRef<DungeonScene | null>(null);
  const netRef = useRef<PlazaNetworkClient | null>(null);

  // Persist state locally + auto-sync to server (protects X in-app WKWebView users!)
  useEffect(() => {
    if (!profile) return;
    localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify(profile));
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

  const incrementQuest = useCallback((questId: string, amount = 1) => {
    setQuestProgress((prev) => {
      const cur = prev[questId] ?? { questId, current: 0, claimed: false };
      return {
        ...prev,
        [questId]: { ...cur, current: cur.current + amount },
      };
    });
  }, []);

  const claimableQuests = useMemo(() => {
    return DAILY_QUESTS.filter((q) => {
      const p = questProgress[q.id];
      return p && !p.claimed && p.current >= q.target;
    }).length;
  }, [questProgress]);

  // Mount & manage PixiJS v8 scenes cleanly
  useEffect(() => {
    if (screen === 'title' || !profile || !canvasHostRef.current) return;

    let destroyed = false;
    const host = canvasHostRef.current;
    const app = new PIXI.Application();

    (async () => {
      await app.init({
        resizeTo: host,
        backgroundColor: 0x1e2944,
        antialias: false,
        resolution: Math.min(window.devicePixelRatio || 1, 2),
        autoDensity: true,
        preserveDrawingBuffer: true,
      });

      if (destroyed) {
        app.destroy(true);
        return;
      }

      host.innerHTML = '';
      host.appendChild(app.canvas);
      pixiAppRef.current = app;

      if (screen === 'plaza') {
        const scene = new PlazaScene(app, {
          profile,
          onEnterDungeon: () => {
            setPhotoMode(false);
            setScreen('dungeon');
          },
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
          x: 610,
          y: 470,
          facing: 1,
          moving: false,
          appearance: profile.appearance,
        });
      } else if (screen === 'dungeon') {
        const scene = new DungeonScene(
          app,
          profile,
          (snap) => setDungeonHud(snap),
          () => {
            setProfile((prev) => (prev ? { ...prev, potions: Math.max(0, prev.potions - 1) } : prev));
          },
        );
        dungeonSceneRef.current = scene;
        scene.init();
      }
    })();

    return () => {
      destroyed = true;
      netRef.current?.disconnect();
      netRef.current = null;
      plazaSceneRef.current?.destroy();
      plazaSceneRef.current = null;
      dungeonSceneRef.current?.destroy();
      dungeonSceneRef.current = null;
      if (pixiAppRef.current) {
        pixiAppRef.current.destroy(true);
        pixiAppRef.current = null;
      }
    };
  }, [screen, dungeonRunId]);

  // Pause Plaza input while any modal is open, and allow Escape to close modals
  useEffect(() => {
    const anyModal = wardrobeOpen || inventoryOpen || shopOpen || questOpen;
    plazaSceneRef.current?.setInputPaused(anyModal);
    if (!anyModal) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setWardrobeOpen(false);
        setInventoryOpen(false);
        setShopOpen(false);
        setQuestOpen(false);
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [wardrobeOpen, inventoryOpen, shopOpen, questOpen]);

  // Live-update Plaza avatar when appearance/level changes without remounting PixiJS!
  useEffect(() => {
    if (screen === 'plaza' && profile && plazaSceneRef.current) {
      plazaSceneRef.current.updateSelfProfile(profile);
      netRef.current?.sendAppearance(profile.appearance, profile.nickname, profile.level);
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
    incrementQuest('dq_chat', 1);
  };

  const handleEmote = (emote: EmoteId) => {
    plazaSceneRef.current?.playSelfEmote(emote);
    netRef.current?.sendEmote(emote);
  };

  const handleSaveWardrobe = (
    nextAppearance: AvatarAppearance,
    nextNickname: string,
    nextBio: string,
    didDye: boolean,
  ) => {
    setProfile((prev) =>
      prev
        ? {
            ...prev,
            nickname: nextNickname,
            bio: nextBio,
            appearance: nextAppearance,
          }
        : prev,
    );
    if (didDye) incrementQuest('dq_dye', 1);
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
        next.appearance.outfit = oid;
      } else if (item.category === 'weapon') {
        const wid = item.targetId as WeaponId;
        if (!next.unlockedWeapons.includes(wid)) next.unlockedWeapons.push(wid);
        next.appearance.weapon = wid;
      } else if (item.category === 'accessory') {
        const aid = item.targetId as AccessoryId;
        if (!next.unlockedAccessories.includes(aid)) next.unlockedAccessories.push(aid);
        next.appearance.accessory = aid;
      } else if (item.category === 'consumable') {
        next.potions += 3;
      }
      audioManager.playCoin();
      return next;
    });
  };

  const handleClaimQuest = (questId: string) => {
    const def = DAILY_QUESTS.find((q) => q.id === questId);
    if (!def) return;
    setQuestProgress((prev) => ({
      ...prev,
      [questId]: { questId, current: def.target, claimed: true },
    }));
    setProfile((prev) =>
      prev
        ? {
            ...prev,
            gold: prev.gold + def.rewardGold,
            residualLight: prev.residualLight + def.rewardLight,
            starShards: prev.starShards + def.rewardShards,
          }
        : prev,
    );
    setWorldLight((w) => w + def.rewardLight);
    netRef.current?.sendContributeLight(def.rewardLight);
    audioManager.playCoin();
  };

  const handleEquipItem = (item: EquipmentItem) => {
    setProfile((prev) => {
      if (!prev) return prev;
      const curGear = prev.equippedGear ?? { weapon: null, armor: null, ring: null, necklace: null };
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

  const handleUnequipSlot = (slot: EquipSlot) => {
    setProfile((prev) => {
      if (!prev) return prev;
      const curGear = prev.equippedGear ?? { weapon: null, armor: null, ring: null, necklace: null };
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
    const curGear = profile.equippedGear ?? { weapon: null, armor: null, ring: null, necklace: null };
    const targetItem = isEquipped
      ? [curGear.weapon, curGear.armor, curGear.ring, curGear.necklace].find((i) => i?.id === itemId) ?? null
      : (profile.inventory ?? []).find((i) => i.id === itemId) ?? null;

    if (!targetItem) return { ok: false, msg: '대상 장비를 찾을 수 없습니다.' };
    const nextRow = ENHANCE_TABLE.find((r) => r.level === targetItem.enhanceLevel + 1);
    if (!nextRow) return { ok: false, msg: '이미 최대 강화(+10)입니다!' };
    const curStones = profile.enhanceStones ?? 0;
    if (profile.gold < nextRow.goldCost || curStones < nextRow.stoneCost) {
      return { ok: false, msg: '골드 또는 강화석이 부족합니다.' };
    }

    const success = Math.random() * 100 < nextRow.successRate;
    setProfile((prev) => {
      if (!prev) return prev;
      const updatedItem: EquipmentItem = {
        ...targetItem,
        enhanceLevel: success ? targetItem.enhanceLevel + 1 : targetItem.enhanceLevel,
      };
      const nextGear = { ...(prev.equippedGear ?? { weapon: null, armor: null, ring: null, necklace: null }) };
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
    return { ok: true, success: false, msg: `강화에 실패했지만 장비는 안전하게 유지되었습니다.` };
  };

  const handleDismantleItem = (itemId: string) => {
    setProfile((prev) => {
      if (!prev) return prev;
      const item = (prev.inventory ?? []).find((i) => i.id === itemId);
      if (!item) return prev;
      const meta = RARITY_META[item.rarity];
      audioManager.playCoin();
      return {
        ...prev,
        gold: prev.gold + meta.dismantleGold,
        enhanceStones: (prev.enhanceStones ?? 0) + meta.dismantleStones,
        inventory: (prev.inventory ?? []).filter((i) => i.id !== itemId),
      };
    });
  };

  const handleBulkDismantle = () => {
    setProfile((prev) => {
      if (!prev) return prev;
      let gainGold = 0;
      let gainStones = 0;
      const keep: EquipmentItem[] = [];
      for (const item of prev.inventory ?? []) {
        if (item.rarity === 'common' || item.rarity === 'uncommon') {
          const m = RARITY_META[item.rarity];
          gainGold += m.dismantleGold;
          gainStones += m.dismantleStones;
        } else {
          keep.push(item);
        }
      }
      if (gainGold === 0 && gainStones === 0) return prev;
      audioManager.playCoin();
      return {
        ...prev,
        gold: prev.gold + gainGold,
        enhanceStones: (prev.enhanceStones ?? 0) + gainStones,
        inventory: keep,
      };
    });
  };

  const handleRestoreCode = async (code: string): Promise<{ ok: boolean; msg: string }> => {
    try {
      const host = window.location.hostname || 'localhost';
      const res = await fetch(`http://${host}:2567/api/profile/${encodeURIComponent(code.toUpperCase())}`);
      const data = (await res.json()) as { ok: boolean; profile?: CharacterProfile; error?: string };
      if (!data.ok || !data.profile) return { ok: false, msg: data.error ?? '복구 코드를 찾을 수 없습니다.' };
      setProfile(data.profile);
      audioManager.playHeal();
      return { ok: true, msg: `✨ ${data.profile.nickname} (Lv.${data.profile.level}) 캐릭터를 복구했습니다!` };
    } catch {
      return { ok: false, msg: '서버에 연결할 수 없습니다.' };
    }
  };

  const handleExitDungeon = async (claimReward: boolean) => {
    const summary = dungeonSceneRef.current?.getSessionSummary();
    if (
      claimReward &&
      summary &&
      (summary.gold > 0 || summary.exp > 0 || summary.residualLight > 0 || summary.droppedItems.length > 0)
    ) {
      let grantedGold = summary.gold;
      let grantedExp = summary.exp;
      let grantedLight = summary.residualLight;
      let grantedShards = summary.starShards;
      let grantedStones = summary.enhanceStones;

      // Server-verified idempotent run settlement (with graceful offline fallback)
      try {
        const host = window.location.hostname || 'localhost';
        if (host !== 'localhost' && host !== '127.0.0.1') throw new Error('static');
        const res = await fetch(`http://${host}:2567/api/dungeon/settle`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            runId: summary.runId,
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
          if (data.ok && !data.duplicate) {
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

      setProfile((prev) => {
        if (!prev) return prev;
        let nextExp = prev.exp + grantedExp;
        let nextLvl = prev.level;
        let nextMaxExp = prev.maxExp;
        while (nextExp >= nextMaxExp) {
          nextExp -= nextMaxExp;
          nextLvl += 1;
          nextMaxExp = Math.round(nextMaxExp * 1.32);
        }
        const mergedInv = [...(prev.inventory ?? []), ...summary.droppedItems].slice(0, BAG_MAX_SLOTS);
        return {
          ...prev,
          level: nextLvl,
          exp: nextExp,
          maxExp: nextMaxExp,
          gold: prev.gold + grantedGold,
          residualLight: prev.residualLight + grantedLight,
          starShards: prev.starShards + grantedShards,
          enhanceStones: (prev.enhanceStones ?? 0) + grantedStones,
          inventory: mergedInv,
        };
      });
      setWorldLight((w) => w + grantedLight);
      netRef.current?.sendContributeLight(grantedLight);
      incrementQuest('dq_dungeon', 1);
      if (summary.bossDefeated) incrementQuest('dq_boss', 1);
    }
    setDungeonHud(null);
    setScreen('plaza');
  };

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

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#1E2944]">
      {/* Imperative PixiJS v8 Viewport */}
      <div ref={canvasHostRef} className="w-full h-full" />

      {/* Plaza HUD or Photo Mode */}
      {screen === 'plaza' && !photoMode && (
        <PlazaHUD
          profile={profile}
          worldLight={worldLight}
          onlineCount={onlineCount}
          wsConnected={wsConnected}
          sunsetActive={sunsetActive}
          bgmOn={bgmOn}
          chats={chats}
          claimableQuests={claimableQuests}
          onSendChat={handleSendChat}
          onEmote={handleEmote}
          onOpenWardrobe={() => setWardrobeOpen(true)}
          onOpenInventory={() => setInventoryOpen(true)}
          onOpenShop={() => setShopOpen(true)}
          onOpenQuests={() => setQuestOpen(true)}
          onOpenPhotoMode={() => {
            setPhotoMode(true);
            plazaSceneRef.current?.setZoom(1.25);
          }}
          onEnterDungeon={() => setScreen('dungeon')}
          onTriggerSunset={() => plazaSceneRef.current?.triggerGiantHandSunset()}
          onToggleBgm={() => setBgmOn(audioManager.toggleBgm())}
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
          profile={profile}
          hud={dungeonHud}
          onBasicAttack={() => dungeonSceneRef.current?.triggerBasicAttack()}
          onSkill={(idx) => dungeonSceneRef.current?.triggerSkill(idx)}
          onDash={() => dungeonSceneRef.current?.triggerDash()}
          onPotion={() => dungeonSceneRef.current?.triggerPotion()}
          onToggleAuto={() => dungeonSceneRef.current?.toggleAutoHunt()}
          onToggleSpeed={() => dungeonSceneRef.current?.toggleSpeed()}
          onTogglePause={() => dungeonSceneRef.current?.togglePause()}
          onExitPlaza={handleExitDungeon}
          onRetry={() => setDungeonRunId((n) => n + 1)}
        />
      )}

      {/* Modals */}
      {wardrobeOpen && (
        <WardrobeModal
          profile={profile}
          onClose={() => setWardrobeOpen(false)}
          onSave={handleSaveWardrobe}
        />
      )}

      {inventoryOpen && (
        <InventoryModal
          profile={profile}
          onClose={() => setInventoryOpen(false)}
          onEquip={handleEquipItem}
          onUnequip={handleUnequipSlot}
          onEnhance={handleEnhanceItem}
          onDismantleItem={handleDismantleItem}
          onBulkDismantle={handleBulkDismantle}
          onRestoreCode={handleRestoreCode}
        />
      )}

      {shopOpen && (
        <ShopCraftModal
          profile={profile}
          onClose={() => setShopOpen(false)}
          onBuyItem={handleBuyItem}
        />
      )}

      {questOpen && (
        <QuestModal
          worldLight={worldLight}
          questProgress={questProgress}
          onClose={() => setQuestOpen(false)}
          onClaim={handleClaimQuest}
        />
      )}
    </div>
  );
}
export default App;

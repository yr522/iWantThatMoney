import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as PIXI from 'pixi.js';
import type {
  AccessoryId,
  AvatarAppearance,
  CharacterProfile,
  ChatMessage,
  EmoteId,
  OutfitId,
  QuestProgress,
  ShopItemDef,
  WeaponId,
} from '@moratorium/shared';
import { DAILY_QUESTS } from '@moratorium/shared';
import { PlazaScene, type LightingMode } from './game/PlazaScene';
import { DungeonScene, type DungeonHudSnapshot } from './game/DungeonScene';
import { PlazaNetworkClient } from './network/plazaClient';
import { audioManager } from './game/audioManager';
import { TitleCreateScreen } from './components/TitleCreateScreen';
import { PlazaHUD } from './components/PlazaHUD';
import { DungeonHUD } from './components/DungeonHUD';
import { WardrobeModal } from './components/WardrobeModal';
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

  // Persist state
  useEffect(() => {
    if (profile) localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify(profile));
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
    const anyModal = wardrobeOpen || shopOpen || questOpen;
    plazaSceneRef.current?.setInputPaused(anyModal);
    if (!anyModal) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setWardrobeOpen(false);
        setShopOpen(false);
        setQuestOpen(false);
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [wardrobeOpen, shopOpen, questOpen]);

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

  const handleExitDungeon = (claimReward: boolean) => {
    const summary = dungeonSceneRef.current?.getSessionSummary();
    if (claimReward && summary && (summary.gold > 0 || summary.exp > 0 || summary.residualLight > 0)) {
      setProfile((prev) => {
        if (!prev) return prev;
        let nextExp = prev.exp + summary.exp;
        let nextLvl = prev.level;
        let nextMaxExp = prev.maxExp;
        while (nextExp >= nextMaxExp) {
          nextExp -= nextMaxExp;
          nextLvl += 1;
          nextMaxExp = Math.round(nextMaxExp * 1.35);
        }
        return {
          ...prev,
          level: nextLvl,
          exp: nextExp,
          maxExp: nextMaxExp,
          gold: prev.gold + summary.gold,
          residualLight: prev.residualLight + summary.residualLight,
          starShards: prev.starShards + summary.starShards,
        };
      });
      setWorldLight((w) => w + summary.residualLight);
      netRef.current?.sendContributeLight(summary.residualLight);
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

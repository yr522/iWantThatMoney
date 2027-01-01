import { useEffect, useRef, useState, type RefObject } from 'react';
import * as PIXI from 'pixi.js';
import { BOSS_ROSTER, DUNGEON_ZONES, FIELD_MAPS, RAID_ZONE_ID, type BossId, type CharacterProfile } from '@moratorium/shared';
import type { SceneLoad } from '../components/LoadingScreen';
import { loadPictures } from '../game/pictures';
import { prepareOpening, prepareRest } from '../game/preload';
import { innPictures, townPictures, zonePictures } from '../game/scenePictures';
import { PlazaScene } from '../game/PlazaScene';
import { giveUpHunt3D, isHunt3DPossible, isPlaza25DRequested, probeWebGLSupport } from '../game/plazaFeatureFlag';
import type { PlazaSceneController, PlazaSceneOptions } from '../game/plazaSceneTypes';
import { PIXI_CURSORS } from '../cursors';
import type { DungeonScene } from '../game/DungeonScene';
import type { HuntScene } from '../game/huntScene';
import { HuntSession } from '../hunt/huntSession';
import { BossRaidScene } from '../game/BossRaidScene';
import type { Practice3DScene, PracticeSceneController } from '../game/Practice3DScene';
import { raidPictures } from '../game/forestRaid/raidPictures';
import type { RaidRun } from './useRaid';
import type { StageViewportMetrics } from '../game/viewport';
import { PlazaNetworkClient } from '../network/plazaClient';
import type { usePlazaPlace } from './usePlazaPlace';
import type { OnlineSession } from '../network/online';
import type { ScreenMode } from './core';
import { graphicsPreset, type GraphicsQuality } from '../game/graphicsQuality';

/** Longest wait for the pictures of a place. After that it opens with what there is. */
const PATIENCE_MS = 25_000;
/** The rest of the bar is for building 수동 던전 and drawing its effects once out of sight. */
const RAID_PICTURES_SHARE = 0.6;
/** Building the woods and the effects takes a few seconds; past this it is stuck. */
const RAID_BUILD_MS = 45_000;
const within = (ms: number, job: Promise<unknown>) => Promise.race([job, new Promise((resolve) => setTimeout(resolve, ms))]);

interface SceneParts {
  session: OnlineSession | undefined;
  profile: CharacterProfile | null;
  screen: ScreenMode;
  graphicsQuality: GraphicsQuality;
  hunt: HuntSession | null;
  raid: RaidRun | null;
  /** Goes up for another try at the boss. */
  raidRunId: number;
  bossId: BossId;
  viewportMetrics: StageViewportMetrics;
  place: ReturnType<typeof usePlazaPlace>;
  canvasHostRef: RefObject<HTMLDivElement | null>;
  pixiAppRef: RefObject<PIXI.Application | null>;
  plazaSceneRef: RefObject<PlazaSceneController | null>;
  dungeonSceneRef: RefObject<HuntScene | null>;
  bossSceneRef: RefObject<BossRaidScene | null>;
  practiceSceneRef: RefObject<PracticeSceneController | null>;
  raidSceneRef: RefObject<Practice3DScene | null>;
  plazaReadyRef: RefObject<boolean>;
  plazaModalOpenRef: RefObject<boolean>;
  netRef: RefObject<PlazaNetworkClient | null>;
  huntRef: RefObject<HuntSession | null>;
  plazaOptions: () => PlazaSceneOptions;
  dungeonScene: (app: PIXI.Application, hunt: HuntSession) => DungeonScene;
  /** Fetches the 3D code first; what comes back builds the scene, which takes over the host at once. */
  dungeon3DScene: (host: HTMLElement, hunt: HuntSession, onFailure: (why: unknown) => void) => Promise<() => HuntScene>;
  bossScene: (app: PIXI.Application) => BossRaidScene;
  practiceScene: (app: PIXI.Application) => PracticeSceneController;
  practice3DScene: (host: HTMLElement) => Promise<PracticeSceneController>;
  /** Null when nobody waits for it any more. `onProgress` counts its own part. */
  raidScene: (host: HTMLElement, raid: RaidRun, wanted: () => boolean, onProgress: (done: number) => void) => Promise<Practice3DScene | null>;
  /** This device cannot show 수동 던전. */
  onRaidFailed: () => void;
}

/** Builds the picture for the current screen (Three.js for 2.5D fields, PixiJS for the rest) and takes it down again. Returns what is still being fetched for it. */
export function useGameScenes({
  session, profile, screen, graphicsQuality, hunt, raid, raidRunId, bossId, viewportMetrics, place, canvasHostRef, pixiAppRef, plazaSceneRef, dungeonSceneRef, bossSceneRef, practiceSceneRef, raidSceneRef,
  plazaReadyRef, plazaModalOpenRef, netRef, huntRef, plazaOptions, dungeonScene, dungeon3DScene, bossScene, practiceScene, practice3DScene, raidScene, onRaidFailed,
}: SceneParts): SceneLoad | null {
  const { innRoom, fromInnRef, plazaFieldMode, plazaFieldIdRef, activeFieldId, plazaPlaceSeqRef, serverSelfRef, plazaFallback2D, fallBackTo2D } = place;
  const [huntIsFlat, setHuntIsFlat] = useState(false);
  const want25DOutdoor =
    screen === 'plaza' &&
    innRoom === null &&
    !plazaFallback2D &&
    (activeFieldId !== 'solaris_plaza' || (session ? plazaFieldMode === 'field25d' : isPlaza25DRequested()));
  const want3DScene =
    want25DOutdoor ||
    screen === 'practice' ||
    screen === 'raid' ||
    (screen === 'dungeon' && !huntIsFlat && isHunt3DPossible());
  // Moving between the plaza, a room, or 2D/2.5D mode rebuilds the scene; PixiJS scenes (boss, inn, 2D) update live.
  const scene = [
    screen,
    raidRunId,
    screen === 'dungeon' ? hunt : screen === 'raid' ? raid : null,
    screen === 'plaza' ? (innRoom?.room ?? 0) : 0,
    screen === 'plaza' && innRoom === null ? plazaFieldMode : 'legacy2d',
    screen === 'dungeon' || screen === 'raid' ? false : plazaFallback2D,
    screen === 'dungeon' || screen === 'raid' ? null : activeFieldId,
    screen === 'dungeon' && huntIsFlat,
    want3DScene ? graphicsQuality : null,
  ];
  const [shown, setShown] = useState<unknown[]>([]);
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState(false);
  /** The first place after signing in also waits for what comes after it. */
  const openedRef = useRef(false);
  const ready = scene.every((part, i) => part === shown[i]);
  // Fetching takes a while, and the scene must start from the character as it is by then.
  const make = useRef({ plazaOptions, dungeonScene, dungeon3DScene, bossScene, practiceScene, practice3DScene, raidScene, onRaidFailed });
  make.current = { plazaOptions, dungeonScene, dungeon3DScene, bossScene, practiceScene, practice3DScene, raidScene, onRaidFailed };

  // Mount & manage PixiJS v8 / Three.js 2.5D scenes cleanly
  useEffect(() => {
    if (screen === 'title' || !profile || !canvasHostRef.current) return;

    let destroyed = false;
    setProgress(0);
    setShown([]);
    setFailed(false);
    const wanted = () => !destroyed;
    /** `share`: how much of the bar the pictures are. */
    const fetchFor = async (pictures: string[], share = 1) => {
      const onProgress = (done: number) => !destroyed && setProgress(done * share);
      if (openedRef.current) return void (await within(PATIENCE_MS, loadPictures(pictures, onProgress, wanted)));
      let waiting = true;
      await within(PATIENCE_MS, prepareOpening(pictures, profile.level, onProgress, () => waiting && !destroyed));
      waiting = false; // what is left comes quietly, through prepareRest
    };
    const show = () => {
      if (destroyed) return;
      openedRef.current = true;
      setShown(scene);
      void prepareRest(profile.level);
    };
    const host = canvasHostRef.current;
    const want25DOutdoor =
      screen === 'plaza' &&
      innRoom === null &&
      !plazaFallback2D &&
      (activeFieldId !== 'solaris_plaza' || (session ? plazaFieldMode === 'field25d' : isPlaza25DRequested()));

    if (want25DOutdoor) {
      if (!probeWebGLSupport()) {
        console.warn('[plaza] hardware WebGL unavailable, falling back to legacy 2D');
        fallBackTo2D('이 기기에서는 3D 가속이 꺼져 있어 기존 광장으로 열었어요.');
        return;
      }
      let field: PlazaSceneController | null = null;
      (async () => {
        try {
          const { Field25DScene, fieldPictures } = await import('../game/Field25DScene');
          await fetchFor(fieldPictures(FIELD_MAPS[plazaFieldIdRef.current]));
          if (destroyed) return;
          field = new Field25DScene(
            host,
            {
              ...make.current.plazaOptions(),
              // Taking the scene down loses the context too; that is no reason to fall back.
              onContextLost: () => {
                if (!destroyed) fallBackTo2D('3D 그래픽 연결이 끊겨 기존 광장으로 전환했어요.');
              },
            },
            plazaFieldIdRef.current,
          );
          plazaSceneRef.current = field;
          await field.init();
          if (destroyed) {
            field.destroy();
            if (plazaSceneRef.current === field) plazaSceneRef.current = null;
            return;
          }
          fromInnRef.current = false;
          field.setPlaceSeq(plazaPlaceSeqRef.current);
          if (serverSelfRef.current) {
            field.applyServerPosition({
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
          field.setInputPaused(plazaModalOpenRef.current);
          field.syncRemotePlayers(netRef.current?.players ?? []);
          netRef.current?.activateScene(plazaPlaceSeqRef.current);
          show();
          if (import.meta.env.DEV) {
            (window as unknown as { __moraScenes?: unknown }).__moraScenes = {
              plaza: field,
              dungeon: dungeonSceneRef.current,
              boss: bossSceneRef.current,
              hunt: huntRef.current,
            };
          }
        } catch (err) {
          console.warn('[plaza] 2.5D scene failed to initialize, falling back to legacy 2D', err);
          field?.destroy();
          if (plazaSceneRef.current === field) plazaSceneRef.current = null;
          if (!destroyed) {
            fallBackTo2D('2.5D 화면 초기화에 실패해 기존 광장으로 전환했어요.');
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

    if (screen === 'practice' && probeWebGLSupport()) {
      let practice3d: PracticeSceneController | null = null;
      (async () => {
        try {
          practice3d = await make.current.practice3DScene(host);
          if (destroyed) {
            practice3d.destroy();
            return;
          }
          practiceSceneRef.current = practice3d;
          practice3d.init();
          show();
        } catch (err) {
          console.error('[practice3d] failed to initialize', err);
          practice3d?.destroy();
          if (practiceSceneRef.current === practice3d) practiceSceneRef.current = null;
          if (!destroyed) setFailed(true);
        }
      })();

      return () => {
        destroyed = true;
        practiceSceneRef.current?.destroy();
        practiceSceneRef.current = null;
      };
    }

    if (screen === 'raid') {
      if (!raid) return;
      if (!probeWebGLSupport()) {
        make.current.onRaidFailed();
        return;
      }
      let late = false;
      (async () => {
        await fetchFor(raidPictures(), RAID_PICTURES_SHARE);
        if (destroyed) return;
        const built = await Promise.race([
          make.current.raidScene(host, raid, () => !destroyed && !late, (done) => !destroyed && setProgress(RAID_PICTURES_SHARE + done * (1 - RAID_PICTURES_SHARE))),
          new Promise<never>((_, reject) => setTimeout(() => reject(new Error('it took too long')), RAID_BUILD_MS)),
        ]);
        if (destroyed || !built) return;
        raidSceneRef.current = built;
        built.start();
        show();
      })().catch((err) => {
        late = true; // whatever still comes is thrown away
        if (destroyed) return;
        console.error('[raid] could not be opened', err);
        setFailed(true);
      });

      return () => {
        destroyed = true;
        raidSceneRef.current?.destroy();
        raidSceneRef.current = null;
      };
    }

    if (screen === 'dungeon' && hunt && !huntIsFlat && isHunt3DPossible()) {
      let road: HuntScene | null = null;
      const goFlat = (why: unknown) => {
        if (destroyed) return;
        console.warn('[hunt] 3D road unavailable, showing the flat one', why);
        giveUpHunt3D();
        setHuntIsFlat(true);
      };
      (async () => {
        try {
          // The hunt itself does not wait: the character already fights on its own.
          await fetchFor(zonePictures(hunt.engine.zone));
          if (destroyed) return;
          const build = await make.current.dungeon3DScene(host, hunt, goFlat);
          // By now another scene may own the host.
          if (destroyed) return;
          road = build();
          dungeonSceneRef.current = road;
          await within(5000, road.backdropReady);
          if (destroyed) return;
          road.init();
          show();
          if (import.meta.env.DEV) {
            (window as unknown as { __moraScenes?: unknown }).__moraScenes = { plaza: null, dungeon: road, boss: null, hunt: huntRef.current };
          }
        } catch (err) {
          road?.destroy();
          if (dungeonSceneRef.current === road) dungeonSceneRef.current = null;
          goFlat(err);
        }
      })();

      return () => {
        destroyed = true;
        if (import.meta.env.DEV) delete (window as unknown as { __moraScenes?: unknown }).__moraScenes;
        dungeonSceneRef.current?.destroy();
        dungeonSceneRef.current = null;
      };
    }

    const app = new PIXI.Application();

    const pictures =
      screen === 'dungeon' && hunt ? zonePictures(hunt.engine.zone) : screen !== 'plaza' ? [] : innRoom !== null ? innPictures() : townPictures();

    (async () => {
      const fetching = fetchFor(pictures);
      const preset = graphicsPreset();
      const res = Math.min(window.devicePixelRatio || 1, preset.maxPixelRatio);
      await app.init({
        width: host.clientWidth || viewportMetrics.stageWidth,
        height: host.clientHeight || viewportMetrics.stageHeight,
        backgroundColor: 0x151413,
        antialias: res < 1.5,
        resolution: res,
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
      app.renderer.resolution = res;
      app.ticker.maxFPS = preset.everyFrame ? 0 : 60;
      app.renderer.resize(latestW, latestH);
      app.stage.hitArea = app.screen;

      if (screen === 'plaza') {
        await fetching;
        if (destroyed) return;
        const plaza = new PlazaScene(app, make.current.plazaOptions());
        fromInnRef.current = false;
        plazaSceneRef.current = plaza;
        await plaza.init();

        if (destroyed) return;
        plaza.setPlaceSeq(plazaPlaceSeqRef.current);
        plazaReadyRef.current = true;
        // A window may be open while the place changes around it.
        plaza.setInputPaused(plazaModalOpenRef.current);
        plaza.syncRemotePlayers(netRef.current?.players ?? []);
        netRef.current?.activateScene(plazaPlaceSeqRef.current);
      } else if (screen === 'dungeon' && hunt) {
        // The hunt itself does not wait: the character already fights on its own.
        await fetching;
        if (destroyed) return;
        const dungeon = make.current.dungeonScene(app, hunt);
        dungeonSceneRef.current = dungeon;
        dungeon.init();
        await within(5000, dungeon.backdropReady);
        if (destroyed) return;
      } else if (screen === 'boss') {
        bossSceneRef.current = make.current.bossScene(app);
        bossSceneRef.current.init();
      } else if (screen === 'practice') {
        practiceSceneRef.current = make.current.practiceScene(app);
        practiceSceneRef.current.init();
      }
      show();
      // Dev-only inspection handle for in-browser QA (stripped from production builds).
      if (import.meta.env.DEV) {
        (window as unknown as { __moraScenes?: unknown }).__moraScenes = {
          plaza: plazaSceneRef.current,
          dungeon: dungeonSceneRef.current,
          boss: bossSceneRef.current,
          hunt: huntRef.current,
        };
      }
    })().catch((err) => {
      if (destroyed) return;
      console.error('[scene] could not be opened', err);
      setFailed(true);
    });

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
      practiceSceneRef.current?.destroy();
      practiceSceneRef.current = null;
      if (pixiAppRef.current) {
        pixiAppRef.current.destroy(true);
        pixiAppRef.current = null;
      }
    };
  }, scene);

  // Live update PixiJS resolution and FPS cap when graphics quality changes during an active Boss Raid.
  useEffect(() => {
    const app = pixiAppRef.current;
    if (!app?.renderer) return;
    const preset = graphicsPreset();
    const res = Math.min(window.devicePixelRatio || 1, preset.maxPixelRatio);
    if (app.renderer.resolution !== res) {
      app.renderer.resolution = res;
      const host = canvasHostRef.current;
      if (host) {
        app.renderer.resize(host.clientWidth || viewportMetrics.stageWidth, host.clientHeight || viewportMetrics.stageHeight);
        app.stage.hitArea = app.screen;
      }
    }
    app.ticker.maxFPS = preset.everyFrame ? 0 : 60;
  }, [graphicsQuality, pixiAppRef, canvasHostRef, viewportMetrics.stageWidth, viewportMetrics.stageHeight]);

  if (screen === 'title' || !profile || ready) return null;
  const title =
    screen === 'practice' ? '스킬 연습장'
    : screen === 'boss' ? BOSS_ROSTER[bossId].name
    : screen === 'dungeon' ? (hunt?.engine.zone.name ?? '던전')
    : screen === 'raid' ? DUNGEON_ZONES[RAID_ZONE_ID].name
    : innRoom !== null ? `낮잠 여관 ${innRoom.room}호실`
    : FIELD_MAPS[activeFieldId].name;
  return { title, progress, failed, opening: !openedRef.current };
}

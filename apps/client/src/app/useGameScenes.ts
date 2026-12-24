import { useEffect, type RefObject } from 'react';
import * as PIXI from 'pixi.js';
import type { CharacterProfile } from '@moratorium/shared';
import { PlazaScene } from '../game/PlazaScene';
import { isPlaza25DRequested, probeWebGLSupport } from '../game/plazaFeatureFlag';
import type { PlazaSceneController, PlazaSceneOptions } from '../game/plazaSceneTypes';
import { PIXI_CURSORS } from '../cursors';
import { DungeonScene } from '../game/DungeonScene';
import { HuntSession } from '../hunt/huntSession';
import { BossRaidScene } from '../game/BossRaidScene';
import type { StageViewportMetrics } from '../game/viewport';
import { PlazaNetworkClient } from '../network/plazaClient';
import type { usePlazaPlace } from './usePlazaPlace';
import type { OnlineSession } from '../network/online';
import type { ScreenMode } from './core';

interface SceneParts {
  session: OnlineSession | undefined;
  profile: CharacterProfile | null;
  screen: ScreenMode;
  hunt: HuntSession | null;
  /** Goes up for another try at the boss. */
  raidRunId: number;
  viewportMetrics: StageViewportMetrics;
  place: ReturnType<typeof usePlazaPlace>;
  canvasHostRef: RefObject<HTMLDivElement | null>;
  pixiAppRef: RefObject<PIXI.Application | null>;
  plazaSceneRef: RefObject<PlazaSceneController | null>;
  dungeonSceneRef: RefObject<DungeonScene | null>;
  bossSceneRef: RefObject<BossRaidScene | null>;
  plazaReadyRef: RefObject<boolean>;
  plazaModalOpenRef: RefObject<boolean>;
  netRef: RefObject<PlazaNetworkClient | null>;
  huntRef: RefObject<HuntSession | null>;
  plazaOptions: () => PlazaSceneOptions;
  dungeonScene: (app: PIXI.Application, hunt: HuntSession) => DungeonScene;
  bossScene: (app: PIXI.Application) => BossRaidScene;
}

/** Builds the picture for the current screen (Three.js for 2.5D fields, PixiJS for the rest) and takes it down again. */
export function useGameScenes({
  session, profile, screen, hunt, raidRunId, viewportMetrics, place, canvasHostRef, pixiAppRef, plazaSceneRef, dungeonSceneRef, bossSceneRef,
  plazaReadyRef, plazaModalOpenRef, netRef, huntRef, plazaOptions, dungeonScene, bossScene,
}: SceneParts): void {
  const { innRoom, fromInnRef, plazaFieldMode, plazaFieldIdRef, activeFieldId, plazaPlaceSeqRef, serverSelfRef, plazaFallback2D, fallBackTo2D } = place;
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

    if (want25DOutdoor) {
      if (!probeWebGLSupport()) {
        console.warn('[plaza] hardware WebGL unavailable, falling back to legacy 2D');
        fallBackTo2D('이 기기에서는 3D 가속이 꺼져 있어 기존 광장으로 열었어요.');
        return;
      }
      let scene: PlazaSceneController | null = null;
      (async () => {
        try {
          const { Field25DScene } = await import('../game/Field25DScene');
          if (destroyed) return;
          scene = new Field25DScene(
            host,
            {
              ...plazaOptions(),
              // Taking the scene down loses the context too; that is no reason to fall back.
              onContextLost: () => {
                if (!destroyed) fallBackTo2D('3D 그래픽 연결이 끊겨 기존 광장으로 전환했어요.');
              },
            },
            plazaFieldIdRef.current,
          );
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
        const scene = new PlazaScene(app, plazaOptions());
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
        dungeonSceneRef.current = dungeonScene(app, hunt);
        dungeonSceneRef.current.init();
      } else if (screen === 'boss') {
        bossSceneRef.current = bossScene(app);
        bossSceneRef.current.init();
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
}

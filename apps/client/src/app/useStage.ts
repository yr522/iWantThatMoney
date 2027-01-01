import type { ScreenMode } from './core';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { applyStageCssVars, computeStageViewport, VIEWPORT_POLICIES, type StageViewportMetrics } from '../game/viewport';

interface StageRefs {
  outerShellRef: RefObject<HTMLDivElement | null>;
  stageFrameRef: RefObject<HTMLDivElement | null>;
}

/** How large the game is drawn in this window. `onResize` gets the new size in CSS pixels. */
export function useStage(screen: ScreenMode, { outerShellRef, stageFrameRef }: StageRefs, onResize: (width: number, height: number) => void): StageViewportMetrics {
  const onResizeRef = useRef(onResize);
  onResizeRef.current = onResize;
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
        : screen === 'dungeon' || screen === 'raid' || screen === 'practice'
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
      onResizeRef.current(next.stageWidth, next.stageHeight);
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

  return viewportMetrics;
}

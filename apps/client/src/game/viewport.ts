export interface ViewportPolicy {
  baseHeight: number;
  minAspect: number;
  maxAspect: number;
}

export interface StageViewportMetrics {
  /** Outer browser container size (CSS px) */
  windowWidth: number;
  windowHeight: number;
  /** Clamped game stage frame size (CSS px) — canvas & HUD live inside this box */
  stageWidth: number;
  stageHeight: number;
  /** Logical world dimensions (height fixed to baseHeight, width clamped by aspect) */
  logicalWidth: number;
  logicalHeight: number;
  /** Uniform scale factor from logical coordinates -> CSS stage pixels */
  stageScale: number;
  /** Stepped UI scale factor (avoids layout jitter & subpixel text blur while dragging) */
  uiScale: number;
  /** Current clamped aspect ratio */
  aspect: number;
}

export const VIEWPORT_POLICIES: Record<'plaza' | 'dungeon' | 'boss', ViewportPolicy> = {
  // Height-locked (720), fluid width between 4:3 and 21:9 (pillarbox beyond 21:9)
  plaza: { baseHeight: 720, minAspect: 4 / 3, maxAspect: 21 / 9 },
  dungeon: { baseHeight: 720, minAspect: 4 / 3, maxAspect: 21 / 9 },
  // Strict 16:9 for fair boss telegraph framing across all monitors
  boss: { baseHeight: 720, minAspect: 16 / 9, maxAspect: 16 / 9 },
};

/**
 * Computes stepped UI scale based on stage height so text stays sharp and
 * dragging the browser window never causes continuous jitter.
 */
export function computeSteppedUiScale(stageHeight: number): number {
  if (stageHeight < 560) return 0.95;
  if (stageHeight < 860) return 1.15;
  if (stageHeight < 1080) return 1.3;
  return 1.4;
}

/**
 * Computes the clamped stage frame & logical viewport dimensions.
 * Guarantees:
 * - Stretching horizontally past maxAspect (21:9) adds clean pillarboxes instead of distorting/widening view.
 * - Shrinking below minAspect (4:3, or 16:9 for boss) adds clean letterboxes instead of clipping.
 * - On mobile portrait (< 640px wide), allows natural full-width fit so touch UI remains usable.
 */
export function computeStageViewport(
  windowWidth: number,
  windowHeight: number,
  policy: ViewportPolicy,
): StageViewportMetrics {
  const safeW = Math.max(320, Math.floor(windowWidth));
  const safeH = Math.max(320, Math.floor(windowHeight));
  const rawAspect = safeW / safeH;

  // Mobile portrait fallback: fill viewport naturally so mobile HUD remains responsive
  const isMobilePortrait = safeW < 640 && rawAspect < 1;
  if (isMobilePortrait) {
    const logicalHeight = policy.baseHeight;
    const logicalWidth = Math.max(480, Math.round(logicalHeight * rawAspect));
    return {
      windowWidth: safeW,
      windowHeight: safeH,
      stageWidth: safeW,
      stageHeight: safeH,
      logicalWidth,
      logicalHeight,
      stageScale: safeH / logicalHeight,
      uiScale: 0.92,
      aspect: rawAspect,
    };
  }

  let stageWidth = safeW;
  let stageHeight = safeH;

  if (rawAspect > policy.maxAspect) {
    // Ultrawide horizontal stretch -> cap width to maxAspect (pillarbox left/right)
    stageHeight = safeH;
    stageWidth = Math.floor(safeH * policy.maxAspect);
  } else if (rawAspect < policy.minAspect) {
    // Tall/narrow window -> cap height to minAspect (letterbox top/bottom)
    stageWidth = safeW;
    stageHeight = Math.floor(safeW / policy.minAspect);
  }

  const aspect = stageWidth / stageHeight;
  const logicalHeight = policy.baseHeight;
  const logicalWidth = Math.round(logicalHeight * aspect);
  const stageScale = stageHeight / logicalHeight;
  const uiScale = computeSteppedUiScale(stageHeight);

  return {
    windowWidth: safeW,
    windowHeight: safeH,
    stageWidth,
    stageHeight,
    logicalWidth,
    logicalHeight,
    stageScale,
    uiScale,
    aspect,
  };
}

/**
 * Safe horizontal camera calculation:
 * - When the visible logical world width >= worldWidth, centers the world cleanly (no negative clamp!).
 * - Otherwise follows targetX smoothly clamped to [0, worldWidth - viewWorldWidth].
 */
export function computeClampedCameraX(
  targetX: number,
  worldWidth: number,
  viewWorldWidth: number,
): number {
  if (viewWorldWidth >= worldWidth) {
    return (worldWidth - viewWorldWidth) * 0.5;
  }
  return Math.max(0, Math.min(worldWidth - viewWorldWidth, targetX - viewWorldWidth * 0.5));
}

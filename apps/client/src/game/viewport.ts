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
  /** Stage frame offset inside the outer shell (CSS px) — flex-centered pillar/letterbox gutter */
  stageX: number;
  stageY: number;
  /**
   * Design unit `u`: how many real CSS px one 1280×720 design-px occupies on the current stage.
   * u = min(stageHeight / 720, stageWidth / 1280). Mirrors CSS `--u` (index.css).
   */
  uiUnit: number;
  /** Continuous root font-size (px) = clamp(13, 16 * u, 22), rounded to 0.5px for crisp text */
  rootFontPx: number;
  /** rootFontPx / 16 — kept for legacy `--ui-scale` consumers */
  uiScale: number;
  /** Current clamped aspect ratio */
  aspect: number;
}

/** Reference design canvas — all HUD mockups are authored at 1280×720 */
export const UI_DESIGN_WIDTH = 1280;
export const UI_DESIGN_HEIGHT = 720;
/** Root font-size clamp (px). Min keeps text legible on tiny windows / mobile. */
export const UI_FONT_BASE_PX = 16;
export const UI_FONT_MIN_PX = 13;
export const UI_FONT_MAX_PX = 22;

/** u = min(gh / 720, gw / 1280) */
export function computeUiUnit(stageWidth: number, stageHeight: number): number {
  return Math.min(stageHeight / UI_DESIGN_HEIGHT, stageWidth / UI_DESIGN_WIDTH);
}

/** clamp(13px, 16 * u, 22px), snapped to 0.5px to avoid sub-pixel text shimmer while dragging */
export function computeRootFontPx(uiUnit: number): number {
  const raw = Math.min(UI_FONT_MAX_PX, Math.max(UI_FONT_MIN_PX, UI_FONT_BASE_PX * uiUnit));
  return Math.round(raw * 2) / 2;
}

/**
 * Writes stage geometry to CSS custom properties (--gx/--gy/--gw/--gh) on the given
 * elements so pure-CSS `--u` (index.css) can derive the HUD design unit.
 */
export function applyStageCssVars(metrics: StageViewportMetrics, ...targets: Array<HTMLElement | null | undefined>): void {
  for (const el of targets) {
    if (!el) continue;
    el.style.setProperty('--gx', `${metrics.stageX}px`);
    el.style.setProperty('--gy', `${metrics.stageY}px`);
    el.style.setProperty('--gw', `${metrics.stageWidth}px`);
    el.style.setProperty('--gh', `${metrics.stageHeight}px`);
  }
}

export const VIEWPORT_POLICIES: Record<'plaza' | 'dungeon' | 'boss', ViewportPolicy> = {
  // Height-locked (720), fluid width between 4:3 and 21:9 (pillarbox beyond 21:9)
  plaza: { baseHeight: 720, minAspect: 4 / 3, maxAspect: 21 / 9 },
  dungeon: { baseHeight: 720, minAspect: 4 / 3, maxAspect: 21 / 9 },
  // Strict 16:9 for fair boss telegraph framing across all monitors
  boss: { baseHeight: 720, minAspect: 16 / 9, maxAspect: 16 / 9 },
};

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
    const uiUnit = computeUiUnit(safeW, safeH);
    const rootFontPx = computeRootFontPx(uiUnit);
    return {
      windowWidth: safeW,
      windowHeight: safeH,
      stageWidth: safeW,
      stageHeight: safeH,
      logicalWidth,
      logicalHeight,
      stageScale: safeH / logicalHeight,
      stageX: 0,
      stageY: 0,
      uiUnit,
      rootFontPx,
      uiScale: rootFontPx / UI_FONT_BASE_PX,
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
  const uiUnit = computeUiUnit(stageWidth, stageHeight);
  const rootFontPx = computeRootFontPx(uiUnit);

  return {
    windowWidth: safeW,
    windowHeight: safeH,
    stageWidth,
    stageHeight,
    logicalWidth,
    logicalHeight,
    stageScale,
    stageX: Math.max(0, Math.floor((safeW - stageWidth) / 2)),
    stageY: Math.max(0, Math.floor((safeH - stageHeight) / 2)),
    uiUnit,
    rootFontPx,
    uiScale: rootFontPx / UI_FONT_BASE_PX,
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

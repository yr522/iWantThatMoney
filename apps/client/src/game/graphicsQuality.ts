/** How much is drawn. Applies across 3D fields, hunting roads, practice arena, and PixiJS scenes. */

export type GraphicsQuality = 'low' | 'mid' | 'high';

export interface GraphicsPreset {
  /** Most device pixels per CSS pixel. */
  maxPixelRatio: number;
  /** Lamps lit at once. */
  lamps: number;
  /** Share of the particles. */
  particles: number;
  shadows: boolean;
  /** Blurred things passing right in front of the camera. */
  closeUps: boolean;
  /** Size of what water and wet stones reflect, next to the screen; 0: they reflect nothing. */
  mirror: number;
  /** Sunlight on the edges of people and enemies. */
  rim: boolean;
  /** False: fast screens (120 Hz and more) get every second picture, which spares the battery. */
  everyFrame: boolean;
}

export const QUALITY_PRESETS: Record<GraphicsQuality, GraphicsPreset> = {
  low: { maxPixelRatio: 1, lamps: 4, particles: 0.3, shadows: false, closeUps: false, mirror: 0, rim: false, everyFrame: false },
  mid: { maxPixelRatio: 1.5, lamps: 8, particles: 0.6, shadows: true, closeUps: true, mirror: 0.35, rim: true, everyFrame: false },
  high: { maxPixelRatio: 2, lamps: 14, particles: 1, shadows: true, closeUps: true, mirror: 0.5, rim: true, everyFrame: true },
};

/** Set to false to let the choice in the settings window take effect. Until then every device gets what suits it. */
export const QUALITY_LOCKED: boolean = false;

/** Pictures closer together than this (ms) come from a >90 Hz display; skipped when `everyFrame` is false. */
export const FAST_FRAME_MS = 10.5;

const STORAGE_KEY = 'moratorium_graphics_quality_v1';

export const defaultQuality = (): GraphicsQuality =>
  typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches ? 'mid' : 'high';

export function storedQuality(): GraphicsQuality {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw === 'low' || raw === 'mid' || raw === 'high' ? raw : defaultQuality();
  } catch {
    return defaultQuality();
  }
}

export function storeQuality(quality: GraphicsQuality) {
  try {
    window.localStorage.setItem(STORAGE_KEY, quality);
  } catch {
    // storage unavailable: stays as it is
  }
}

/** What to draw with right now. Read once when a scene opens. */
export const graphicsPreset = (locked = QUALITY_LOCKED): GraphicsPreset => QUALITY_PRESETS[locked ? defaultQuality() : storedQuality()];

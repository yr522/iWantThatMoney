import type { SolarisVfxOptions, SolarisVfxOverlay } from './SolarisVfxOverlay';

/**
 * Loads the skill effect overlay in its own chunk, so Three.js stays out of the main bundle. Resolves to null
 * when the chunk or WebGL is unavailable; the scene then keeps its Pixi effects and combat is unchanged.
 */
export async function loadSolarisVfx(host: HTMLElement | null | undefined, opts?: SolarisVfxOptions): Promise<SolarisVfxOverlay | null> {
  if (!host) return null;
  try {
    const { mountSolarisVfxOverlay } = await import('./SolarisVfxOverlay');
    return mountSolarisVfxOverlay(host, opts);
  } catch (err) {
    console.warn('[vfx] skill overlay unavailable', err);
    return null;
  }
}

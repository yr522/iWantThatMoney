/**
 * Feature flag for the 2.5D Three.js outdoor field engine (docs/24-plaza-25d.md §4).
 *
 * Priority:
 * 1. URL query override (`?plaza=25d` / `?plaza=2d`)
 * 2. Build-time env (`VITE_PLAZA_25D=0` / `VITE_PLAZA_25D=1`)
 * 3. Default `true` (2.5D Three.js outdoor field is the default; use `?plaza=2d` for legacy 2D fallback)
 */
export function isPlaza25DRequested(): boolean {
  if (typeof window !== 'undefined') {
    const param = new URLSearchParams(window.location.search).get('plaza');
    if (param === '25d') return true;
    if (param === '2d') return false;
  }
  if (import.meta.env.VITE_PLAZA_25D === '0') return false;
  if (import.meta.env.VITE_PLAZA_25D === '1') return true;
  return true;
}

let huntIn3D: boolean | null = null;
/** Whether hunts are shown in 3D here. Asked for often, so the answer is kept; `false` after 3D has failed once. */
export function isHunt3DPossible(): boolean {
  huntIn3D ??= new URLSearchParams(window.location.search).get('hunt') !== '2d' && probeWebGLSupport();
  return huntIn3D;
}
export function giveUpHunt3D() {
  huntIn3D = false;
}

/** Lightweight hardware-accelerated WebGL probe called before lazy-loading Three.js. */
export function probeWebGLSupport(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const opts: WebGLContextAttributes = { failIfMajorPerformanceCaveat: true };
    const ctx =
      (canvas.getContext('webgl2', opts) as WebGL2RenderingContext | null) ??
      (canvas.getContext('webgl', opts) as WebGLRenderingContext | null);
    if (!ctx) return false;
    ctx.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

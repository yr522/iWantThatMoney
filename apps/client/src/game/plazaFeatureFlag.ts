/**
 * Feature flag for opting into the 2.5D Three.js outdoor field engine (docs/24-plaza-25d.md §4).
 *
 * Priority:
 * 1. URL query override (`?plaza=25d` / `?plaza=2d`)
 * 2. Build-time env (`VITE_PLAZA_25D=1`)
 * 3. Default `false` (legacy 2D Pixi plaza remains the safe baseline until staged rollout)
 */
export function isPlaza25DRequested(): boolean {
  if (typeof window !== 'undefined') {
    const param = new URLSearchParams(window.location.search).get('plaza');
    if (param === '25d') return true;
    if (param === '2d') return false;
  }
  return import.meta.env.VITE_PLAZA_25D === '1';
}

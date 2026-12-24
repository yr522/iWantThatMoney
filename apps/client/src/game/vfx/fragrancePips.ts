import type * as PIXI from 'pixi.js';

const PIP_W = 7;
const PIP_H = 10;
const PIP_GAP = 3;
const PIP_FILL = 0xa855f7;
const PIP_FULL = 0xd8b4fe;
const PIP_INK = 0x15101f;
const PIP_SHINE = 0xfaf5ff;

/**
 * 마녀 [향기] stacks as small crisp diamonds (1..3) centred over a target, bottom edge at `y`.
 * At full stacks the pips turn lavender so "ready to bloom" reads at a glance. Clears when `stacks` is 0.
 */
export function drawFragrancePips(g: PIXI.Graphics, stacks: number, y: number) {
  g.clear();
  const n = Math.max(0, Math.min(3, Math.floor(stacks)));
  if (n === 0) return;
  const total = n * PIP_W + (n - 1) * PIP_GAP;
  const fill = n >= 3 ? PIP_FULL : PIP_FILL;
  for (let i = 0; i < n; i++) {
    const cx = -total / 2 + PIP_W / 2 + i * (PIP_W + PIP_GAP);
    const top = y - PIP_H;
    g.poly([cx, top, cx + PIP_W / 2, top + PIP_H / 2, cx, y, cx - PIP_W / 2, top + PIP_H / 2])
      .fill(fill)
      .stroke({ color: PIP_INK, width: 1.5 });
    g.rect(cx - 1, top + 2.5, 1.5, 2).fill(PIP_SHINE);
  }
}

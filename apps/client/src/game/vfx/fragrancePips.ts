import type * as PIXI from 'pixi.js';
import type { SkillMarkId } from '@moratorium/shared';

const PIP_W = 7;
const PIP_H = 10;
const PIP_GAP = 3;
const PIP_FILL = 0xa855f7;
const PIP_FULL = 0xd8b4fe;
const PIP_INK = 0x15101f;
const PIP_SHINE = 0xfaf5ff;

const KNOT_FILL = 0xe11d48;
const KNOT_FULL = 0xf3c98b;
const KNOT_INK = 0x2a0a14;
const KNOT_SHINE = 0xfff8fa;

const SPIRIT_FILL = 0x22c55e;
const SPIRIT_INK = 0x111217;
const SPIRIT_SHINE = 0xbbf7d0;

/**
 * 마녀 [향기] stacks as small crisp diamonds (1..3) centred over a target, bottom edge at `y`.
 * At full stacks the pips turn lavender so "ready to bloom" reads at a glance. Clears when `stacks` is 0.
 */
export function drawFragrancePips(g: PIXI.Graphics, stacks: number, y: number) {
  drawMarkPips(g, 'fragrance', stacks, y);
}

/**
 * Draws 마녀 [향기] (purple diamonds), 큐피드 [붉은 매듭] (crimson heart-knots turning pastel gold at 3),
 * or 프리스트 [악령 낙인] (emerald rune diamond).
 */
export function drawMarkPips(g: PIXI.Graphics, markId: SkillMarkId, stacks: number, y: number) {
  g.clear();
  const n = Math.max(0, Math.min(3, Math.floor(stacks)));
  if (n === 0) return;
  const total = n * PIP_W + (n - 1) * PIP_GAP;
  if (markId === 'spirit_brand') {
    const cx = 0;
    const top = y - PIP_H - 1;
    g.poly([cx, top, cx + PIP_W * 0.7, top + (PIP_H + 1) / 2, cx, y, cx - PIP_W * 0.7, top + (PIP_H + 1) / 2])
      .fill(SPIRIT_FILL)
      .stroke({ color: SPIRIT_INK, width: 1.5 });
    g.rect(cx - 1.2, top + 3, 2.4, 3).fill(SPIRIT_SHINE);
    return;
  }
  if (markId === 'red_knot') {
    const fill = n >= 3 ? KNOT_FULL : KNOT_FILL;
    for (let i = 0; i < n; i++) {
      const cx = -total / 2 + PIP_W / 2 + i * (PIP_W + PIP_GAP);
      const top = y - PIP_H;
      // Crisp tiny heart-knot silhouette
      g.poly([
        cx,
        y,
        cx - PIP_W * 0.58,
        top + PIP_H * 0.44,
        cx - PIP_W * 0.34,
        top,
        cx,
        top + PIP_H * 0.24,
        cx + PIP_W * 0.34,
        top,
        cx + PIP_W * 0.58,
        top + PIP_H * 0.44,
      ])
        .fill(fill)
        .stroke({ color: KNOT_INK, width: 1.5 });
      g.rect(cx - 1.5, top + 2.5, 1.5, 1.5).fill(KNOT_SHINE);
    }
    return;
  }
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

import type * as PIXI from 'pixi.js';

/**
 * Single source of truth for combat & movement keybindings (uses KeyboardEvent.code
 * so Korean IME input mode never breaks key detection).
 */
export const COMBAT_KEYS = {
  /** Index = place on the skill bar (packages/shared/src/skills.ts). */
  SKILL_CODES: ['KeyA', 'KeyS', 'KeyR', 'Space', 'KeyD', 'KeyF'] as const,
  SKILL_LABELS: ['A', 'S', 'R', 'Space', 'D', 'F'] as const,

  POTION_CODES: ['KeyV'] as const,
  POTION_LABEL: 'V',
  MP_POTION_CODES: ['KeyB'] as const,
  MP_POTION_LABEL: 'B',

  BASIC_ATTACK_CODE: 'KeyZ',
  BASIC_ATTACK_LABEL: 'Z',

  MOVE_LEFT: ['ArrowLeft'] as const,
  MOVE_RIGHT: ['ArrowRight'] as const,
  MOVE_UP: ['ArrowUp'] as const,
  MOVE_DOWN: ['ArrowDown'] as const,
} as const;

/** Skill slot bound to a KeyboardEvent.code, or null when the key is not a skill key. */
export function skillSlotForCode(code: string): number | null {
  const slot = (COMBAT_KEYS.SKILL_CODES as readonly string[]).indexOf(code);
  return slot >= 0 ? slot : null;
}

export function isAnyCodePressed(keys: Set<string>, codes: readonly string[]): boolean {
  for (const c of codes) {
    if (keys.has(c)) return true;
  }
  return false;
}

/**
 * Shared overhead HP (red) + optional MP (blue, self-only) bar renderer.
 */
export function drawOverheadBars(
  g: PIXI.Graphics,
  yOffset: number,
  hpRatio: number,
  mpRatio: number | null,
  width = 56,
) {
  g.clear();
  const clampedHp = Math.max(0, Math.min(1, hpRatio));
  g.roundRect(-width / 2 - 1, yOffset - 1, width + 2, 8, 2).fill(0x181622);
  g.roundRect(-width / 2, yOffset, width * clampedHp, 6, 1.5).fill(0xef4444);

  if (mpRatio !== null) {
    const clampedMp = Math.max(0, Math.min(1, mpRatio));
    g.roundRect(-width / 2 - 1, yOffset + 8, width + 2, 6, 2).fill(0x181622);
    g.roundRect(-width / 2, yOffset + 9, width * clampedMp, 4, 1).fill(0x38bdf8);
  }
}

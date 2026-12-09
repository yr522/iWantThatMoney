import type * as PIXI from 'pixi.js';

/**
 * Single source of truth for combat & movement keybindings (uses KeyboardEvent.code
 * so Korean IME input mode never breaks key detection).
 */
export const COMBAT_KEYS = {
  SKILL_CODES: ['KeyZ', 'KeyX', 'KeyC'] as const,
  SKILL_LEGACY_CODES: ['Digit1', 'Digit2', 'Digit3'] as const,
  SKILL_LABELS: ['Z', 'X', 'C'] as const,

  POTION_CODES: ['KeyV', 'KeyR'] as const,
  POTION_LABEL: 'V',
  MP_POTION_CODES: ['KeyB'] as const,
  MP_POTION_LABEL: 'B',

  BASIC_ATTACK_CODE: 'KeyJ',
  BASIC_ATTACK_LABEL: 'J',

  DASH_CODES: ['Space', 'ShiftLeft', 'ShiftRight'] as const,
  DASH_LABEL: 'Space',

  MOVE_LEFT: ['KeyA', 'ArrowLeft'] as const,
  MOVE_RIGHT: ['KeyD', 'ArrowRight'] as const,
  MOVE_UP: ['KeyW', 'ArrowUp'] as const,
  MOVE_DOWN: ['KeyS', 'ArrowDown'] as const,
} as const;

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

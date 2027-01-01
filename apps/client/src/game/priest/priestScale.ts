/**
 * 성직자의 저울. Each 사령 skill tips it one step toward the heart on the left, each 신성 skill one step toward the golden
 * soul on the right. Basic attacks and the movement skill do not count.
 * Weighed all the way down, the scale is charged: the next skill takes the charge, stronger if it is the kind that side
 * strengthens, and the scale starts again from that skill's side.
 * Pure state: the skill runtime asks it for the strength of each cast.
 */

export type PriestSide = 'spirit' | 'holy';

/** Skills it takes from the middle to either end. */
export const PRIEST_SCALE_MAX = 3;
export const PRIEST_SIDE_NAME: Record<PriestSide, string> = { spirit: '악령', holy: '성스러움' };

/**
 * The user's design: 악령 strengthens the next attack, 성스러움 the next heal; a 성스러움 charge spent on an attack heals the
 * weakest of the party instead, as much as the prayer does (attack of the priest × this, rounded up).
 */
export const PRIEST_SCALE_RULES = {
  spiritDamageMult: 1.5,
  holyHealMult: 1.5,
  holyAttackHeal: 0.6,
} as const;

/** A side lights up when its skill is used. `count` tells one time from the next; `soft`: only a basic attack. */
export interface SideGlow {
  count: number;
  soft: boolean;
}

export interface PriestScaleView {
  /** steps: -3 = all the way down on the heart's side, 3 = on the soul's */
  value: number;
  /** the side the next skill is charged by */
  state: PriestSide | null;
  glow: Record<PriestSide, SideGlow>;
}

export interface PriestScaleHooks {
  entered(side: PriestSide): void;
  /** the charge of `side` went into a skill; `stronger`: the skill gained from it */
  spent(side: PriestSide, stronger: boolean): void;
}

const signOf = (side: PriestSide) => (side === 'holy' ? 1 : -1);

export class PriestScale {
  private value = 0;
  private state: PriestSide | null = null;
  private glow: Record<PriestSide, SideGlow> = { spirit: { count: 0, soft: false }, holy: { count: 0, soft: false } };

  constructor(private readonly hooks?: PriestScaleHooks) {}

  get view(): PriestScaleView {
    const { spirit, holy } = this.glow;
    return { value: this.value, state: this.state, glow: { spirit: { ...spirit }, holy: { ...holy } } };
  }

  /**
   * One cast; `side` null = a skill of both, which lights both sides and does not tip the scale.
   * Returns how many times as strong it is.
   */
  cast(side: PriestSide | null, { basic = false, heal = false } = {}): number {
    for (const s of side ? [side] : (['spirit', 'holy'] as const)) this.glow[s] = { count: this.glow[s].count + 1, soft: basic };
    if (basic) return 1;
    const charge = this.state;
    if (charge) {
      let mult: number = 1;
      if (charge === 'spirit' && !heal) mult = PRIEST_SCALE_RULES.spiritDamageMult;
      if (charge === 'holy' && heal) mult = PRIEST_SCALE_RULES.holyHealMult;
      this.state = null;
      this.value = side ? signOf(side) : 0;
      this.hooks?.spent(charge, mult > 1 || (charge === 'holy' && !heal));
      return mult;
    }
    if (!side) return 1;
    this.value = Math.max(-PRIEST_SCALE_MAX, Math.min(PRIEST_SCALE_MAX, this.value + signOf(side)));
    if (Math.abs(this.value) >= PRIEST_SCALE_MAX) {
      this.state = side;
      this.hooks?.entered(side);
    }
    return 1;
  }

  clear() {
    this.value = 0;
    this.state = null;
  }
}

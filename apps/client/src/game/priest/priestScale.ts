/**
 * 성직자의 저울. Each 사령 skill tips it one step toward the heart on the left, each 신성 skill one step toward the golden
 * soul on the right. Basic attacks do not count.
 * Weighed all the way down, the priest is in that state for a while; the first skill of the other side then hits far
 * harder, ends the state and throws the scale over.
 * Pure state: the skill runtime asks it for the strength of each cast.
 */

export type PriestSide = 'spirit' | 'holy';

/** Skills it takes from the middle to either end. */
export const PRIEST_SCALE_MAX = 3;
export const PRIEST_SIDE_NAME: Record<PriestSide, string> = { spirit: '악령', holy: '성스러움' };

/** All temporary; the user settles the balance later. */
export const PRIEST_SCALE_RULES = {
  stateSec: 8,
  /** strength of the skill that turns the scale over; it counts as the first step on its own side */
  turnMult: 1.6,
  /** 악령: everything hits harder and the basic attack comes faster */
  spiritDamageMult: 1.2,
  spiritBasicCooldownMult: 0.7,
  /** 성스러움: heals are stronger */
  holyHealMult: 1.5,
} as const;

/** A side lights up when its skill is used. `count` tells one time from the next; `soft`: only a basic attack. */
export interface SideGlow {
  count: number;
  soft: boolean;
}

export interface PriestScaleView {
  /** steps: -3 = all the way down on the heart's side, 3 = on the soul's */
  value: number;
  state: PriestSide | null;
  /** share of the state's time that is left */
  left: number;
  glow: Record<PriestSide, SideGlow>;
}

export interface PriestScaleHooks {
  entered(side: PriestSide): void;
  /** a skill of `side` has just turned the scale over */
  turned(side: PriestSide): void;
}

const signOf = (side: PriestSide) => (side === 'holy' ? 1 : -1);

export class PriestScale {
  private value = 0;
  private state: PriestSide | null = null;
  private remaining = 0;
  private glow: Record<PriestSide, SideGlow> = { spirit: { count: 0, soft: false }, holy: { count: 0, soft: false } };

  constructor(private readonly hooks?: PriestScaleHooks) {}

  get view(): PriestScaleView {
    const { spirit, holy } = this.glow;
    return { value: this.value, state: this.state, left: this.remaining / PRIEST_SCALE_RULES.stateSec, glow: { spirit: { ...spirit }, holy: { ...holy } } };
  }

  get basicCooldownMult(): number {
    return this.state === 'spirit' ? PRIEST_SCALE_RULES.spiritBasicCooldownMult : 1;
  }

  /**
   * One cast; `side` null = a skill of both, which lights both sides and leaves the scale alone.
   * Returns how many times as strong it is, with the state it was cast in.
   */
  cast(side: PriestSide | null, { basic = false, heal = false } = {}): number {
    const rules = PRIEST_SCALE_RULES;
    let mult = 1;
    if (this.state === 'spirit' && !heal) mult = rules.spiritDamageMult;
    if (this.state === 'holy' && heal) mult = rules.holyHealMult;
    if (!side) {
      for (const s of ['spirit', 'holy'] as const) this.glow[s] = { count: this.glow[s].count + 1, soft: false };
      return mult;
    }

    this.glow[side] = { count: this.glow[side].count + 1, soft: basic };
    if (basic) return mult;
    if (this.state) {
      if (side === this.state) return mult;
      this.state = null;
      this.remaining = 0;
      this.value = signOf(side);
      this.hooks?.turned(side);
      return mult * rules.turnMult;
    }
    this.value = Math.max(-PRIEST_SCALE_MAX, Math.min(PRIEST_SCALE_MAX, this.value + signOf(side)));
    if (Math.abs(this.value) >= PRIEST_SCALE_MAX) {
      this.state = side;
      this.remaining = rules.stateSec;
      this.hooks?.entered(side);
    }
    return mult;
  }

  tick(dt: number) {
    if (!this.state) return;
    this.remaining = Math.max(0, this.remaining - dt);
    if (this.remaining > 0) return;
    this.state = null;
    this.value = 0;
  }

  clear() {
    this.value = 0;
    this.state = null;
    this.remaining = 0;
  }
}

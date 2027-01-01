/**
 * 기사의 여명 게이지. 비어 있음 → 월야 → 여명, two stages filled one after the other.
 * Pure state: who fills or spends it is decided in `knightKit.ts`.
 */

export const DAWN_GAUGE_MAX = 100;
/** Gauge at which 월야 is complete; the rest of the way fills 여명. */
export const DAWN_GAUGE_MOON = 50;

/** 0 = nothing, 1 = 월야, 2 = 여명 */
export type DawnStage = 0 | 1 | 2;

export const DAWN_STAGE_NAME: Record<DawnStage, string> = { 0: '', 1: '월야', 2: '여명' };

/** What spending a stage takes out of the gauge. */
const STAGE_COST: Record<DawnStage, number> = { 0: 0, 1: DAWN_GAUGE_MOON, 2: DAWN_GAUGE_MAX };

export function dawnStageOf(value: number): DawnStage {
  if (value >= DAWN_GAUGE_MAX) return 2;
  return value >= DAWN_GAUGE_MOON ? 1 : 0;
}

export class DawnGauge {
  private amount = 0;

  get value(): number {
    return this.amount;
  }

  get stage(): DawnStage {
    return dawnStageOf(this.amount);
  }

  /** Returns the stage that was just reached, or null when it did not change. */
  add(amount: number): DawnStage | null {
    const before = this.stage;
    this.amount = Math.max(0, Math.min(DAWN_GAUGE_MAX, this.amount + amount));
    return this.stage > before ? this.stage : null;
  }

  fill(): DawnStage | null {
    return this.add(DAWN_GAUGE_MAX);
  }

  /** Spends the stage that is ready and returns it; what lies above 월야 stays when only 월야 is spent. */
  spend(): DawnStage {
    const { stage } = this;
    this.amount -= STAGE_COST[stage];
    return stage;
  }

  clear() {
    this.amount = 0;
  }
}

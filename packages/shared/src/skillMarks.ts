/**
 * Per-target skill marks (마녀 [향기]). Pure and scene-independent: the skill runtime owns one tracker,
 * scenes only read it to draw pips.
 */
export type SkillMarkId = 'fragrance' | 'red_knot' | 'spirit_brand';

export interface SkillMarkApply {
  id: SkillMarkId;
  /** stacks added per application */
  delta: number;
  max: number;
  /** refreshed on every successful application */
  durationSec: number;
  /** only adds while the target has fewer stacks than this (e.g. 향기 웅덩이 stops at 2) */
  capBelow?: number;
  /** only adds when the target already has at least 1 stack (e.g. 하트 연사 tightens an existing red knot) */
  requireExisting?: boolean;
}

export interface SkillMarkBloom {
  id: SkillMarkId;
  /** true = stacks are removed (개화 / 절단), false = they stay (공명 개화) */
  consume: boolean;
  /** bonus damage = ATK × this × stacks */
  bonusMultPerStack: number;
  /** extra crit chance (percentage points) when triggering bloom at 3 (max) stacks */
  critBonusAtMax?: number;
  /** self-only rhythm buff granted to the caster on sever (zero party effect) */
  selfBuff?: { sec: number; cdHastePct: number; moveSpeedPct: number };
}

export interface SkillMarkEntry {
  targetId: string;
  id: SkillMarkId;
  stacks: number;
  remaining: number;
}

interface MarkState {
  stacks: number;
  remaining: number;
}

export class SkillMarkTracker {
  private readonly byTarget = new Map<string, Map<SkillMarkId, MarkState>>();

  /** Applies `spec`; returns the stacks the target has afterwards. */
  add(targetId: string, spec: SkillMarkApply): number {
    let marks = this.byTarget.get(targetId);
    const current = marks?.get(spec.id)?.stacks ?? 0;
    if (spec.requireExisting && current <= 0) return current;
    if (spec.capBelow != null && current >= spec.capBelow) return current;
    const stacks = Math.max(0, Math.min(spec.max, current + spec.delta));
    if (stacks <= 0) {
      marks?.delete(spec.id);
      return 0;
    }
    if (!marks) this.byTarget.set(targetId, (marks = new Map()));
    marks.set(spec.id, { stacks, remaining: spec.durationSec });
    return stacks;
  }

  get(targetId: string, id: SkillMarkId): number {
    return this.byTarget.get(targetId)?.get(id)?.stacks ?? 0;
  }

  /** Returns the stacks and removes the mark. */
  consume(targetId: string, id: SkillMarkId): number {
    const marks = this.byTarget.get(targetId);
    const stacks = marks?.get(id)?.stacks ?? 0;
    if (marks) {
      marks.delete(id);
      if (marks.size === 0) this.byTarget.delete(targetId);
    }
    return stacks;
  }

  entries(): SkillMarkEntry[] {
    const out: SkillMarkEntry[] = [];
    for (const [targetId, marks] of this.byTarget) {
      for (const [id, m] of marks) out.push({ targetId, id, stacks: m.stacks, remaining: m.remaining });
    }
    return out;
  }

  get size(): number {
    return this.byTarget.size;
  }

  tick(dt: number) {
    if (dt <= 0) return;
    for (const [targetId, marks] of this.byTarget) {
      for (const [id, m] of marks) {
        m.remaining -= dt;
        if (m.remaining <= 0) marks.delete(id);
      }
      if (marks.size === 0) this.byTarget.delete(targetId);
    }
  }

  /** The target is gone (killed / despawned). */
  forget(targetId: string) {
    this.byTarget.delete(targetId);
  }

  /** Drops marks of every target not in `alive` (cheap housekeeping for worlds whose enemies come and go). */
  retain(alive: ReadonlySet<string>) {
    for (const targetId of this.byTarget.keys()) if (!alive.has(targetId)) this.byTarget.delete(targetId);
  }

  clear() {
    this.byTarget.clear();
  }
}

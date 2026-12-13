import type { SkillCrowdControl } from './types.js';

/** Boss crowd-control resistance (docs/13 §3-2). */
export const BOSS_CC_DURATION_MULT = 0.3;
export const BOSS_STAGGER_SEC = 3;
export const STAGGER_DMG_MULT = 1.15;
const LAUNCH_HEIGHT = 58;

interface CcState {
  stun: number;
  freeze: number;
  launch: number;
  launchMax: number;
  slow: number;
  slowMult: number;
  stagger: number;
}

/** Stun, freeze, launch, slow and boss stagger per target. Rules only; texts and tints belong to the scenes. */
export class CrowdControl {
  private states = new Map<string, CcState>();

  apply(id: string, isBoss: boolean, cc: SkillCrowdControl) {
    let s = this.states.get(id);
    if (!s) this.states.set(id, (s = { stun: 0, freeze: 0, launch: 0, launchMax: 0, slow: 0, slowMult: 1, stagger: 0 }));
    const sec = isBoss && cc.type !== 'slow' ? cc.sec * BOSS_CC_DURATION_MULT : cc.sec;
    if (cc.type === 'stun') s.stun = Math.max(s.stun, sec);
    else if (cc.type === 'freeze') s.freeze = Math.max(s.freeze, sec);
    else if (cc.type === 'slow') {
      s.slow = Math.max(s.slow, sec);
      // Bosses get a weaker slow (never below 60% speed).
      s.slowMult = Math.max(isBoss ? 0.6 : 0, cc.slowMult ?? 0.5);
    } else if (isBoss) s.stagger = Math.max(s.stagger, BOSS_STAGGER_SEC);
    else {
      s.launch = Math.max(s.launch, sec);
      s.launchMax = Math.max(s.launchMax, sec);
    }
  }

  /** false while stunned / frozen / airborne: the target neither moves nor starts attacks */
  canAct(id: string): boolean {
    const s = this.states.get(id);
    return !s || (s.stun <= 0 && s.freeze <= 0 && s.launch <= 0);
  }

  /** movement speed multiplier (0 when unable to act) */
  moveMult(id: string): number {
    const s = this.states.get(id);
    if (!s) return 1;
    if (!this.canAct(id)) return 0;
    return s.slow > 0 ? s.slowMult : 1;
  }

  isFrozen(id: string): boolean {
    return (this.states.get(id)?.freeze ?? 0) > 0;
  }

  /** Takes extra damage (STAGGER_DMG_MULT). */
  isStaggered(id: string): boolean {
    return (this.states.get(id)?.stagger ?? 0) > 0;
  }

  /** visual lift while airborne */
  liftOf(id: string): number {
    const s = this.states.get(id);
    if (!s || s.launch <= 0 || s.launchMax <= 0) return 0;
    return Math.sin(Math.PI * (1 - s.launch / s.launchMax)) * LAUNCH_HEIGHT;
  }

  forget(id: string) {
    this.states.delete(id);
  }

  tick(dt: number) {
    for (const [id, s] of this.states) {
      s.stun = Math.max(0, s.stun - dt);
      s.freeze = Math.max(0, s.freeze - dt);
      s.launch = Math.max(0, s.launch - dt);
      if (s.launch <= 0) s.launchMax = 0;
      s.slow = Math.max(0, s.slow - dt);
      if (s.slow <= 0) s.slowMult = 1;
      s.stagger = Math.max(0, s.stagger - dt);
      if (s.stun + s.freeze + s.launch + s.slow + s.stagger <= 0) this.states.delete(id);
    }
  }
}

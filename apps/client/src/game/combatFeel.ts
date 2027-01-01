/**
 * Hit feel shared by every fight: how hard a blow is, the short pose freeze on whoever takes it, the camera's
 * answer to it, and a short keyboard buffer. Nothing here touches the fight itself: every timer runs on real time,
 * so players in one field never drift apart.
 */
import type * as THREE from 'three';
import type { StarterClassId } from '@moratorium/shared';

export type HitFeelTier = 'dot' | 'light' | 'medium' | 'heavy' | 'finisher';
export type CombatImpactStyle = 'blade' | 'magic' | 'arrow' | 'holy' | 'blunt';

/** Hooks for a later settings screen. */
export interface HitFeelConfig {
  shakeScale: number;
  hitstopEnabled: boolean;
}

export const hitFeelConfig: HitFeelConfig = { shakeScale: 1, hitstopEnabled: true };

export interface HitFeelSpec {
  /** seconds the struck pose holds */
  hitstopSec: number;
  /** css px the struck body shivers while held */
  jitterPx: number;
  traumaAdd: number;
  /** world units the camera is pushed along the blow */
  kickDist: number;
  fovPunchDeg: number;
  flashWhiteSec: number;
  flashTintSec: number;
  squashAmp: number;
  tiltRad: number;
}

export const HIT_FEEL_SPECS: Readonly<Record<HitFeelTier, Readonly<HitFeelSpec>>> = {
  dot: { hitstopSec: 0, jitterPx: 1, traumaAdd: 0, kickDist: 0, fovPunchDeg: 0, flashWhiteSec: 0.025, flashTintSec: 0, squashAmp: 0.04, tiltRad: 0.02 },
  light: { hitstopSec: 0.03, jitterPx: 2, traumaAdd: 0.1, kickDist: 0.04, fovPunchDeg: 0, flashWhiteSec: 0.033, flashTintSec: 0.04, squashAmp: 0.11, tiltRad: 0.07 },
  medium: { hitstopSec: 0.05, jitterPx: 4, traumaAdd: 0.2, kickDist: 0.09, fovPunchDeg: 0.4, flashWhiteSec: 0.038, flashTintSec: 0.055, squashAmp: 0.16, tiltRad: 0.11 },
  heavy: { hitstopSec: 0.08, jitterPx: 6, traumaAdd: 0.35, kickDist: 0.14, fovPunchDeg: 1.0, flashWhiteSec: 0.045, flashTintSec: 0.07, squashAmp: 0.22, tiltRad: 0.15 },
  finisher: { hitstopSec: 0.12, jitterPx: 8, traumaAdd: 0.55, kickDist: 0.2, fovPunchDeg: 1.5, flashWhiteSec: 0.055, flashTintSec: 0.09, squashAmp: 0.28, tiltRad: 0.19 },
};

const TIER_RANK: Record<HitFeelTier, number> = { dot: 0, light: 1, medium: 2, heavy: 3, finisher: 4 };
export const tierRank = (tier: HitFeelTier) => TIER_RANK[tier];

/** What each class's blows sound and light up like. */
export const CLASS_IMPACT: Readonly<Record<StarterClassId, { style: CombatImpactStyle; tint: string }>> = {
  knight: { style: 'blade', tint: '#A9C6FF' },
  mage: { style: 'magic', tint: '#D8B4FE' },
  archer: { style: 'arrow', tint: '#FDA4AF' },
  healer: { style: 'holy', tint: '#FDE68A' },
};

export interface HitTierInput {
  heavy?: boolean;
  isCrit?: boolean;
  isDot?: boolean;
  isFinisher?: boolean;
  isUltimate?: boolean;
}

export function classifyHitTier({ heavy, isCrit, isDot, isFinisher, isUltimate }: HitTierInput): HitFeelTier {
  if (isDot) return 'dot';
  if (isUltimate && (heavy || isFinisher)) return 'finisher';
  if (isFinisher && heavy) return 'heavy';
  if (heavy || isCrit) return 'heavy';
  if (isFinisher) return 'medium';
  return 'light';
}

// ---------- selective hitstop ----------

/** The same body is not frozen again this soon, unless the new blow holds it longer. */
export const HITSTOP_RETRIGGER_SEC = 0.08;
/** css px to world units for the shiver, at the practice floor's scale */
const JITTER_WORLD_PER_PX = 1 / 45;
const ATTACKER = '\u0000attacker';

interface Freeze {
  left: number;
  jitterPx: number;
  dirX: number;
  dirZ: number;
}

/**
 * Holds the poses of struck bodies (and a melee attacker's swing) for a few frames. Only looks are held: movement,
 * cooldowns and damage go on, so the fight stays in step with everyone else's.
 */
export class SelectiveHitstop {
  private readonly frozen = new Map<string, Freeze>();
  /** when each body was last frozen, and how long that freeze was meant to hold */
  private readonly lastTrigger = new Map<string, { at: number; sec: number }>();
  private attackerFreezeLeft = 0;
  private clock = 0;

  constructor(private readonly config: HitFeelConfig = hitFeelConfig) {}

  trigger(targetId: string | null, tier: HitFeelTier, dirX: number, dirZ: number, opts?: { freezeAttacker?: boolean; overrideSec?: number }) {
    if (!this.config.hitstopEnabled) return;
    const spec = HIT_FEEL_SPECS[tier];
    const sec = Math.max(0, opts?.overrideSec ?? spec.hitstopSec);
    if (sec <= 0) return;
    if (targetId !== null) {
      const state = this.frozen.get(targetId);
      if (this.allowed(targetId, sec)) {
        const len = Math.hypot(dirX, dirZ);
        const [x, z] = len > 1e-6 ? [dirX / len, dirZ / len] : [1, 0];
        // never summed: the longest hold wins
        this.frozen.set(targetId, { left: Math.max(state?.left ?? 0, sec), jitterPx: Math.max(state?.jitterPx ?? 0, spec.jitterPx), dirX: x, dirZ: z });
      }
    }
    if (opts?.freezeAttacker && this.allowed(ATTACKER, sec)) {
      this.attackerFreezeLeft = Math.max(this.attackerFreezeLeft, sec);
    }
  }

  /** Inside the guard window only a strictly longer hold than the last one may retrigger, so a same-tier flurry cannot keep refreshing it. */
  private allowed(key: string, sec: number): boolean {
    const last = this.lastTrigger.get(key);
    if (last && this.clock - last.at < HITSTOP_RETRIGGER_SEC && sec <= last.sec) return false;
    this.lastTrigger.set(key, { at: this.clock, sec });
    return true;
  }

  step(dt: number) {
    this.clock += dt;
    this.attackerFreezeLeft = Math.max(0, this.attackerFreezeLeft - dt);
    for (const [id, f] of this.frozen) {
      f.left -= dt;
      if (f.left <= 0) this.frozen.delete(id);
    }
    // old marks cannot block anything any more
    if (this.lastTrigger.size > 64) {
      for (const [id, mark] of this.lastTrigger) if (this.clock - mark.at >=HITSTOP_RETRIGGER_SEC) this.lastTrigger.delete(id);
    }
  }

  targetFrozen(id: string): boolean {
    return (this.frozen.get(id)?.left ?? 0) > 0;
  }

  attackerFrozen(): boolean {
    return this.attackerFreezeLeft > 0;
  }

  /** A fast shiver along the blow and a little across it, in world units; zero once the hold is over. */
  targetJitterOffset(id: string, elapsed: number): { x: number; z: number } {
    const f = this.frozen.get(id);
    if (!f || f.left <= 0) return { x: 0, z: 0 };
    const amp = f.jitterPx * JITTER_WORLD_PER_PX;
    const along = Math.sin(elapsed * 190) * amp;
    const across = Math.sin(elapsed * 133 + 1.3) * amp * 0.35;
    return { x: f.dirX * along - f.dirZ * across, z: f.dirZ * along + f.dirX * across };
  }

  clear() {
    this.frozen.clear();
    this.lastTrigger.clear();
    this.attackerFreezeLeft = 0;
  }
}

// ---------- camera ----------

export const MAX_SHAKE_OFFSET = 0.16;
/** 0.6° */
export const MAX_SHAKE_ROLL = 0.01047;
export const MAX_FOV_PUNCH = 1.5;
const TRAUMA_DECAY = 1.8;
/** the push comes back like a stiff spring, without overshoot */
const KICK_OMEGA = 30;
/** seconds; ~0.12 s to settle */
const FOV_RECOVER_TAU = 0.04;

export interface CameraShakeSample {
  offsetX: number;
  offsetY: number;
  offsetZ: number;
  roll: number;
  fovOffset: number;
}

/** Smooth noise from a few sines: no frame-to-frame random jumps. */
function wave(t: number, seed: number): number {
  return 0.5 * Math.sin(t * 29 + seed) + 0.3 * Math.sin(t * 47 + seed * 1.7) + 0.2 * Math.sin(t * 71 + seed * 2.3);
}

/** Critically damped spring, solved exactly, so a long frame cannot blow it up. */
function springStep(x: number, v: number, dt: number): [number, number] {
  const w = KICK_OMEGA;
  const e = Math.exp(-w * dt);
  const c = v + w * x;
  return [(x + c * dt) * e, (v - w * c * dt) * e];
}

export class CombatCameraRig {
  private trauma = 0;
  private time = 0;
  private kickX = 0;
  private kickZ = 0;
  private kickVX = 0;
  private kickVZ = 0;
  private fovPunch = 0;
  private last: CameraShakeSample = { offsetX: 0, offsetY: 0, offsetZ: 0, roll: 0, fovOffset: 0 };

  constructor(private readonly config: HitFeelConfig = hitFeelConfig) {}

  get currentTrauma(): number {
    return this.trauma;
  }

  addTrauma(amount: number) {
    this.trauma = Math.min(1, Math.max(0, this.trauma + amount * this.config.shakeScale));
  }

  addImpact(tier: HitFeelTier, dirX = 0, dirZ = 0) {
    const scale = this.config.shakeScale;
    if (scale <= 0) return;
    const spec = HIT_FEEL_SPECS[tier];
    this.addTrauma(spec.traumaAdd);
    const len = Math.hypot(dirX, dirZ);
    if (spec.kickDist > 0 && len > 1e-6) {
      // an impulse whose peak push is kickDist (critically damped: peak = v0 / (ω·e))
      const v0 = spec.kickDist * scale * KICK_OMEGA * Math.E;
      this.kickVX += (dirX / len) * v0;
      this.kickVZ += (dirZ / len) * v0;
    }
    if (spec.fovPunchDeg > 0) this.fovPunch = Math.min(MAX_FOV_PUNCH, Math.max(this.fovPunch, spec.fovPunchDeg * scale));
  }

  /** The old `shake(seconds)` calls: a longer shake is a stronger one, and the strongest wins as before. */
  addLegacyShake(sec: number) {
    if (sec <= 0) return;
    const want = Math.min(0.8, 0.22 + sec * 2.2) * this.config.shakeScale;
    this.trauma = Math.min(1, Math.max(this.trauma, want));
  }

  sample(dt: number): CameraShakeSample {
    this.time += dt;
    this.trauma = Math.max(0, this.trauma - TRAUMA_DECAY * dt);
    [this.kickX, this.kickVX] = springStep(this.kickX, this.kickVX, dt);
    [this.kickZ, this.kickVZ] = springStep(this.kickZ, this.kickVZ, dt);
    if (Math.abs(this.kickX) + Math.abs(this.kickVX) < 1e-5) this.kickX = this.kickVX = 0;
    if (Math.abs(this.kickZ) + Math.abs(this.kickVZ) < 1e-5) this.kickZ = this.kickVZ = 0;
    this.fovPunch = this.fovPunch * Math.exp(-dt / FOV_RECOVER_TAU);
    if (this.fovPunch < 1e-3) this.fovPunch = 0;

    const shake = this.trauma * this.trauma;
    const t = this.time;
    let x = MAX_SHAKE_OFFSET * shake * wave(t, 0.3) + this.kickX;
    let y = MAX_SHAKE_OFFSET * 0.8 * shake * wave(t, 4.1);
    let z = this.kickZ;
    const len = Math.hypot(x, y, z);
    if (len > MAX_SHAKE_OFFSET) {
      const k = MAX_SHAKE_OFFSET / len;
      x *= k;
      y *= k;
      z *= k;
    }
    const roll = Math.max(-MAX_SHAKE_ROLL, Math.min(MAX_SHAKE_ROLL, MAX_SHAKE_ROLL * shake * wave(t, 8.7)));
    this.last = { offsetX: x, offsetY: y, offsetZ: z, roll, fovOffset: Math.min(MAX_FOV_PUNCH, this.fovPunch) };
    return this.last;
  }

  /**
   * Adds the last sample to a camera already placed this frame. `lookAt`: after `lookAt()`, the roll goes on top;
   * `euler`: a camera set by angles, whose roll is its own. The projection is only rebuilt when the fov moves.
   */
  applyToCamera(camera: THREE.PerspectiveCamera, baseFov: number, mode: 'lookAt' | 'euler', extraYOffset = 0) {
    const s = this.last;
    camera.position.x += s.offsetX;
    camera.position.y += s.offsetY + extraYOffset;
    camera.position.z += s.offsetZ;
    if (mode === 'lookAt') camera.rotation.z += s.roll;
    else camera.rotation.z = s.roll;
    const nextFov = baseFov - s.fovOffset;
    if (Math.abs(camera.fov - nextFov) > 1e-4) {
      camera.fov = nextFov;
      camera.updateProjectionMatrix();
    }
  }

  clear() {
    this.trauma = 0;
    this.kickX = this.kickZ = this.kickVX = this.kickVZ = 0;
    this.fovPunch = 0;
    this.last = { offsetX: 0, offsetY: 0, offsetZ: 0, roll: 0, fovOffset: 0 };
  }
}

// ---------- input buffer ----------

/** A press that came a moment too early goes off as soon as it can. Only the latest press is kept. */
export class InputBuffer {
  static readonly WINDOW_SEC = 0.11;
  private action: string | null = null;
  private left = 0;

  constructor(private readonly windowSec = InputBuffer.WINDOW_SEC) {}

  push(action: string) {
    this.action = action;
    this.left = this.windowSec;
  }

  peek(): string | null {
    return this.left > 0 ? this.action : null;
  }

  /** Takes the buffered press; with `action`, only if it is that one. */
  consume(action?: string): string | null {
    const held = this.peek();
    if (held === null || (action !== undefined && held !== action)) return null;
    this.clear();
    return held;
  }

  step(dt: number) {
    if (this.left <= 0) return;
    this.left -= dt;
    if (this.left <= 0) this.clear();
  }

  clear() {
    this.action = null;
    this.left = 0;
  }
}

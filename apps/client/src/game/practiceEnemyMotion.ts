import { ARENA_W } from '@moratorium/shared';
import type { HitFeelTier } from './combatFeel';

/**
 * Practice room, 「움직이는 적」: dummies that walk up to the player, wind up a blow on the floor and strike, and
 * answer blows by being pushed back, stunned, or knocked flat and getting up again.
 *
 * Scene-free rules only. The positions stay with the scene (one source of truth): every step takes where the bodies
 * are and hands back where they go, and the scene draws the pose from `getState`.
 *
 * Floor units: x in combat px; depth is given to the rules z-stretched (`dirZ`, velocities), like the hit tests, and
 * turned back into combat y by dividing by `zStretch`.
 */

export type EnemyMotionPhase = 'idle' | 'chase' | 'windup' | 'recover' | 'hitstun' | 'airborne' | 'lying' | 'getup';

export interface EnemyMotionActor {
  id: string;
  x: number;
  y: number;
  isBoss: boolean;
  bodyRadius: number;
  /** false while stunned, frozen, launched or charmed: no walking and no blow */
  canAct: boolean;
  /** walking speed share from slows; 1 when absent */
  pace?: number;
}

export interface EnemyHitInput {
  isBoss: boolean;
  tier: HitFeelTier;
  /** unit way of the blow on the floor, depth z-stretched */
  dirX: number;
  dirZ: number;
  /** the skill's own weight (not raised by a critical hit) */
  heavy?: boolean;
  isCrit?: boolean;
  isDot?: boolean;
  isUltimate?: boolean;
  /** the heavy last blow of a basic combo */
  isFinisherHeavy?: boolean;
  /** a launching crowd control came with the blow */
  launch?: boolean;
  /** one of many quick hits of the same cast: half the poise */
  multiHit?: boolean;
  /** the body is held in a hitstop right now: the push waits for it */
  frozen?: boolean;
}

export interface EnemyHitResult {
  canceledAttack: boolean;
  /** fell at once (a blow never does now: it arms the fall, see `knockdownArmed`) */
  knockedDown: boolean;
  /** the blow armed the fall, or kept an armed one waiting: it topples once the blows stop */
  knockdownArmed?: boolean;
  /** struck while lying on the ground */
  otg: boolean;
}

export interface EnemyStepResult {
  moves: Array<{ id: string; x: number; y: number }>;
  /** blows that fell this frame; `hit`: the player stood in the circle */
  strikes: Array<{ id: string; hit: boolean }>;
  /** bodies that hit the ground this frame */
  landed: string[];
}

export interface EnemyTelegraphView {
  id: string;
  x: number;
  y: number;
  radius: number;
  /** 0 as the windup starts, 1 when the blow falls */
  progress: number;
  /** the last moment before the blow */
  warn: boolean;
  isBoss: boolean;
}

export interface EnemyMotionState {
  phase: EnemyMotionPhase;
  /** seconds left of the phase, and how long it was */
  phaseLeft: number;
  phaseSec: number;
  isBoss: boolean;
  vx: number;
  vz: number;
  /** the push of blows landed while held, let go on the first free frame */
  pendingVx: number;
  pendingVz: number;
  poise: number;
  /** seconds since poise was last broken into */
  poiseIdle: number;
  /** after getting up: cannot be knocked down again yet */
  getupArmor: number;
  attackCd: number;
  windupAt: { x: number; y: number } | null;
  /** -1 or 1: the way it falls */
  fallDir: -1 | 1;
  /** pose: lean of the whole body (radians) and lift off the floor (world units) */
  fallAngle: number;
  liftY: number;
  /** seconds since landing, for the little bounce */
  lyingFor: number;
  /** seconds left of a blow's bounce while lying */
  otgBounce: number;
  walkCycle: number;
  /** -1 or 1: toward the player */
  facing: -1 | 1;
  /** a fall is due: it reels in place and topples once `knockdownDelay` runs out with no new blow */
  knockdownPending: boolean;
  knockdownDelay: number;
  /** the way of the last blow, and the strongest push, for the one launch it gets when it topples */
  knockdownDirX: number;
  knockdownDirZ: number;
  knockdownPush: number;
}

export interface EnemyMotionOptions {
  zStretch: number;
  minX?: number;
  maxX?: number;
  minY: number;
  maxY: number;
  /** [0, 1); tests pass their own */
  random?: () => number;
}

export const ARENA_MIN_X = 90;
export const ARENA_MAX_X = ARENA_W - 90;

/** px/s a blow of each tier pushes with; a boss takes `BOSS_KNOCKBACK_MULT` of it. */
export const KNOCKBACK_SPEED: Readonly<Record<HitFeelTier, number>> = { dot: 0, light: 160, medium: 310, heavy: 520, finisher: 660 };
export const BOSS_KNOCKBACK_MULT = 0.25;
/** The push dies off as `exp(-DRAG * t)`. */
export const KNOCKBACK_DRAG = 7.0;
const STILL_SPEED = 4;

export const HITSTUN_SEC: Readonly<Record<HitFeelTier, number>> = { dot: 0, light: 0.2, medium: 0.36, heavy: 0.5, finisher: 0.5 };

export const POISE_MAX = 100;
export const POISE_REGEN_DELAY = 2.5;
export const POISE_REGEN_RATE = 45;
export const POISE_DAMAGE: Readonly<Record<HitFeelTier, number>> = { dot: 0, light: 14, medium: 32, heavy: 60, finisher: 100 };

export const AIRBORNE_SEC = 0.42;
export const AIRBORNE_LIFT = 0.95;
export const LYING_SEC = 0.95;
export const LYING_REST_LIFT = 0.08;
export const LAND_BOUNCE = { sec: 0.14, height: 0.14 };
export const OTG_BOUNCE = { sec: 0.12, height: 0.16 };
export const GETUP_SEC = 0.57;
export const GETUP_ARMOR_SEC = 1.2;
export const FALL_ANGLE_RAD = 1.48;
/** seconds without a new blow before an armed fall happens; every blow in between starts it again */
export const KNOCKDOWN_SETTLE_SEC = 0.32;
/** share of a blow's push while the fall is armed: the body stays in reach of the rest of the combo */
export const KNOCKDOWN_PENDING_PUSH_SHARE = 0.25;
/** the reel lasts a little past the settle, so it never walks off or winds up just before it falls */
const PENDING_STUN_MARGIN = 0.08;

export const NORMAL_WINDUP_SEC = 1.05;
export const BOSS_WINDUP_SEC = 1.25;
export const RECOVER_SEC = 0.55;
export const ATTACK_WARN_SEC = 0.22;
export const ATTACK_CD = { base: 1.7, spread: 0.6 };
export const PARRY_STUN_SEC = { normal: 0.6, boss: 0.45 };
/** a boss whose blow an ultimate broke stands dazed this long */
export const BOSS_CANCEL_STUN_SEC = 0.3;

export const CHASE = {
  normal: { speed: 115, stop: 88, reach: 125, radius: 78 },
  boss: { speed: 72, stop: 105, reach: 145, radius: 96 },
} as const;
export const SEPARATION_RADIUS = 46;
const SEPARATION_RATE = 8;
const WALK_CYCLE_RATE = 10;

const DOWNED: ReadonlySet<EnemyMotionPhase> = new Set(['airborne', 'lying', 'getup']);
const easeOut = (u: number) => 1 - (1 - u) * (1 - u);
const easeInOut = (u: number) => u * u * (3 - 2 * u);
const clamp01 = (u: number) => Math.max(0, Math.min(1, u));

export class PracticeEnemyMotion {
  private readonly states = new Map<string, EnemyMotionState>();
  private readonly zStretch: number;
  private readonly minX: number;
  private readonly maxX: number;
  private readonly minY: number;
  private readonly maxY: number;
  private readonly random: () => number;

  constructor(opts: EnemyMotionOptions) {
    this.zStretch = opts.zStretch;
    this.minX = opts.minX ?? ARENA_MIN_X;
    this.maxX = opts.maxX ?? ARENA_MAX_X;
    this.minY = opts.minY;
    this.maxY = opts.maxY;
    this.random = opts.random ?? Math.random;
  }

  getState(id: string): Readonly<EnemyMotionState> | undefined {
    return this.states.get(id);
  }

  isDowned(id: string): boolean {
    const s = this.states.get(id);
    return !!s && DOWNED.has(s.phase);
  }

  isLying(id: string): boolean {
    return this.states.get(id)?.phase === 'lying';
  }

  /** Everyone back on their feet and at rest; the scene puts them home. */
  reset() {
    this.states.clear();
  }

  clear() {
    this.states.clear();
  }

  telegraphs(): EnemyTelegraphView[] {
    const out: EnemyTelegraphView[] = [];
    for (const [id, s] of this.states) {
      if (s.phase !== 'windup' || !s.windupAt) continue;
      const spec = s.isBoss ? CHASE.boss : CHASE.normal;
      out.push({
        id,
        x: s.windupAt.x,
        y: s.windupAt.y,
        radius: spec.radius,
        progress: clamp01(1 - s.phaseLeft / s.phaseSec),
        warn: s.phaseLeft <= ATTACK_WARN_SEC,
        isBoss: s.isBoss,
      });
    }
    return out;
  }

  step(
    dt: number,
    actors: readonly EnemyMotionActor[],
    player: { x: number; y: number },
    attackEnabled: boolean,
    frozen: (id: string) => boolean = () => false,
  ): EnemyStepResult {
    const result: EnemyStepResult = { moves: [], strikes: [], landed: [] };
    const at = actors.map((a) => ({ id: a.id, x: a.x, y: a.y }));
    const held = actors.map((a) => frozen(a.id));
    for (let i = 0; i < actors.length; i++) {
      const a = actors[i];
      const p = at[i];
      const s = this.ensure(a.id, a.isBoss);
      s.facing = player.x < a.x ? -1 : 1;
      // attacks turned off: a blow under way is called off at once, and its circle goes with it
      if (!attackEnabled && s.phase === 'windup') this.cancelWindup(s);
      // held in a hitstop: every clock, the pose and the push wait where they are
      if (held[i]) continue;

      s.attackCd = Math.max(0, s.attackCd - dt);
      s.getupArmor = Math.max(0, s.getupArmor - dt);
      if (!DOWNED.has(s.phase)) {
        s.poiseIdle += dt;
        // only the time past the delay counts, so the frame that crosses it regains no more than it should
        if (s.poiseIdle > POISE_REGEN_DELAY) {
          const regenDt = Math.min(dt, s.poiseIdle - POISE_REGEN_DELAY);
          s.poise = Math.min(POISE_MAX, s.poise + POISE_REGEN_RATE * regenDt);
        }
      }

      // the push: held while the body is held, then the stronger of it and what is left
      this.releasePending(s);
      if (s.vx !== 0 || s.vz !== 0) {
        // the exact way over the frame, so the slide is as long at any frame rate
        const decay = Math.exp(-KNOCKBACK_DRAG * dt);
        const travel = (1 - decay) / KNOCKBACK_DRAG;
        p.x += s.vx * travel;
        p.y += (s.vz * travel) / this.zStretch;
        s.vx *= decay;
        s.vz *= decay;
        if (Math.hypot(s.vx, s.vz) < STILL_SPEED) s.vx = s.vz = 0;
      }

      // an armed fall: the blows have stopped long enough, so it goes now, with one clean launch
      if (s.knockdownPending && s.phase !== 'airborne') {
        s.knockdownDelay -= dt;
        if (s.knockdownDelay <= 0) this.fireKnockdown(s);
      }

      this.stepPhase(dt, a, p, s, player, attackEnabled, result);
    }
    this.separate(dt, at, held);
    for (const p of at) {
      p.x = Math.max(this.minX, Math.min(this.maxX, p.x));
      p.y = Math.max(this.minY, Math.min(this.maxY, p.y));
      result.moves.push(p);
    }
    return result;
  }

  onHit(id: string, input: EnemyHitInput): EnemyHitResult {
    const s = this.ensure(id, input.isBoss);
    const res: EnemyHitResult = { canceledAttack: false, knockedDown: false, otg: false };
    const isDot = !!input.isDot;
    if (s.phase === 'lying') {
      // a body on the ground only bounces: it gets up no later and loses no poise
      res.otg = true;
      if (!isDot) s.otgBounce = OTG_BOUNCE.sec;
      return res;
    }
    const push = KNOCKBACK_SPEED[input.tier] * (s.isBoss ? BOSS_KNOCKBACK_MULT : 1);
    const frozen = !!input.frozen;
    // a body already flying is never blasted on across the room by the blows that follow it
    const shove = (share: number) => {
      if (push > 0 && s.phase !== 'airborne') this.push(s, input.dirX * push * share, input.dirZ * push * share, frozen);
    };
    // a tick neither waits on nor restarts an armed fall
    if (isDot) {
      shove(s.knockdownPending ? KNOCKDOWN_PENDING_PUSH_SHARE : 1);
      return res;
    }

    const isHeavyBlow = !!(input.heavy || input.isUltimate || input.isFinisherHeavy);
    const ultimate = !!input.isUltimate;
    if (s.isBoss) {
      shove(1);
      if (s.phase === 'windup' && ultimate) {
        this.cancelWindup(s);
        this.enter(s, 'hitstun', BOSS_CANCEL_STUN_SEC);
        res.canceledAttack = true;
      }
      return res;
    }
    if (DOWNED.has(s.phase)) {
      shove(1);
      return res;
    }

    // a fall already armed: each blow keeps it reeling in reach and starts the wait again
    if (s.knockdownPending) {
      this.armKnockdown(s, input.dirX, input.dirZ, push);
      shove(KNOCKDOWN_PENDING_PUSH_SHARE);
      res.knockdownArmed = true;
      return res;
    }

    // an ultimate's light setup beats (the rising cuts of Sunrise) neither drain poise nor floor it; only its heavy blow does
    const setupBeat = ultimate && !input.heavy;
    if (!setupBeat) {
      s.poise -= POISE_DAMAGE[input.tier] * (input.multiHit ? 0.5 : 1);
      s.poiseIdle = 0;
    }
    const knocks = (ultimate && !!input.heavy) || !!input.launch || (!!input.heavy && !!input.isCrit) || (!setupBeat && s.poise <= 0);
    if (knocks && s.getupArmor <= 0) {
      res.canceledAttack = s.phase === 'windup';
      this.armKnockdown(s, input.dirX, input.dirZ, push);
      shove(KNOCKDOWN_PENDING_PUSH_SHARE);
      res.knockdownArmed = true;
      return res;
    }
    s.poise = Math.max(0, s.poise);
    shove(1);

    if (s.phase === 'windup') {
      if (!isHeavyBlow) return res; // only a flinch
      this.cancelWindup(s);
      this.enter(s, 'hitstun', Math.max(HITSTUN_SEC[input.tier], HITSTUN_SEC.medium));
      res.canceledAttack = true;
      return res;
    }
    const stun = HITSTUN_SEC[input.tier];
    if (stun > 0) {
      const left = s.phase === 'hitstun' ? s.phaseLeft : 0;
      if (stun > left) this.enter(s, 'hitstun', stun);
    }
    return res;
  }

  /** A launching crowd control, or any other reason to fall. False when it cannot fall now. */
  triggerKnockdown(id: string, isBoss: boolean, dirX: number): boolean {
    const s = this.ensure(id, isBoss);
    if (s.isBoss || DOWNED.has(s.phase) || s.getupArmor > 0) return false;
    this.knockDown(s, dirX);
    return true;
  }

  /** The knight parried its blow: whatever it was doing ends and it reels. */
  onParried(id: string) {
    const s = this.states.get(id);
    if (!s || DOWNED.has(s.phase)) return;
    this.cancelWindup(s);
    // an armed fall stays armed, and the reel lasts at least until it falls
    const stun = s.isBoss ? PARRY_STUN_SEC.boss : PARRY_STUN_SEC.normal;
    this.enter(s, 'hitstun', Math.max(stun, s.knockdownPending ? s.knockdownDelay + PENDING_STUN_MARGIN : 0));
  }

  // ---------- inside ----------

  private ensure(id: string, isBoss: boolean): EnemyMotionState {
    let s = this.states.get(id);
    if (!s) {
      s = {
        phase: 'idle',
        phaseLeft: 0,
        phaseSec: 0,
        isBoss,
        vx: 0,
        vz: 0,
        pendingVx: 0,
        pendingVz: 0,
        poise: POISE_MAX,
        poiseIdle: 0,
        getupArmor: 0,
        // a moment before the first blow, so turning it on is not a hit in the face
        attackCd: 0.6,
        windupAt: null,
        fallDir: 1,
        fallAngle: 0,
        liftY: 0,
        lyingFor: 0,
        otgBounce: 0,
        walkCycle: 0,
        facing: 1,
        knockdownPending: false,
        knockdownDelay: 0,
        knockdownDirX: 1,
        knockdownDirZ: 0,
        knockdownPush: 0,
      };
      this.states.set(id, s);
    }
    return s;
  }

  private enter(s: EnemyMotionState, phase: EnemyMotionPhase, sec: number) {
    s.phase = phase;
    s.phaseLeft = s.phaseSec = sec;
  }

  private cancelWindup(s: EnemyMotionState) {
    s.windupAt = null;
    if (s.phase === 'windup' || s.phase === 'recover') this.enter(s, 'idle', 0);
  }

  /** The stronger push wins; pushes are never added up, so a volley does not fling a body across the room. */
  private push(s: EnemyMotionState, vx: number, vz: number, frozen: boolean) {
    const speed = Math.hypot(vx, vz);
    if (frozen) {
      if (speed > Math.hypot(s.pendingVx, s.pendingVz)) {
        s.pendingVx = vx;
        s.pendingVz = vz;
      }
      return;
    }
    if (speed > Math.hypot(s.vx, s.vz)) {
      s.vx = vx;
      s.vz = vz;
    }
  }

  private releasePending(s: EnemyMotionState) {
    if (s.pendingVx === 0 && s.pendingVz === 0) return;
    this.push(s, s.pendingVx, s.pendingVz, false);
    s.pendingVx = s.pendingVz = 0;
  }

  private knockDown(s: EnemyMotionState, dirX: number) {
    s.windupAt = null;
    s.fallDir = dirX < 0 ? -1 : 1;
    s.lyingFor = 0;
    s.otgBounce = 0;
    s.knockdownPending = false;
    s.knockdownDelay = 0;
    s.knockdownPush = 0;
    this.enter(s, 'airborne', AIRBORNE_SEC);
  }

  /** Arms the fall, or starts an armed one's wait again; the body reels where it stands until then. */
  private armKnockdown(s: EnemyMotionState, dirX: number, dirZ: number, push: number) {
    if (s.phase === 'windup') this.cancelWindup(s);
    s.knockdownPending = true;
    s.knockdownDelay = KNOCKDOWN_SETTLE_SEC;
    s.knockdownDirX = dirX;
    s.knockdownDirZ = dirZ;
    s.knockdownPush = Math.max(s.knockdownPush, push);
    const reel = KNOCKDOWN_SETTLE_SEC + PENDING_STUN_MARGIN;
    if (s.phase !== 'hitstun' || s.phaseLeft < reel) this.enter(s, 'hitstun', reel);
  }

  /** The armed fall goes: down it goes, with one launch of the strongest blow that kept it waiting. */
  private fireKnockdown(s: EnemyMotionState) {
    const len = Math.hypot(s.knockdownDirX, s.knockdownDirZ);
    const [ux, uz] = len > 1e-6 ? [s.knockdownDirX / len, s.knockdownDirZ / len] : [s.fallDir, 0];
    const speed = Math.max(0, Math.min(KNOCKBACK_SPEED.finisher, s.knockdownPush));
    this.knockDown(s, ux);
    if (speed > 0) this.push(s, ux * speed, uz * speed, false);
  }

  private stepPhase(
    dt: number,
    a: EnemyMotionActor,
    p: { x: number; y: number },
    s: EnemyMotionState,
    player: { x: number; y: number },
    attackEnabled: boolean,
    result: EnemyStepResult,
  ) {
    const flat = -s.fallDir * FALL_ANGLE_RAD;
    switch (s.phase) {
      case 'airborne': {
        s.phaseLeft -= dt;
        const u = clamp01(1 - s.phaseLeft / s.phaseSec);
        s.liftY = Math.sin(Math.PI * u) * AIRBORNE_LIFT;
        s.fallAngle = flat * easeOut(u);
        if (s.phaseLeft <= 0) {
          this.enter(s, 'lying', LYING_SEC);
          s.lyingFor = 0;
          s.fallAngle = flat;
          s.liftY = LYING_REST_LIFT;
          result.landed.push(a.id);
        }
        return;
      }
      case 'lying': {
        s.phaseLeft -= dt;
        s.lyingFor += dt;
        s.fallAngle = flat;
        let lift = LYING_REST_LIFT;
        if (s.lyingFor < LAND_BOUNCE.sec) lift += Math.sin(Math.PI * (s.lyingFor / LAND_BOUNCE.sec)) * LAND_BOUNCE.height;
        if (s.otgBounce > 0) {
          s.otgBounce = Math.max(0, s.otgBounce - dt);
          lift += Math.sin(Math.PI * (1 - s.otgBounce / OTG_BOUNCE.sec)) * OTG_BOUNCE.height;
        }
        s.liftY = lift;
        if (s.phaseLeft <= 0) {
          s.otgBounce = 0;
          this.enter(s, 'getup', GETUP_SEC);
        }
        return;
      }
      case 'getup': {
        s.phaseLeft -= dt;
        const k = 1 - easeInOut(clamp01(1 - s.phaseLeft / s.phaseSec));
        s.fallAngle = flat * k;
        s.liftY = LYING_REST_LIFT * k;
        if (s.phaseLeft <= 0) {
          s.fallAngle = 0;
          s.liftY = 0;
          s.poise = POISE_MAX;
          s.poiseIdle = 0;
          s.getupArmor = GETUP_ARMOR_SEC;
          this.enter(s, 'idle', 0);
        }
        return;
      }
      case 'hitstun':
      case 'recover': {
        s.phaseLeft -= dt;
        if (s.phaseLeft <= 0) this.enter(s, 'idle', 0);
        return;
      }
      case 'windup': {
        if (!a.canAct || !s.windupAt) {
          this.cancelWindup(s);
          return;
        }
        s.phaseLeft -= dt;
        if (s.phaseLeft <= 0) {
          const spec = a.isBoss ? CHASE.boss : CHASE.normal;
          const hit = Math.hypot(player.x - s.windupAt.x, (player.y - s.windupAt.y) * this.zStretch) <= spec.radius;
          result.strikes.push({ id: a.id, hit });
          s.windupAt = null;
          s.attackCd = ATTACK_CD.base + this.random() * ATTACK_CD.spread;
          this.enter(s, 'recover', RECOVER_SEC);
        }
        return;
      }
      default: {
        if (!a.canAct) {
          s.phase = 'idle';
          return;
        }
        const spec = a.isBoss ? CHASE.boss : CHASE.normal;
        const dx = player.x - p.x;
        const dz = (player.y - p.y) * this.zStretch;
        const dist = Math.hypot(dx, dz);
        if (attackEnabled && dist <= spec.reach && s.attackCd <= 0) {
          s.windupAt = { x: player.x, y: player.y };
          this.enter(s, 'windup', a.isBoss ? BOSS_WINDUP_SEC : NORMAL_WINDUP_SEC);
          return;
        }
        const pace = Math.max(0, a.pace ?? 1);
        if (dist > spec.stop && pace > 0) {
          const stepLen = Math.min(dist - spec.stop, spec.speed * pace * dt);
          p.x += (dx / dist) * stepLen;
          p.y += ((dz / dist) * stepLen) / this.zStretch;
          s.walkCycle += dt * WALK_CYCLE_RATE * pace;
          s.phase = 'chase';
        } else s.phase = 'idle';
      }
    }
  }

  /**
   * Bodies that walk into each other drift apart, a little each frame. A body held in a hitstop does not move: the
   * other one of the pair takes the whole drift, and two held bodies wait.
   */
  private separate(dt: number, at: Array<{ id: string; x: number; y: number }>, held: readonly boolean[]) {
    const share = Math.min(1, dt * SEPARATION_RATE);
    for (let i = 0; i < at.length; i++) {
      for (let j = i + 1; j < at.length; j++) {
        if (held[i] && held[j]) continue;
        const a = at[i];
        const b = at[j];
        let dx = b.x - a.x;
        let dz = (b.y - a.y) * this.zStretch;
        let dist = Math.hypot(dx, dz);
        if (dist >= SEPARATION_RADIUS) continue;
        if (dist < 1e-3) {
          dx = 1;
          dz = 0;
          dist = 1;
        }
        const gap = (SEPARATION_RADIUS - dist) * share;
        const ux = dx / dist;
        const uz = dz / dist;
        // a held body stays put; the free one of the pair takes the whole drift
        const moveA = held[i] ? 0 : held[j] ? gap : gap / 2;
        const moveB = held[j] ? 0 : gap - moveA;
        a.x -= ux * moveA;
        a.y -= (uz * moveA) / this.zStretch;
        b.x += ux * moveB;
        b.y += (uz * moveB) / this.zStretch;
      }
    }
  }
}

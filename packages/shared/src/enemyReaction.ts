/**
 * How an enemy answers a blow, the same in every fight (practice room, forest trail, automatic dungeon): pushed back,
 * stunned, a wind-up broken, knocked flat and getting up again. Rules and numbers only; the fights keep where the bodies
 * are and what they are about to do, and a scene draws the pose from `look`.
 *
 * Floor units: x in combat px, depth z-stretched (`dirZ`, the push's `dz`), as in the 2.5D hit tests; each fight turns
 * `dz` back into its own depth. Lift is in world units (metres of the 3D scenes); `REACTION_LIFT_PX` turns it into px.
 */

export type ReactionTier = 'dot' | 'light' | 'medium' | 'heavy' | 'finisher';

/** px/s a blow of each tier pushes with; a boss takes `BOSS_KNOCKBACK_MULT` of it. */
export const KNOCKBACK_SPEED: Readonly<Record<ReactionTier, number>> = { dot: 0, light: 160, medium: 310, heavy: 520, finisher: 660 };
export const BOSS_KNOCKBACK_MULT = 0.25;
/** The push dies off as `exp(-DRAG * t)`. */
export const KNOCKBACK_DRAG = 7.0;
/** Slower than this the push is over. */
export const KNOCKBACK_STILL_SPEED = 4;

export const HITSTUN_SEC: Readonly<Record<ReactionTier, number>> = { dot: 0, light: 0.2, medium: 0.36, heavy: 0.5, finisher: 0.5 };

export const POISE_MAX = 100;
export const POISE_REGEN_DELAY = 2.5;
export const POISE_REGEN_RATE = 45;
export const POISE_DAMAGE: Readonly<Record<ReactionTier, number>> = { dot: 0, light: 14, medium: 32, heavy: 60, finisher: 100 };

export const AIRBORNE_SEC = 0.42;
/** world units */
export const AIRBORNE_LIFT = 0.95;
export const LYING_SEC = 0.95;
export const LYING_REST_LIFT = 0.08;
export const LAND_BOUNCE = { sec: 0.14, height: 0.14 } as const;
export const OTG_BOUNCE = { sec: 0.12, height: 0.16 } as const;
export const GETUP_SEC = 0.57;
export const GETUP_ARMOR_SEC = 1.2;
export const FALL_ANGLE_RAD = 1.48;
/** seconds without a new blow before an armed fall happens; every blow in between starts it again */
export const KNOCKDOWN_SETTLE_SEC = 0.32;
/** share of a blow's push while the fall is armed: the body stays in reach of the rest of the combo */
export const KNOCKDOWN_PENDING_PUSH_SHARE = 0.25;
/** the reel lasts a little past the settle, so it never walks off or winds up just before it falls */
export const KNOCKDOWN_PENDING_STUN_MARGIN = 0.08;
/** lean of a body reeling toward its fall, radians */
export const KNOCKDOWN_REEL_LEAN = 0.22;

export const PARRY_STUN_SEC = { normal: 0.6, boss: 0.45 } as const;
/** a boss whose blow an ultimate broke stands dazed this long */
export const BOSS_CANCEL_STUN_SEC = 0.3;

/** px of the automatic dungeon's road per world unit of lift (its scene draws 45 px to the metre). */
export const REACTION_LIFT_PX = 45;

export interface ReactionTierInput {
  heavy?: boolean;
  crit?: boolean;
  dot?: boolean;
  finisher?: boolean;
  ultimate?: boolean;
}

/** How hard a blow lands. */
export function classifyReactionTier({ heavy, crit, dot, finisher, ultimate }: ReactionTierInput): ReactionTier {
  if (dot) return 'dot';
  if (ultimate && (heavy || finisher)) return 'finisher';
  if (finisher && heavy) return 'heavy';
  if (heavy || crit) return 'heavy';
  if (finisher) return 'medium';
  return 'light';
}

/** What a fight knows of a blow. `heavy`: the skill's own weight, never raised by a critical hit. */
export interface ReactionHit extends ReactionTierInput {
  /** one of many quick hits of the same cast: half the poise */
  multi?: boolean;
  /** a launching crowd control came with the blow */
  launch?: boolean;
  /** unit way of the blow on the floor, depth z-stretched */
  dirX: number;
  dirZ: number;
  /** when left out, from the flags */
  tier?: ReactionTier;
}

export interface ReactionResult {
  /** the wind-up it was in is broken: the fight calls it off */
  canceled: boolean;
  /** the blow armed the fall, or kept an armed one waiting */
  armed: boolean;
  /** struck while lying on the ground */
  otg: boolean;
}

/** `stun`: a flinch or a broken wind-up. `reel`: a fall is armed and due. */
export type ReactionPhase = 'free' | 'stun' | 'reel' | 'air' | 'down' | 'getup';

export interface ReactionLook {
  /** world units off the floor */
  lift: number;
  /** lean of the whole body, radians: + and - by the way it falls */
  fall: number;
}

export interface ReactionStep {
  /** how far the push moved it this step: x in px, z z-stretched */
  dx: number;
  dz: number;
  /** it hit the ground this step */
  landed: boolean;
}

interface State {
  isBoss: boolean;
  phase: Exclude<ReactionPhase, 'reel'>;
  left: number;
  sec: number;
  vx: number;
  vz: number;
  poise: number;
  poiseIdle: number;
  armor: number;
  pending: boolean;
  pendingLeft: number;
  pendingDirX: number;
  pendingDirZ: number;
  pendingPush: number;
  fallDir: -1 | 1;
  lyingFor: number;
  otgBounce: number;
  lift: number;
  fall: number;
}

const DOWNED: ReadonlySet<State['phase']> = new Set(['air', 'down', 'getup']);
const NO_STEP: Readonly<ReactionStep> = Object.freeze({ dx: 0, dz: 0, landed: false });
const NO_LOOK: Readonly<ReactionLook> = Object.freeze({ lift: 0, fall: 0 });
const easeOut = (u: number) => 1 - (1 - u) * (1 - u);
const easeInOut = (u: number) => u * u * (3 - 2 * u);
const clamp01 = (u: number) => Math.max(0, Math.min(1, u));

/**
 * Every enemy's answer to blows, by id. Bosses are pushed a little, never stunned by ordinary blows and never knocked
 * down; only an ultimate's heavy blow breaks a boss's wind-up. Damage is not touched here: a body on the ground takes
 * what the fight says it takes.
 */
export class EnemyReactions {
  private readonly states = new Map<string, State>();

  /** The enemy is gone, or everything starts over. */
  forget(id: string) {
    this.states.delete(id);
  }

  clear() {
    this.states.clear();
  }

  phase(id: string): ReactionPhase {
    const s = this.states.get(id);
    if (!s) return 'free';
    return s.pending && s.phase === 'stun' ? 'reel' : s.phase;
  }

  /** False while stunned, reeling, in the air, on the ground or getting up: no walking and no new blow. */
  canAct(id: string): boolean {
    const s = this.states.get(id);
    return !s || (s.phase === 'free' && !s.pending);
  }

  isDowned(id: string): boolean {
    const s = this.states.get(id);
    return !!s && DOWNED.has(s.phase);
  }

  isLying(id: string): boolean {
    return this.states.get(id)?.phase === 'down';
  }

  look(id: string): Readonly<ReactionLook> {
    return this.states.get(id) ?? NO_LOOK;
  }

  /** -1 or 1: the way it falls, or the way it reels toward its fall. */
  fallDir(id: string): -1 | 1 {
    const s = this.states.get(id);
    if (!s) return 1;
    return s.pending ? (s.pendingDirX < 0 ? -1 : 1) : s.fallDir;
  }

  /** A skill put it somewhere: whatever push it had is over. */
  stopPush(id: string) {
    const s = this.states.get(id);
    if (s) s.vx = s.vz = 0;
  }

  /** `inWindup`: it is winding up a blow right now. */
  hit(id: string, isBoss: boolean, hit: ReactionHit, inWindup: boolean): ReactionResult {
    const s = this.ensure(id, isBoss);
    const res: ReactionResult = { canceled: false, armed: false, otg: false };
    const dot = !!hit.dot;
    // a way that is no number pushes nowhere, rather than sending the body off the map
    const dirX = Number.isFinite(hit.dirX) ? hit.dirX : 0;
    const dirZ = Number.isFinite(hit.dirZ) ? hit.dirZ : 0;
    if (s.phase === 'down') {
      // a body on the ground only bounces: it gets up no later and loses no poise
      res.otg = true;
      if (!dot) s.otgBounce = OTG_BOUNCE.sec;
      return res;
    }
    const tier = hit.tier ?? classifyReactionTier(hit);
    const push = KNOCKBACK_SPEED[tier] * (s.isBoss ? BOSS_KNOCKBACK_MULT : 1);
    // a body already flying is never blasted on across the room by the blows that follow it
    const shove = (share: number) => {
      if (push > 0 && s.phase !== 'air') this.push(s, dirX * push * share, dirZ * push * share);
    };
    // a tick neither waits on nor restarts an armed fall
    if (dot) {
      shove(s.pending ? KNOCKDOWN_PENDING_PUSH_SHARE : 1);
      return res;
    }

    const ultimate = !!hit.ultimate;
    const heavy = !!hit.heavy;
    if (s.isBoss) {
      shove(1);
      if (inWindup && ultimate && heavy) {
        this.enter(s, 'stun', BOSS_CANCEL_STUN_SEC);
        res.canceled = true;
      }
      return res;
    }
    if (DOWNED.has(s.phase)) {
      shove(1);
      return res;
    }

    // a fall already armed: each blow keeps it reeling in reach and starts the wait again
    if (s.pending) {
      this.arm(s, dirX, dirZ, push);
      shove(KNOCKDOWN_PENDING_PUSH_SHARE);
      res.armed = true;
      return res;
    }

    // an ultimate's light setup beats (the rising cuts of Sunrise) neither drain poise nor floor it; only its heavy blow does
    const setupBeat = ultimate && !heavy;
    if (!setupBeat) {
      s.poise -= POISE_DAMAGE[tier] * (hit.multi ? 0.5 : 1);
      s.poiseIdle = 0;
    }
    const knocks = (ultimate && heavy) || !!hit.launch || (heavy && !!hit.crit) || (!setupBeat && s.poise <= 0);
    if (knocks && s.armor <= 0) {
      res.canceled = inWindup;
      this.arm(s, dirX, dirZ, push);
      shove(KNOCKDOWN_PENDING_PUSH_SHARE);
      res.armed = true;
      return res;
    }
    s.poise = Math.max(0, s.poise);
    shove(1);

    if (inWindup) {
      // only the skill's own weight breaks a blow: a lucky critical hit is a flinch
      if (!heavy && !ultimate) return res;
      this.enter(s, 'stun', Math.max(HITSTUN_SEC[tier], HITSTUN_SEC.medium));
      res.canceled = true;
      return res;
    }
    const stun = HITSTUN_SEC[tier];
    if (stun > 0) {
      const left = s.phase === 'stun' ? s.left : 0;
      if (stun > left) this.enter(s, 'stun', stun);
    }
    return res;
  }

  /** A launching crowd control, or any other reason to fall now. False when it cannot fall now. */
  knockDown(id: string, isBoss: boolean, dirX: number): boolean {
    const s = this.ensure(id, isBoss);
    if (s.isBoss || DOWNED.has(s.phase) || s.armor > 0) return false;
    this.fallNow(s, dirX);
    return true;
  }

  /** Its blow was parried: it reels; an armed fall stays armed, and the reel lasts at least until it falls. */
  parried(id: string, isBoss: boolean) {
    const s = this.ensure(id, isBoss);
    if (DOWNED.has(s.phase)) return;
    const stun = s.isBoss ? PARRY_STUN_SEC.boss : PARRY_STUN_SEC.normal;
    this.enter(s, 'stun', Math.max(stun, s.pending ? s.pendingLeft + KNOCKDOWN_PENDING_STUN_MARGIN : 0));
  }

  /** Moves one enemy's answer on by `dt`; what its push moved it by comes back, for the fight to keep in bounds. */
  step(id: string, dt: number): Readonly<ReactionStep> {
    const s = this.states.get(id);
    if (!s) return NO_STEP;
    const out: ReactionStep = { dx: 0, dz: 0, landed: false };
    s.armor = Math.max(0, s.armor - dt);
    if (!DOWNED.has(s.phase)) {
      s.poiseIdle += dt;
      // only the time past the delay counts, so the frame that crosses it regains no more than it should
      if (s.poiseIdle > POISE_REGEN_DELAY) s.poise = Math.min(POISE_MAX, s.poise + POISE_REGEN_RATE * Math.min(dt, s.poiseIdle - POISE_REGEN_DELAY));
    }
    if (s.vx !== 0 || s.vz !== 0) {
      const decay = Math.exp(-KNOCKBACK_DRAG * dt);
      const travel = (1 - decay) / KNOCKBACK_DRAG;
      out.dx = s.vx * travel;
      out.dz = s.vz * travel;
      s.vx *= decay;
      s.vz *= decay;
      if (Math.hypot(s.vx, s.vz) < KNOCKBACK_STILL_SPEED) s.vx = s.vz = 0;
    }
    // an armed fall: the blows have stopped long enough, so it goes now, with one clean launch
    let phaseDt = dt;
    if (s.pending && s.phase !== 'air') {
      const waited = s.pendingLeft;
      s.pendingLeft -= dt;
      if (s.pendingLeft <= 0) {
        this.firePending(s);
        // the new flight only gets the part of the step after the wait ran out
        phaseDt = Math.max(0, dt - Math.max(0, waited));
      }
    }
    this.stepPhase(s, phaseDt, out);
    // at rest and whole again: nothing to keep
    if (s.phase === 'free' && !s.pending && s.vx === 0 && s.vz === 0 && s.poise >= POISE_MAX && s.armor <= 0) this.states.delete(id);
    return out;
  }

  // ---------- inside ----------

  private ensure(id: string, isBoss: boolean): State {
    let s = this.states.get(id);
    if (!s) {
      s = {
        isBoss, phase: 'free', left: 0, sec: 0, vx: 0, vz: 0, poise: POISE_MAX, poiseIdle: 0, armor: 0,
        pending: false, pendingLeft: 0, pendingDirX: 1, pendingDirZ: 0, pendingPush: 0, fallDir: 1, lyingFor: 0, otgBounce: 0, lift: 0, fall: 0,
      };
      this.states.set(id, s);
    }
    return s;
  }

  private enter(s: State, phase: State['phase'], sec: number) {
    s.phase = phase;
    s.left = s.sec = sec;
  }

  /** The stronger push wins; pushes are never added up, so a volley does not fling a body across the room. */
  private push(s: State, vx: number, vz: number) {
    if (Math.hypot(vx, vz) > Math.hypot(s.vx, s.vz)) {
      s.vx = vx;
      s.vz = vz;
    }
  }

  private arm(s: State, dirX: number, dirZ: number, push: number) {
    s.pending = true;
    s.pendingLeft = KNOCKDOWN_SETTLE_SEC;
    s.pendingDirX = dirX;
    s.pendingDirZ = dirZ;
    s.pendingPush = Math.max(s.pendingPush, push);
    const reel = KNOCKDOWN_SETTLE_SEC + KNOCKDOWN_PENDING_STUN_MARGIN;
    if (s.phase !== 'stun' || s.left < reel) this.enter(s, 'stun', reel);
  }

  private fallNow(s: State, dirX: number) {
    s.fallDir = dirX < 0 ? -1 : 1;
    s.lyingFor = 0;
    s.otgBounce = 0;
    s.pending = false;
    s.pendingLeft = 0;
    s.pendingPush = 0;
    this.enter(s, 'air', AIRBORNE_SEC);
  }

  private firePending(s: State) {
    const len = Math.hypot(s.pendingDirX, s.pendingDirZ);
    const [ux, uz] = len > 1e-6 ? [s.pendingDirX / len, s.pendingDirZ / len] : [s.fallDir, 0];
    const speed = Math.max(0, Math.min(KNOCKBACK_SPEED.finisher, s.pendingPush));
    this.fallNow(s, ux);
    if (speed > 0) this.push(s, ux * speed, uz * speed);
  }

  private stepPhase(s: State, dt: number, out: ReactionStep) {
    const flat = -s.fallDir * FALL_ANGLE_RAD;
    switch (s.phase) {
      case 'air': {
        s.left -= dt;
        const u = clamp01(1 - s.left / s.sec);
        s.lift = Math.sin(Math.PI * u) * AIRBORNE_LIFT;
        s.fall = flat * easeOut(u);
        if (s.left <= 0) {
          this.enter(s, 'down', LYING_SEC);
          s.lyingFor = 0;
          s.fall = flat;
          s.lift = LYING_REST_LIFT;
          out.landed = true;
        }
        return;
      }
      case 'down': {
        s.left -= dt;
        s.lyingFor += dt;
        s.fall = flat;
        let lift = LYING_REST_LIFT;
        if (s.lyingFor < LAND_BOUNCE.sec) lift += Math.sin(Math.PI * (s.lyingFor / LAND_BOUNCE.sec)) * LAND_BOUNCE.height;
        if (s.otgBounce > 0) {
          s.otgBounce = Math.max(0, s.otgBounce - dt);
          lift += Math.sin(Math.PI * (1 - s.otgBounce / OTG_BOUNCE.sec)) * OTG_BOUNCE.height;
        }
        s.lift = lift;
        if (s.left <= 0) {
          s.otgBounce = 0;
          this.enter(s, 'getup', GETUP_SEC);
        }
        return;
      }
      case 'getup': {
        s.left -= dt;
        const k = 1 - easeInOut(clamp01(1 - s.left / s.sec));
        s.fall = flat * k;
        s.lift = LYING_REST_LIFT * k;
        if (s.left <= 0) {
          s.fall = 0;
          s.lift = 0;
          s.poise = POISE_MAX;
          s.poiseIdle = 0;
          s.armor = GETUP_ARMOR_SEC;
          this.enter(s, 'free', 0);
        }
        return;
      }
      case 'stun': {
        s.left -= dt;
        if (s.left <= 0) this.enter(s, 'free', 0);
        return;
      }
      default:
    }
  }
}

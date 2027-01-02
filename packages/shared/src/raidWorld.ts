import { CrowdControl } from './crowdControl.js';
import { EnemyReactions, KNOCKDOWN_REEL_LEAN, type ReactionPhase, type ReactionTier } from './enemyReaction.js';
import {
  RAID_BODY, RAID_BOSS_STAGE, RAID_STAGES, floorDistance, onTrail, raidCentre, raidEnemyStats, raidMetres, raidPx,
  type RaidKind, type RaidPoint, type RaidShape,
} from './forestRaid.js';
import { GROUND_DEPTH_RATIO } from './hitbox25d.js';
import type { SkillCrowdControl } from './types.js';

/**
 * Everything in the forest trail that is not a player (docs/41-forest-raid.md): who is awake, whom they go for, what they
 * strike with, and how far the party has come. Times in seconds, distances in combat px. Every number here is provisional.
 */

/** `clear`: the way on is open. `exit`: the boss is gone and the run is over. */
export type RaidPhase = 'walk' | 'clear' | 'arrival' | 'fight' | 'departure' | 'exit';
export const RAID_PHASES: readonly RaidPhase[] = ['walk', 'clear', 'arrival', 'fight', 'departure', 'exit'];
export const RAID_ARRIVAL_SEC = 3.8;
export const RAID_DEPARTURE_SEC = 3.6;
/** The boss does not wait longer than this for those still on their way. */
const GATHER_SEC = 8;

/** The answers to blows come last: their numbers on the wire stay what they were (docs: enemyReaction). */
export type RaidPose = 'still' | 'walk' | 'wind' | 'dash' | 'roar' | 'stun' | 'reel' | 'air' | 'down' | 'getup';
export const RAID_POSES: readonly RaidPose[] = ['still', 'walk', 'wind', 'dash', 'roar', 'stun', 'reel', 'air', 'down', 'getup'];
const REACTION_POSE: Readonly<Record<Exclude<ReactionPhase, 'free'>, RaidPose>> = { stun: 'stun', reel: 'reel', air: 'air', down: 'down', getup: 'getup' };
/** What an attack is, for how it is shown. */
export type RaidLook = 'lunge' | 'swing' | 'throw' | 'slam' | 'gore' | 'charge' | 'stomp' | 'wave' | 'rain';
export const RAID_LOOKS: readonly RaidLook[] = ['lunge', 'swing', 'throw', 'slam', 'gore', 'charge', 'stomp', 'wave', 'rain'];

export interface RaidFoe extends RaidPoint {
  /** stage × 10 + its place in the stage's list */
  id: number;
  kind: RaidKind;
  hp: number;
  maxHp: number;
  face: 1 | -1;
  pose: RaidPose;
  enraged: boolean;
  /** knocked up or lying: world units off the floor, and the lean of the whole body in radians (+ and - by the way it falls) */
  lift?: number;
  fall?: number;
  /** reeling toward a fall: the lean away from the blow, radians, signed like `fall` */
  reel?: number;
}

/** What a player's game knows of one of its blows; without it a blow only costs health. */
export interface RaidHitMeta {
  /** the skill's own weight, never raised by a critical hit */
  heavy?: boolean;
  crit?: boolean;
  ultimate?: boolean;
  dot?: boolean;
  /** one of many quick hits of the same cast */
  multi?: boolean;
  /** the last blow of a basic combo */
  finisher?: boolean;
  /** unit way of the blow on the floor, depth z-stretched */
  dirX?: number;
  dirZ?: number;
  tier?: ReactionTier;
}

export interface RaidAttack {
  n: number;
  by: number;
  look: RaidLook;
  shape: RaidShape;
  /** until it lands, and how long it was announced */
  left: number;
  of: number;
  atk: number;
}

export type RaidWorldEvent =
  | { type: 'tell'; attack: RaidAttack }
  /** everything this enemy had announced is called off */
  | { type: 'off'; by: number }
  /** a blow broke what this enemy was winding up */
  | { type: 'cancel'; by: number }
  | { type: 'strike'; attack: RaidAttack }
  | { type: 'fell'; id: number }
  | { type: 'enraged'; id: number };

/** Someone standing and fighting. */
export interface RaidTarget extends RaidPoint {
  seat: number;
}

interface Foe extends RaidFoe {
  home: RaidPoint;
  awake: boolean;
  atk: number;
  /** until it may attack again, and until a special one may come again */
  rest: number;
  special: number;
  /** charmed: someone else leads it */
  held: number;
  target: number | null;
  /** steps back after a blow */
  back: number;
  dash: { x: number; y: number; left: number; speed: number } | null;
  /** boss: what it did last, and charges still to come */
  last: RaidLook | null;
  again: number;
  roar: number;
}

const MAX_STEP_SEC = 1 / 30;
/** An enemy sees someone this close, and calls those this near to it. */
const SIGHT = 300;
const CALL = 230;
/** Everyone gone further than this is forgotten. */
const LOSE = 760;
const SPEED: Record<RaidKind, number> = { slime: 104, goblin: 132, chief: 112, boar: 104 };
const ENRAGED_SPEED = 1.25;
/** After its blow was broken, a little while before the next one. */
const CANCEL_REST_SEC = 0.6;
/** Going for another one only when they are clearly nearer. */
const SWITCH_RATIO = 0.75;

const unit = (from: RaidPoint, to: RaidPoint) => {
  const x = to.x - from.x;
  const y = (to.y - from.y) * GROUND_DEPTH_RATIO;
  const far = Math.hypot(x, y);
  return far < 1 ? { x: 1, y: 0, far } : { x: x / far, y: y / far, far };
};

export class RaidWorld {
  index = 0;
  phase: RaidPhase = 'walk';
  /** seconds in this phase */
  elapsed = 0;
  size: number;
  /** how many already stand where the next part begins */
  gathered = 0;
  /** goes up when everyone fell and the part starts over */
  tries = 0;
  foes: Foe[] = [];
  attacks: RaidAttack[] = [];
  private events: RaidWorldEvent[] = [];
  private readonly crowd = new CrowdControl();
  private readonly reactions = new EnemyReactions();
  private attackNo = 0;
  private waiting = 0;

  constructor(size: number, private readonly random: () => number = Math.random) {
    this.size = size;
    this.foes = this.spawn(0);
  }

  takeEvents(): RaidWorldEvent[] {
    return this.events.splice(0);
  }

  /** Someone joined or left: everyone keeps the share of health they had. */
  resize(size: number) {
    if (size === this.size) return;
    this.size = size;
    for (const f of this.foes) {
      const s = raidEnemyStats(f.kind, size);
      f.hp = Math.max(1, Math.round((f.hp / f.maxHp) * s.hp));
      f.maxHp = s.hp;
      f.atk = s.atk;
    }
  }

  /** Starts a part over, as after everyone fell. */
  restart(index = this.index) {
    this.tries += 1;
    this.index = index;
    this.foes = [];
    this.attacks = [];
    this.foes = this.spawn(index);
    for (const f of this.foes) this.crowd.forget(String(f.id));
    this.reactions.clear();
    this.enter(index === RAID_BOSS_STAGE ? 'fight' : 'walk');
    if (this.phase === 'fight') this.wakeBoss();
  }

  /** Returns what it really cost them. `meta`: how the blow lands, for the push, the stun and the fall. */
  hit(id: number, damage: number, meta?: RaidHitMeta): number {
    const f = this.foes.find((it) => it.id === id);
    if (!f || (f.kind === 'boar' && this.phase !== 'fight')) return 0;
    const taken = Math.min(f.hp, Math.max(0, Math.round(damage)));
    f.hp -= taken;
    this.wake(f);
    if (f.hp > 0) {
      // a blow that cost nothing (a shield, a zero roll) does not move or stun it
      if (meta && taken > 0) this.react(f, meta);
      if (f.kind === 'boar' && !f.enraged && f.hp <= f.maxHp / 2) this.enrage(f);
      return taken;
    }
    this.callOff(f);
    this.foes = this.foes.filter((it) => it !== f);
    this.crowd.forget(String(id));
    this.reactions.forget(String(id));
    this.events.push({ type: 'fell', id });
    return taken;
  }

  /** `fromX`: where whoever cast it stands, for the way a launch throws it. */
  applyCc(id: number, cc: SkillCrowdControl, fromX?: number) {
    const f = this.foes.find((it) => it.id === id);
    if (!f) return;
    const boss = f.kind === 'boar';
    this.crowd.apply(String(id), boss, cc);
    if (cc.type !== 'launch' || boss) return;
    const dirX = fromX === undefined ? -f.face : f.x >= fromX ? 1 : -1;
    if (this.reactions.knockDown(String(id), false, dirX)) {
      this.callOff(f);
      f.dash = null;
    }
  }

  /** A blow's push, stun, broken wind-up or fall. */
  private react(f: Foe, meta: RaidHitMeta) {
    const mx = Number.isFinite(meta.dirX) ? meta.dirX! : 0;
    const mz = Number.isFinite(meta.dirZ) ? meta.dirZ! : 0;
    const len = Math.hypot(mx, mz);
    // the way is not told: away from whom it faces
    const [dirX, dirZ] = len > 1e-3 ? [mx / len, mz / len] : [-f.face, 0];
    const winding = this.attacks.some((a) => a.by === f.id);
    const res = this.reactions.hit(String(f.id), f.kind === 'boar', { ...meta, dirX, dirZ }, winding);
    if (res.canceled && winding) {
      this.callOff(f);
      this.events.push({ type: 'cancel', by: f.id });
      f.rest = Math.max(f.rest, CANCEL_REST_SEC);
    }
    if (!this.reactions.canAct(String(f.id))) f.dash = null;
  }

  /** A skill pulls or pushes an enemy; the boss only follows a charm. */
  move(id: number, x: number, y: number) {
    const f = this.foes.find((it) => it.id === id);
    if (!f || (f.kind === 'boar' && f.held <= 0)) return;
    Object.assign(f, this.keep(f, { x, y }));
    f.dash = null;
  }

  hold(id: number, sec: number) {
    const f = this.foes.find((it) => it.id === id);
    if (!f) return;
    if (f.held <= 0) this.callOff(f);
    this.wake(f);
    f.held = Math.max(f.held, sec);
    f.dash = null;
  }

  step(dt: number, targets: readonly RaidTarget[]) {
    const steps = Math.max(1, Math.ceil(dt / MAX_STEP_SEC - 1e-9));
    for (let i = 0; i < steps; i++) this.advance(dt / steps, targets);
  }

  private advance(dt: number, targets: readonly RaidTarget[]) {
    this.elapsed += dt;
    this.crowd.tick(dt);
    this.go(dt, targets);
    if (this.phase === 'arrival' || this.phase === 'departure' || this.phase === 'exit') return;
    for (const f of this.foes) this.act(f, dt, targets);
    this.land(dt);
    this.spread();
  }

  // ---------- the way through ----------

  private enter(phase: RaidPhase) {
    this.phase = phase;
    this.elapsed = 0;
    this.waiting = 0;
    this.gathered = 0;
  }

  private go(dt: number, targets: readonly RaidTarget[]) {
    const { phase } = this;
    if (phase === 'walk' && !this.foes.some((f) => this.stageOf(f) === this.index)) {
      this.enter('clear');
      if (this.index + 1 < RAID_BOSS_STAGE) this.foes.push(...this.spawn(this.index + 1)); // seen from afar
    } else if (phase === 'clear') {
      const next = RAID_STAGES[this.index + 1].start - 0.05;
      this.gathered = targets.filter((t) => raidMetres(t.x) >= next).length;
      if (!this.gathered) return;
      this.waiting += dt;
      const boss = this.index + 1 === RAID_BOSS_STAGE;
      if (boss && this.gathered < targets.length && this.waiting < GATHER_SEC) return;
      this.index += 1;
      this.enter(boss ? 'arrival' : 'walk');
    } else if (phase === 'arrival' && this.elapsed >= RAID_ARRIVAL_SEC) {
      this.foes = this.spawn(RAID_BOSS_STAGE);
      this.enter('fight');
      this.wakeBoss();
    } else if (phase === 'fight' && this.foes.length === 0) {
      this.attacks = [];
      this.enter('departure');
    } else if (phase === 'departure' && this.elapsed >= RAID_DEPARTURE_SEC) this.enter('exit');
  }

  private stageOf = (f: RaidFoe) => Math.floor(f.id / 10);

  private spawn(stage: number): Foe[] {
    return RAID_STAGES[stage].spawns.map(([kind, x, z], n) => {
      const home = raidPx(x, raidCentre(x) + z);
      const { hp, atk } = raidEnemyStats(kind, this.size);
      return {
        id: stage * 10 + n, kind, ...home, home, hp, maxHp: hp, atk, face: -1, pose: 'still', enraged: false, awake: false,
        rest: 0, special: 1 + this.random() * 2, held: 0, target: null, back: 0, dash: null, last: null, again: 0, roar: 0,
      };
    });
  }

  private wakeBoss() {
    const boss = this.foes[0];
    boss.awake = true;
    boss.rest = 1;
  }

  /** Nobody leaves the part of the trail they belong to. */
  private keep(f: Foe, to: RaidPoint): RaidPoint {
    const { start, end } = RAID_STAGES[this.stageOf(f)];
    return onTrail(to, start + 1, end - 0.5);
  }

  // ---------- what one enemy does ----------

  private wake(f: Foe) {
    if (f.awake) return;
    for (const near of this.foes) {
      if (near.awake || this.stageOf(near) !== this.stageOf(f) || floorDistance(near, f) > CALL) continue;
      near.awake = true;
      near.rest = 0.5 + this.random() * 0.9;
    }
  }

  private act(f: Foe, dt: number, targets: readonly RaidTarget[]) {
    f.rest = Math.max(0, f.rest - dt);
    f.special = Math.max(0, f.special - dt);
    f.back = Math.max(0, f.back - dt);
    f.held = Math.max(0, f.held - dt);
    f.pose = 'still';
    // pushed, stunned, in the air or on the ground: no walking and no blow
    const key = String(f.id);
    const moved = this.reactions.step(key, dt);
    if (moved.dx !== 0 || moved.dz !== 0) Object.assign(f, this.keep(f, { x: f.x + moved.dx, y: f.y + moved.dz / GROUND_DEPTH_RATIO }));
    const look = this.reactions.look(key);
    f.lift = look.lift;
    f.fall = look.fall;
    const answer = this.reactions.phase(key);
    // the same lean as the automatic dungeon: away from the blow, whichever side it came from
    f.reel = answer === 'reel' ? this.reactions.fallDir(key) * -KNOCKDOWN_REEL_LEAN : 0;
    if (answer !== 'free') {
      f.pose = REACTION_POSE[answer];
      f.dash = null;
      return;
    }
    if (f.held > 0) {
      f.pose = 'walk';
      return;
    }
    const boss = f.kind === 'boar';
    if (!this.crowd.canAct(String(f.id))) {
      // the boss only loses time; the others drop what they were winding up
      if (!boss) {
        this.callOff(f);
        f.dash = null;
        f.rest = Math.max(f.rest, 0.6);
      }
      return;
    }
    if (f.dash) {
      f.pose = 'dash';
      const { dash } = f;
      const sec = Math.min(dt, dash.left);
      this.walk(f, dash.x, dash.y, dash.speed * sec);
      dash.left -= dt;
      if (dash.left <= 0) f.dash = null;
      return;
    }
    if (f.roar > 0) {
      f.roar -= dt;
      f.pose = 'roar';
      return;
    }
    if (this.attacks.some((a) => a.by === f.id && a.look !== 'rain' && a.look !== 'wave')) {
      f.pose = 'wind';
      return;
    }
    const target = this.pick(f, targets);
    if (!f.awake) {
      if (!target || floorDistance(f, target) > SIGHT) return;
      this.wake(f);
    }
    if (!target) return this.goHome(f, dt);
    const way = unit(f, target);
    f.face = target.x >= f.x ? 1 : -1;
    if (boss) return this.fightAsBoss(f, dt, target, targets);
    if (f.back > 0) {
      f.pose = 'walk';
      this.walk(f, -way.x, -way.y, this.pace(f) * 0.6 * dt);
      return;
    }
    const near = RAID_BODY[f.kind] + 50;
    if (f.rest <= 0 && this.mayStrike(targets.length) && this.strikeAt(f, target, way, near)) return;
    if (way.far > near) {
      f.pose = 'walk';
      this.walk(f, way.x, way.y, Math.min(way.far - near, this.pace(f) * dt));
    }
  }

  private pace(f: Foe): number {
    return SPEED[f.kind] * (f.enraged ? ENRAGED_SPEED : 1) * this.crowd.moveMult(String(f.id));
  }

  private walk(f: Foe, x: number, y: number, dist: number) {
    Object.assign(f, this.keep(f, { x: f.x + x * dist, y: f.y + (y * dist) / GROUND_DEPTH_RATIO }));
  }

  private goHome(f: Foe, dt: number) {
    const way = unit(f, f.home);
    if (way.far < 6) {
      f.awake = f.kind === 'boar';
      f.target = null;
      return;
    }
    f.pose = 'walk';
    f.face = f.home.x >= f.x ? 1 : -1;
    this.walk(f, way.x, way.y, Math.min(way.far, this.pace(f) * dt));
  }

  /** The nearest one, but not a new one at every step. */
  private pick(f: Foe, targets: readonly RaidTarget[]): RaidTarget | null {
    let best: RaidTarget | null = null;
    let far = LOSE;
    for (const t of targets) {
      const d = floorDistance(f, t) * (t.seat === f.target ? SWITCH_RATIO : 1);
      if (d < far) [best, far] = [t, d];
    }
    f.target = best?.seat ?? null;
    return best;
  }

  /** Never all at once: one more than there are players to dodge them. */
  private mayStrike(players: number): boolean {
    return new Set(this.attacks.map((a) => a.by)).size < players + 1;
  }

  private tell(f: Foe, look: RaidLook, shape: RaidShape, sec: number, mult = 1) {
    const attack: RaidAttack = { n: ++this.attackNo, by: f.id, look, shape, left: sec, of: sec, atk: Math.round(f.atk * mult) };
    this.attacks.push(attack);
    this.events.push({ type: 'tell', attack });
  }

  private callOff(f: Foe) {
    if (!this.attacks.some((a) => a.by === f.id)) return;
    this.attacks = this.attacks.filter((a) => a.by !== f.id);
    this.events.push({ type: 'off', by: f.id });
  }

  /** False when nothing it can do reaches them from here. */
  private strikeAt(f: Foe, target: RaidPoint, way: { x: number; y: number; far: number }, near: number): boolean {
    const { x, y } = f;
    if (f.kind === 'slime') {
      if (way.far > 140) return false;
      this.tell(f, 'lunge', { kind: 'lane', x, y, ax: way.x, ay: way.y, length: 165, half: 26 }, 0.8);
      f.rest = 1.9 + this.random() * 0.8;
    } else if (way.far <= near + 16) {
      if (f.kind === 'chief') this.tell(f, 'slam', { kind: 'circle', x, y, r: 128 }, 1.05);
      else this.tell(f, 'swing', { kind: 'fan', x, y, ax: way.x, ay: way.y, r: 104, half: 0.95 }, 0.7);
      f.rest = 1.7 + this.random() * 0.7;
    } else if (f.special <= 0 && way.far >= 150 && way.far <= 360) {
      const at = { x: target.x, y: target.y };
      this.tell(f, 'throw', { kind: 'circle', ...at, r: 50 }, 0.95, 0.8);
      if (f.kind === 'chief') {
        for (const side of [-1, 1]) {
          const turned = { x: at.x - way.y * side * 105, y: at.y + (way.x * side * 105) / GROUND_DEPTH_RATIO };
          this.tell(f, 'throw', { kind: 'circle', ...this.keep(f, turned), r: 50 }, 0.95, 0.8);
        }
      }
      f.special = 4 + this.random() * 2.5;
      f.rest = 1.1;
    } else return false;
    return true;
  }

  /** What was announced lands. */
  private land(dt: number) {
    if (!this.attacks.length) return;
    const due: RaidAttack[] = [];
    this.attacks = this.attacks.filter((a) => {
      a.left -= dt;
      if (a.left > 0) return true;
      due.push(a);
      return false;
    });
    for (const attack of due) {
      this.events.push({ type: 'strike', attack });
      const f = this.foes.find((it) => it.id === attack.by);
      const { look, shape } = attack;
      if (!f) continue;
      if (shape.kind === 'lane') {
        const sec = look === 'charge' ? 0.42 : 0.24;
        f.dash = { x: shape.ax, y: shape.ay, left: sec, speed: (shape.length - (look === 'charge' ? 90 : 45)) / sec };
      } else if (look === 'swing') f.back = 0.45;
    }
  }

  /** Nobody stands inside another. */
  private spread() {
    const list = this.foes.filter((f) => f.awake);
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        const way = unit(a, b);
        const room = RAID_BODY[a.kind] + RAID_BODY[b.kind] + 8;
        if (way.far >= room) continue;
        const push = (room - way.far) * 0.5;
        this.walk(a, -way.x, -way.y, push);
        this.walk(b, way.x, way.y, push);
      }
    }
  }

  // ---------- the boss ----------

  private enrage(f: Foe) {
    f.enraged = true;
    f.roar = 1.3;
    f.rest = 0;
    f.dash = null;
    f.last = null;
    f.again = 0;
    f.special = 0;
    this.callOff(f);
    this.events.push({ type: 'enraged', id: f.id });
  }

  private fightAsBoss(f: Foe, dt: number, nearest: RaidTarget, targets: readonly RaidTarget[]) {
    const way = unit(f, nearest);
    if (f.rest > 0) {
      if (way.far > 150) {
        f.pose = 'walk';
        this.walk(f, way.x, way.y, this.pace(f) * dt);
      }
      return;
    }
    // another charge right after the first, at whoever is furthest
    const look: RaidLook = f.again > 0 ? 'charge' : this.choose(f, way.far);
    f.last = look;
    const hurry = f.enraged ? 0.68 : 1;
    f.rest = (look === 'rain' ? 1.5 : 1.9) * hurry;
    const { x, y } = f;
    if (look === 'gore') this.tell(f, 'gore', { kind: 'fan', x, y, ax: way.x, ay: way.y, r: 190, half: 1.1 }, 0.9);
    else if (look === 'stomp') {
      this.tell(f, 'stomp', { kind: 'circle', x, y, r: 185 }, 1.2, 1.2);
      this.tell(f, 'wave', { kind: 'ring', x, y, r: 345, inner: 185 }, 1.85, 0.8);
    } else if (look === 'rain') {
      for (const [i, at] of this.underRain(f, targets).entries()) this.tell(f, 'rain', { kind: 'circle', ...at, r: 74 }, 1.15 + i * 0.16, 0.8);
      f.roar = 0.9;
    } else {
      f.again = f.again > 0 ? f.again - 1 : f.enraged ? 1 : 0;
      const far = targets.reduce((a, b) => (floorDistance(f, b) > floorDistance(f, a) ? b : a));
      const to = unit(f, far);
      f.face = far.x >= f.x ? 1 : -1;
      this.tell(f, 'charge', { kind: 'lane', x, y, ax: to.x, ay: to.y, length: Math.min(620, to.far + 230), half: 58 }, f.last === 'charge' && f.again === 0 && f.enraged ? 0.85 : 1.15, 1.3);
      if (f.again > 0) f.rest = 0.15;
    }
  }

  private choose(f: Foe, far: number): RaidLook {
    const all: Array<[RaidLook, number]> =
      far < 215 ? [['gore', 4], ['stomp', 3], ['rain', 2], ['charge', 1]] : [['charge', 5], ['rain', 3], ['stomp', far < 360 ? 1 : 0]];
    const open = all.filter(([look, w]) => w > 0 && look !== f.last);
    let at = this.random() * open.reduce((n, [, w]) => n + w, 0);
    for (const [look, w] of open) if ((at -= w) < 0) return look;
    return open[0][0];
  }

  /** One under everybody, and some beside them. */
  private underRain(f: Foe, targets: readonly RaidTarget[]): RaidPoint[] {
    const spots = targets.map(({ x, y }) => ({ x, y }));
    const more = f.enraged ? 5 : 3;
    for (let i = 0; i < more; i++) {
      const around = targets[i % targets.length];
      const a = this.random() * Math.PI * 2;
      const r = 110 + this.random() * 130;
      spots.push(this.keep(f, { x: around.x + Math.cos(a) * r, y: around.y + (Math.sin(a) * r) / GROUND_DEPTH_RATIO }));
    }
    return spots;
  }
}

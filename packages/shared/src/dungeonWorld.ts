import { CrowdControl } from './crowdControl.js';
import { EnemyReactions, KNOCKDOWN_REEL_LEAN, REACTION_LIFT_PX } from './enemyReaction.js';
import { stageScale } from './gameData.js';
import type { DungeonZoneDef, SkillCrowdControl } from './types.js';

/**
 * The part of a dungeon everyone in it shares: enemies, the scrolling road, the cycle (docs/18-party-combat.md).
 * A lone player's browser runs it; for a party the server runs it and sends everyone the result.
 */

export const ARENA_W = 1120;
export const ROAD_TOP_Y = 350;
export const ROAD_BOTTOM_Y = 505;
export const KILLS_PER_BOSS = 10;
/** After everyone fell to a boss, this many kills bring it back. */
export const WIPE_KILLS_TO_BOSS = 3;
/** How long someone who fell stays down, in real seconds (docs/27-background-hunt.md §3-4). */
export const REVIVE_SEC = 30;

export type PartySize = 1 | 2 | 3 | 4;
export const PARTY_EXP_BONUS: Record<PartySize, number> = { 1: 0, 2: 15, 3: 30, 4: 50 };

/** The pack stops here and the fight begins. */
const ENGAGE_STOP_X = 640;
/** Knocked back enemies stay inside the arena. */
const ENEMY_MIN_X = 55;
const ENEMY_MAX_X = 940;
const SPAWN_DELAY_SEC = 0.38;
/** After its blow was broken, a little while before the next one. */
const CANCEL_REST_SEC = 0.6;
/** Longer steps (the server's ticks, double speed) are split, so every place computes the same movement. */
const MAX_STEP_SEC = 1 / 30;

const clampY = (y: number) => Math.max(ROAD_TOP_Y, Math.min(ROAD_BOTTOM_Y, y));
const clampEnemyX = (x: number) => Math.max(ENEMY_MIN_X, Math.min(ENEMY_MAX_X, x));

/** What a screen needs to show an enemy and fight it. */
export interface WorldEnemy {
  id: string;
  /** Index in the zone's `mobs`, or -1 for its boss. */
  mob: number;
  isBoss: boolean;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  facing: 1 | -1;
  /** Boss below half health. */
  enraged: boolean;
  frozen: boolean;
  staggered: boolean;
  /** px off the road: launched, knocked up or lying */
  lift: number;
  /** Knocked down: lean of the whole body in radians, + and - by the way it falls. Left out by older servers. */
  fall?: number;
  /** Reeling toward a fall: lean in radians, with the blow. */
  reel?: number;
  /** The strike being wound up. */
  telegraph: { x: number; y: number; radius: number; left: number } | null;
}

interface SimEnemy extends WorldEnemy {
  atk: number;
  speed: number;
  attackTimer: number;
  /** How many were fighting when it appeared; decides its strength and the EXP bonus. */
  size: PartySize;
}

export type WorldEvent =
  | { type: 'boss' }
  /** Everyone had fallen, so the enemies left. `boss`: one of them was the boss. */
  | { type: 'retreat'; boss: boolean }
  | { type: 'enraged'; x: number; y: number }
  /** A blow broke what an enemy was winding up. */
  | { type: 'cancel'; x: number; y: number }
  /** A knocked down enemy hit the ground. */
  | { type: 'landed'; x: number; y: number }
  | { type: 'strike'; x: number; y: number; radius: number; atk: number; fromX: number }
  | { type: 'kill'; x: number; y: number; isBoss: boolean; size: PartySize; rewardScale: number };

/** Implemented here and, for a party, by the client's view of the server's world. */
export interface CombatWorld {
  /** Living enemies only. */
  readonly enemies: readonly WorldEnemy[];
  readonly scrollX: number;
  /** Walking to the next pack; nobody fights. */
  readonly advancing: boolean;
  readonly stage: number;
  readonly bossCountdown: number;
  readonly size: PartySize;
  readonly speed: 1 | 2;
  setSpeed(speed: 1 | 2): void;
  /** `fromX`: where the attacker stands, which decides the knockback direction. `meta`: more of how the blow landed. */
  hit(id: string, damage: number, heavy: boolean, crit: boolean, fromX: number, meta?: DungeonHitMeta): void;
  applyCc(id: string, cc: SkillCrowdControl): void;
  moveEnemy(id: string, x: number, y: number): void;
}

/** What more a game knows of a blow than its weight and luck. */
export interface DungeonHitMeta {
  ultimate?: boolean;
  dot?: boolean;
  /** one of many quick hits of the same cast */
  multi?: boolean;
  /** the last blow of a basic combo */
  finisher?: boolean;
}

export interface WorldStart {
  stage: number;
  bossCountdown: number;
  enemies: readonly WorldEnemy[];
}

export class DungeonWorld implements CombatWorld {
  enemies: readonly SimEnemy[] = [];
  scrollX = 0;
  stage = 1;
  bossCountdown = KILLS_PER_BOSS;
  size: PartySize;
  speed: 1 | 2 = 1;
  private engaged = false;
  private scrollSpeed = 0;
  private spawnCooldown = 0;
  private nextId = 1;
  private cc = new CrowdControl();
  private readonly reactions = new EnemyReactions();
  private events: WorldEvent[] = [];

  constructor(private readonly zone: DungeonZoneDef, size: PartySize, from?: WorldStart) {
    this.size = size;
    if (!from) return;
    this.stage = from.stage;
    this.bossCountdown = from.bossCountdown;
    this.enemies = from.enemies.map((e) => ({ ...this.create(e.mob, e.x, e.y), ...e, id: String(this.nextId - 1), telegraph: e.telegraph && { ...e.telegraph } }));
  }

  get advancing(): boolean {
    return !this.engaged || this.enemies.length === 0;
  }

  setSpeed(speed: 1 | 2) {
    this.speed = speed;
  }

  /** Nobody is left standing: the enemies leave and a boss has to be earned again. The cycle stays. */
  retreat() {
    const boss = this.enemies.some((e) => e.isBoss);
    for (const e of this.enemies) {
      this.cc.forget(e.id);
      this.reactions.forget(e.id);
    }
    this.enemies = [];
    if (boss) this.bossCountdown = WIPE_KILLS_TO_BOSS;
    this.engaged = false;
    this.spawnCooldown = SPAWN_DELAY_SEC;
    this.events.push({ type: 'retreat', boss });
  }

  hit(id: string, damage: number, heavy: boolean, crit: boolean, fromX: number, meta?: DungeonHitMeta) {
    const en = this.enemies.find((e) => e.id === id);
    if (!en) return;
    // a body on the ground takes the whole blow: what a hit costs is the same as ever
    const taken = Number.isFinite(damage) ? Math.min(en.hp, Math.max(0, damage)) : 0;
    en.hp -= taken;
    // a blow that cost nothing does not move or stun it
    if (en.hp > 0 && taken > 0) {
      const res = this.reactions.hit(id, en.isBoss, { heavy, crit, ...meta, dirX: en.x >= fromX ? 1 : -1, dirZ: 0 }, !!en.telegraph);
      if (res.canceled && en.telegraph) {
        en.telegraph = null;
        en.attackTimer = Math.max(en.attackTimer, CANCEL_REST_SEC);
        this.events.push({ type: 'cancel', x: en.x, y: en.y });
      }
    }
    if (en.isBoss && !en.enraged && en.hp > 0 && en.hp <= en.maxHp * 0.5) {
      en.enraged = true;
      this.events.push({ type: 'enraged', x: en.x, y: en.y });
    }
    if (en.hp > 0) return;
    this.enemies = this.enemies.filter((e) => e !== en);
    this.cc.forget(id);
    this.reactions.forget(id);
    this.events.push({ type: 'kill', x: en.x, y: en.y, isBoss: en.isBoss, size: en.size, rewardScale: stageScale(this.stage) });
    if (en.isBoss) {
      this.stage += 1;
      this.bossCountdown = KILLS_PER_BOSS;
    } else this.bossCountdown = Math.max(0, this.bossCountdown - 1);
  }

  applyCc(id: string, cc: SkillCrowdControl) {
    const en = this.enemies.find((e) => e.id === id);
    if (!en) return;
    this.cc.apply(id, en.isBoss, cc);
    // a launch throws it over, away from where it looks
    if (cc.type === 'launch' && !en.isBoss && this.reactions.knockDown(id, false, -en.facing)) en.telegraph = null;
  }

  moveEnemy(id: string, x: number, y: number) {
    const en = this.enemies.find((e) => e.id === id);
    if (!en || en.isBoss) return;
    en.x = clampEnemyX(x);
    en.y = clampY(y);
    this.reactions.stopPush(id);
  }

  /**
   * Moves the world by `dt` (already multiplied by `speed`) and returns what happened since the last call.
   * Enemies go for the nearest of `targets`. `walk`: how far a player pushes the road on by walking right.
   */
  step(dt: number, targets: ReadonlyArray<{ x: number; y: number }>, walk = 0): WorldEvent[] {
    if (walk > 0) this.scrollBy(walk);
    const steps = Math.max(1, Math.ceil(dt / MAX_STEP_SEC - 1e-9));
    for (let i = 0; i < steps; i++) this.advance(dt / steps, targets);
    return this.takeEvents();
  }

  /** What happened since the last call, without waiting for the next step. */
  takeEvents(): WorldEvent[] {
    return this.events.splice(0);
  }

  private advance(dt: number, targets: ReadonlyArray<{ x: number; y: number }>) {
    this.scroll(dt);
    this.cc.tick(dt);
    if (this.enemies.length === 0) {
      this.spawnCooldown -= dt;
      if (this.spawnCooldown <= 0) {
        this.spawnCooldown = SPAWN_DELAY_SEC;
        this.spawnPack();
      }
    }
    for (const en of this.enemies) this.moveAndAttack(en, dt, targets);
    this.separate();
  }

  /** Scrolls the pack in, stops exactly when its first enemy reaches the fighting area, and stays until all are dead. */
  private scroll(dt: number) {
    const lead = Math.min(Infinity, ...this.enemies.map((e) => e.x));
    if (this.enemies.length === 0) this.engaged = false;
    else if (lead <= ENGAGE_STOP_X) this.engaged = true;
    if (this.engaged) {
      this.scrollSpeed = 0;
      return;
    }
    const ease = Math.min(1, dt * 12);
    if (this.enemies.length === 0) {
      this.scrollSpeed += (480 - this.scrollSpeed) * ease;
      this.scrollBy(this.scrollSpeed * dt);
      return;
    }
    const remaining = lead - ENGAGE_STOP_X;
    const target = Math.max(190, Math.min(520, remaining * 2.6 + 140));
    this.scrollSpeed += (target - this.scrollSpeed) * ease;
    const shift = Math.min(this.scrollSpeed * dt, remaining);
    this.scrollBy(shift);
    if (remaining - shift <= 0.5) {
      this.engaged = true;
      this.scrollSpeed = 0;
    }
  }

  private scrollBy(shift: number) {
    this.scrollX += shift;
    for (const en of this.enemies) {
      en.x -= shift;
      if (en.telegraph) en.telegraph.x -= shift;
    }
  }

  private create(mob: number, x: number, y: number): SimEnemy {
    const { zone, size } = this;
    const isBoss = mob < 0;
    const def = zone.mobs[mob];
    const scale = stageScale(this.stage);
    const maxHp = Math.round((isBoss ? zone.bossBaseHp : zone.mobBaseHp * (def?.hpWeight ?? 1)) * scale * (1 + (size - 1) * 0.55));
    return {
      id: String(this.nextId++),
      mob,
      isBoss,
      x,
      y,
      hp: maxHp,
      maxHp,
      facing: -1,
      enraged: false,
      frozen: false,
      staggered: false,
      lift: 0,
      telegraph: null,
      atk: Math.round((isBoss ? zone.bossBaseAtk : zone.mobBaseAtk * (def?.atkWeight ?? 1)) * scale * (1 + (size - 1) * 0.14)),
      speed: isBoss ? 88 : 96 + Math.random() * 18,
      attackTimer: isBoss ? 1.5 : 1.2 + Math.random() * 0.8,
      size,
    };
  }

  private spawnPack() {
    if (this.bossCountdown <= 0) {
      this.enemies = [this.create(-1, ARENA_W + 40, 425)];
      this.events.push({ type: 'boss' });
      return;
    }
    const count = Math.min(2 + this.size, this.bossCountdown);
    this.enemies = Array.from({ length: count }, (_, i) =>
      this.create(
        i % this.zone.mobs.length,
        ARENA_W + 20 + i * 48,
        ROAD_TOP_Y + 30 + ((i * 42 + Math.random() * 28) % (ROAD_BOTTOM_Y - ROAD_TOP_Y - 44)),
      ),
    );
  }

  private moveAndAttack(en: SimEnemy, dt: number, targets: ReadonlyArray<{ x: number; y: number }>) {
    // pushed back, stunned, reeling, knocked down: the same answers to blows as in every fight
    const moved = this.reactions.step(en.id, dt);
    if (moved.dx !== 0) en.x = clampEnemyX(en.x + moved.dx);
    if (moved.landed) this.events.push({ type: 'landed', x: en.x, y: en.y });
    const look = this.reactions.look(en.id);
    const answer = this.reactions.phase(en.id);
    en.fall = look.fall;
    en.reel = answer === 'reel' ? this.reactions.fallDir(en.id) * -KNOCKDOWN_REEL_LEAN : 0;

    // Stunned / frozen / airborne mobs drop their wind-up; bosses resist and keep it.
    const canAct = this.cc.canAct(en.id) && this.reactions.canAct(en.id);
    if (!canAct && !en.isBoss && en.telegraph) {
      en.telegraph = null;
      en.attackTimer = Math.max(en.attackTimer, 0.6);
    }
    en.frozen = this.cc.isFrozen(en.id);
    en.staggered = this.cc.isStaggered(en.id);
    en.lift = Math.max(this.cc.liftOf(en.id), look.lift * REACTION_LIFT_PX);

    if (en.telegraph) {
      en.telegraph.left -= dt;
      if (en.telegraph.left > 0) return;
      const { x, y, radius } = en.telegraph;
      this.events.push({ type: 'strike', x, y, radius, atk: en.atk, fromX: en.x });
      en.telegraph = null;
      return;
    }
    if (!this.engaged || !canAct || targets.length === 0) return;

    let target = targets[0];
    let dist = Infinity;
    for (const t of targets) {
      const d = Math.hypot(t.x - en.x, t.y - en.y);
      if (d < dist) [target, dist] = [t, d];
    }
    const dx = target.x - en.x;
    const dy = target.y - en.y;
    en.facing = dx >= 0 ? 1 : -1;
    if (dist > (en.isBoss ? 92 : 68)) {
      const speed = en.speed * (en.enraged ? 1.25 : 1) * this.cc.moveMult(en.id);
      en.x += (dx / dist) * speed * dt;
      en.y += (dy / dist) * speed * 0.72 * dt;
    }
    en.attackTimer -= dt;
    if (en.attackTimer > 0 || dist >= (en.isBoss ? 210 : 112)) return;
    en.telegraph = {
      x: target.x,
      y: target.y,
      radius: en.isBoss ? (en.enraged ? 125 : 105) : 60,
      left: telegraphSec(en),
    };
    en.attackTimer = en.isBoss ? (en.enraged ? 2 : 2.7) : 2.2;
  }

  /** Soft separation so mobs stay distinct. */
  private separate() {
    const list = this.enemies;
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.01;
        const minSep = a.isBoss || b.isBoss ? 72 : 48;
        if (dist >= minSep) continue;
        const push = (minSep - dist) * 0.5;
        a.x -= (dx / dist) * push;
        a.y = clampY(a.y - (dy / dist) * push);
        b.x += (dx / dist) * push;
        b.y = clampY(b.y + (dy / dist) * push);
      }
    }
  }
}

/** How long an enemy winds up its strike. */
export const telegraphSec = (en: Pick<WorldEnemy, 'isBoss'>): number => (en.isBoss ? 1.1 : 0.85);

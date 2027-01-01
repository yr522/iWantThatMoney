import { GROUND_DEPTH_RATIO, type ClassSkillDef, type GroundAim } from '@moratorium/shared';

/**
 * 궁수 Q: the bow is drawn for a moment, one arrow flies to the picked place, and a heart stands there. Enemies near it are
 * charmed: they walk up to it and strike it instead of anyone else, until its time or its health is up.
 * Distances are combat px; depth counts more, as on the 3D floor. Every number is provisional.
 */

export const CHARM = {
  /** the archer stands still while the bow is drawn */
  drawSec: 0.55,
  speed: 900,
  sec: 6,
  radius: 120,
  /** the heart's health: this much of the player's own, rounded up */
  hpMult: 2.5,
};

/** how close an enemy comes, from the edge of its body to the middle of the heart */
const STAND_OFF = 34;
const WALK_SPEED = 85;
/** an enemy strikes once in this time; the blow itself lands `BLOW_SEC` after it starts to swing */
const STRIKE_EVERY_SEC = 1.1;
const BLOW_SEC = 0.32;
const RECOVER_SEC = 0.2;

export const ARCHER_CHARM: ClassSkillDef = {
  id: 'archer_charm',
  name: '매혹의 화살',
  description: `활을 잠시 당겼다가 매혹의 화살을 쏩니다. 도착한 곳에 하트가 나타나 ${CHARM.sec}초 동안 머뭅니다. 구역 안의 적은 매혹되어 하트만 공격합니다. 하트의 체력은 내 최대 체력의 ${CHARM.hpMult * 100}%입니다(소수점 올림).`,
  mpCost: 20,
  cooldownSec: 12,
  powerMultiplier: 0,
  range: 380,
  kind: 'zone',
  color: '#FF5A7A',
  slotType: 'normal',
  unlockLevel: 1,
  aimMode: 'place',
  ai: { when: 'never', priority: 0 },
  fx: { zone: { sec: CHARM.sec, radius: CHARM.radius, at: 'front', frontOffset: 200 }, vfxId: 'archer_charm' },
};

interface Point {
  x: number;
  y: number;
}

export interface CharmEnemy extends Point {
  id: string;
  bodyRadius: number;
}

export interface CharmWorld {
  enemies(): readonly CharmEnemy[];
  /** false while stunned and the like: it neither walks nor strikes */
  canAct(id: string): boolean;
  /** 1, or less while slowed */
  pace(id: string): number;
  moveTo(id: string, x: number, y: number): void;
  /** how hard this enemy hits */
  damageOf(id: string): number;
  charmed(enemy: CharmEnemy): void;
  /** the arrow comes loose and is this long on its way */
  loosed(from: Point, aim: GroundAim, flightSec: number): void;
  landed(heart: CharmHeart): void;
  struck(heart: CharmHeart, by: string, damage: number): void;
  ended(heart: CharmHeart): void;
}

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, (a.y - b.y) * GROUND_DEPTH_RATIO);

export class CharmHeart implements Point {
  hp: number;
  left = CHARM.sec;
  blows = 0;
  end: 'broken' | 'over' | null = null;
  /** who is charmed, and how far into its next blow it is */
  private readonly held = new Map<string, number>();

  constructor(
    readonly x: number,
    readonly y: number,
    readonly maxHp: number,
  ) {
    this.hp = maxHp;
  }

  holds(id: string): boolean {
    return !this.end && this.held.has(id);
  }

  /** How far an enemy leans into its blow: below 0 as it draws back, 1 as it lands. */
  lunge(id: string): number {
    const t = this.held.get(id) ?? 0;
    if (t <= 0) return 0;
    if (t < BLOW_SEC * 0.7) return -0.35 * Math.sin((t / (BLOW_SEC * 0.7)) * Math.PI * 0.5);
    if (t < BLOW_SEC) return -0.35 + 1.35 * ((t - BLOW_SEC * 0.7) / (BLOW_SEC * 0.3));
    return Math.max(0, 1 - (t - BLOW_SEC) / RECOVER_SEC);
  }

  step(dt: number, world: CharmWorld) {
    if (this.end) return;
    this.left -= dt;
    for (const e of world.enemies()) {
      if (!this.held.has(e.id)) {
        if (apart(e, this) > CHARM.radius + e.bodyRadius) continue;
        this.held.set(e.id, 0);
        world.charmed(e);
      }
      this.drive(e, dt, world);
      if (this.hp <= 0) break;
    }
    if (this.hp <= 0) this.finish('broken', world);
    else if (this.left <= 0) this.finish('over', world);
  }

  finish(how: 'broken' | 'over', world: CharmWorld) {
    if (this.end) return;
    this.end = how;
    this.held.clear();
    world.ended(this);
  }

  private drive(e: CharmEnemy, dt: number, world: CharmWorld) {
    if (!world.canAct(e.id)) {
      this.held.set(e.id, 0);
      return;
    }
    const swing = this.held.get(e.id)!;
    const far = apart(e, this);
    const gap = far - (STAND_OFF + e.bodyRadius);
    const walk = WALK_SPEED * world.pace(e.id) * dt;
    if (swing === 0 && gap > 0.5) {
      const step = Math.min(gap, walk) / far;
      world.moveTo(e.id, e.x + (this.x - e.x) * step, e.y + (this.y - e.y) * step);
      return;
    }
    // the heart came up where it stood: it makes room, and strikes all the same
    if (gap < -0.5) {
      const step = Math.min(-gap, walk);
      if (far < 1) world.moveTo(e.id, e.x + step, e.y);
      else world.moveTo(e.id, e.x + ((e.x - this.x) * step) / far, e.y + ((e.y - this.y) * step) / far);
    }
    const next = swing + dt;
    this.held.set(e.id, next >= STRIKE_EVERY_SEC ? 0 : next);
    if (swing < BLOW_SEC && next >= BLOW_SEC) {
      const damage = world.damageOf(e.id);
      this.hp = Math.max(0, this.hp - damage);
      this.blows += 1;
      world.struck(this, e.id, damage);
    }
  }
}

/** The skill from the draw to the end of the heart. */
export class ArcherCharm {
  heart: CharmHeart | null = null;
  private draw: { left: number; from: Point; to: Point; hp: number } | null = null;
  private flight: { left: number; to: Point; hp: number } | null = null;

  get drawing(): boolean {
    return this.draw !== null;
  }

  cast(from: Point, to: Point, playerMaxHp: number) {
    this.draw = { left: CHARM.drawSec, from: { ...from }, to: { ...to }, hp: Math.ceil(playerMaxHp * CHARM.hpMult - 1e-9) };
  }

  /** Lets go of the bow without shooting; false when there was nothing drawn. */
  letGo(): boolean {
    const was = this.drawing;
    this.draw = null;
    return was;
  }

  holds(id: string): boolean {
    return this.heart?.holds(id) ?? false;
  }

  step(dt: number, world: CharmWorld) {
    this.heart?.step(dt, world);
    if (this.heart?.end) this.heart = null;
    if (this.flight && (this.flight.left -= dt) <= 0) {
      const { to, hp } = this.flight;
      this.flight = null;
      this.heart?.finish('over', world); // only one stands at a time
      this.heart = new CharmHeart(to.x, to.y, hp);
      world.landed(this.heart);
    }
    if (this.draw && (this.draw.left -= dt) <= 0) {
      const { from, to, hp } = this.draw;
      this.draw = null;
      const far = Math.max(1, apart(from, to));
      const aim = far > 1 ? { x: (to.x - from.x) / far, y: ((to.y - from.y) * GROUND_DEPTH_RATIO) / far } : { x: 1, y: 0 };
      const left = Math.max(0.08, far / CHARM.speed);
      this.flight = { left, to, hp };
      world.loosed(from, aim, left);
    }
  }

  clear() {
    this.heart = null;
    this.draw = null;
    this.flight = null;
  }
}

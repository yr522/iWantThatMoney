import { ARCHER_CHARM, ARCHER_LEAP, ARCHER_SLIDE, CHARM, GROUND_DEPTH_RATIO, KNIGHT_HORIZON, type ClassSkillDef, type StarterClassId } from '@moratorium/shared';
import { audioManager } from './audioManager';
import { ArcherCharm, type CharmWorld } from './archer/archerCharm';
import { ArcherMove } from './archer/archerMove';
import { BASIC_COMBO_HITS, BASIC_COMBO_WAIT_SEC, BasicCombo, basicAttackDef, basicFinisherDef, CROSS_SWING, crossSwingDef } from './basicAttack';
import { KnightKit } from './knight/knightKit';
import { PRIEST_SIDE_NAME, PriestScale, type PriestScaleView, type PriestSide } from './priest/priestScale';
import type { DawnStage } from './knight/dawnGauge';
import { castSkill, type SkillHost, type SkillRuntime, type SkillTarget } from './skillRuntime';

/**
 * How each class plays on the straight road of a hunt: its basic attacks, its skills and its gauge. Everything goes left
 * or right from the fighter. The practice room and the manual dungeon aim freely and keep their own version (Practice3DScene).
 */

const PRIEST_BASIC_WAIT_SEC = 1.9125;
/** The falling cross strikes this far around where it lands. */
const CROSS_RADIUS = 70;
const BASIC_SHOT_RADIUS = 10;
const CHARM_SHOT = { height: 54, muzzle: 30 };

export interface ClassKitHooks {
  hitStop?(sec: number): void;
  /** Takes time off a skill's cooldown. */
  hasten?(skillId: string, sec: number): void;
}

interface Point {
  x: number;
  y: number;
}

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, (a.y - b.y) * GROUND_DEPTH_RATIO);

export class ClassKit {
  /** What skills work through: the given host, with this class's own touches. */
  readonly host: SkillHost;
  private readonly knight: KnightKit | null;
  private readonly knightHost: SkillHost;
  private readonly archer: ArcherMove | null;
  private readonly charm: ArcherCharm | null;
  private readonly charmWorld: CharmWorld;
  private readonly basic: ClassSkillDef;
  private readonly finisher: ClassSkillDef | null;
  private readonly combo: BasicCombo | null;
  private readonly cross: ClassSkillDef | null;
  private place: Point | null = null;
  private rootSec = 0;

  constructor(
    readonly classId: StarterClassId,
    private readonly rt: SkillRuntime,
    base: SkillHost,
    private readonly hooks: ClassKitHooks = {},
  ) {
    const host: SkillHost = (this.host = Object.create(base) as SkillHost);
    host.player = () => ({ ...base.player(), ...(this.place ? { place: this.place } : {}) });
    this.knight = classId === 'knight'
      ? new KnightKit({
          hitStop: (sec) => hooks.hitStop?.(sec),
          refreshHorizon: () => hooks.hasten?.(KNIGHT_HORIZON.id, Infinity),
          hastenParry: (sec) => hooks.hasten?.('knight_parry', sec),
        })
      : null;
    this.knightHost = Object.create(host) as SkillHost;
    this.knightHost.fx = { ...base.fx, text: (x, y, s, c) => base.fx.text(x, y - 120, s, c) };
    this.archer = classId === 'archer' ? new ArcherMove() : null;
    this.charm = classId === 'archer' ? new ArcherCharm() : null;
    this.basic = basicAttackDef(classId);
    this.finisher = basicFinisherDef(classId);
    this.combo = this.finisher && new BasicCombo(BASIC_COMBO_HITS[classId]!);
    this.cross = classId === 'healer' ? crossSwingDef() : null;
    if (classId === 'healer') {
      const say = (side: PriestSide, text: string) => {
        const { x, y } = base.player();
        base.fx.text(x, y - 150, text, side === 'holy' ? '#FFE08A' : '#6EF0AE');
      };
      rt.priestScale = new PriestScale({
        entered: (side) => say(side, PRIEST_SIDE_NAME[side]),
        spent: (side, stronger) => {
          if (stronger) say(side, '강화!');
        },
      });
      host.hitInHitbox25D = (ox, oy, facing, box, dmg, heavy, aim) => {
        const hit = base.hitInHitbox25D?.(ox, oy, facing, box, dmg, heavy, aim) ?? [];
        if (box === this.cross?.hitbox && hit.length > 0) {
          audioManager.playThud(0.7);
          for (const { x, y } of hit) base.fx.castVfx?.({ kind: 'impact', vfxId: 'priest_cross_swing', x, y, aim: { x: facing, y: 0 } });
        }
        return hit;
      };
    }
    this.charmWorld = {
      enemies: () => base.targets().filter((t) => !t.isBoss && !t.ccImmune).map((t) => ({ ...t, bodyRadius: t.bodyRadius ?? 16 })),
      // held where they stand, next to the heart
      canAct: () => false,
      pace: () => 1,
      moveTo: () => {},
      damageOf: () => 0,
      charmed: (e) => this.hold(e.id),
      loosed: (from, aim, flightSec) => {
        audioManager.playSlash();
        const x = from.x + aim.x * CHARM_SHOT.muzzle;
        const y = from.y + (aim.y * CHARM_SHOT.muzzle) / GROUND_DEPTH_RATIO;
        base.fx.castVfx?.({
          kind: 'projectile', vfxId: 'archer_charm', x, y: y - CHARM_SHOT.height, groundY: y,
          vx: Math.max(1, CHARM.speed * flightSec - CHARM_SHOT.muzzle) / flightSec, life: flightSec, facing: aim.x < 0 ? -1 : 1, aim,
        });
      },
      landed: (heart) => {
        audioManager.playMagic();
        base.fx.castVfx?.({ kind: 'zone', vfxId: 'archer_charm', x: heart.x, y: heart.y, radius: CHARM.radius, radiusZ: CHARM.radius / GROUND_DEPTH_RATIO, sec: CHARM.sec, decoy: () => heart });
      },
      struck: () => {},
      ended: () => {},
    };
  }

  /** Neither walks nor attacks. */
  get isBusy(): boolean {
    return this.rootSec > 0 || this.rt.isChanneling() || Boolean(this.knight?.isRooted || this.charm?.drawing) || this.isGliding;
  }

  /** A slide or a leap carries the fighter. */
  get isGliding(): boolean {
    return Boolean(this.knight?.isSliding || this.archer?.sliding || this.archer?.leaping);
  }

  /** How high the feet are. */
  get height(): number {
    return this.archer?.height ?? 0;
  }

  get canLeap(): boolean {
    return this.archer?.canLeap ?? false;
  }

  get dawn(): { value: number; stage: DawnStage } | null {
    return this.knight && { value: this.knight.gauge.value, stage: this.knight.gauge.stage };
  }

  get scale(): PriestScaleView | null {
    return this.classId === 'healer' ? (this.rt.priestScale?.view ?? null) : null;
  }

  /** Why a skill cannot start now; null when it can. */
  blockedBy(def: ClassSkillDef): 'busy' | 'gauge' | null {
    const blocked = this.knight?.blockedBy(def);
    if (blocked) return blocked;
    if (this.rootSec > 0) return 'busy';
    if ((this.rt.isChanneling() || this.charm?.drawing) && def.kind !== 'reposition') return 'busy';
    return def.fx?.rootSec && this.isGliding ? 'busy' : null;
  }

  /** AUTO waits for 여명 with 지평선 가르기, where it is strongest. */
  autoWants(def: ClassSkillDef): boolean {
    return this.blockedBy(def) === null && (def.id !== KNIGHT_HORIZON.id || this.knight?.gauge.stage === 2);
  }

  /** `way`: where a slide goes, on the floor. `fillGauge`: shown for someone whose gauge is not known here. */
  cast(def: ClassSkillDef, { way, fillGauge = false }: { way?: Point; fillGauge?: boolean } = {}) {
    if (def.fx?.rootSec) this.rootSec = def.fx.rootSec;
    const { facing } = this.host.player();
    const aim = way ?? { x: facing, y: 0 };
    if (this.knight) {
      if (fillGauge && def.id === KNIGHT_HORIZON.id) this.knight.gauge.fill();
      this.knight.cast(def, this.knightHost, aim);
      return;
    }
    if (this.archer && (def.id === ARCHER_SLIDE.id || def.id === ARCHER_LEAP.id)) return this.glide(this.archer, def, way);
    this.place = this.placeFor(def);
    try {
      if (this.charm && def.id === ARCHER_CHARM.id) this.drawCharm(this.charm, this.place!);
      else castSkill(def, this.host, this.rt);
    } finally {
      this.place = null;
    }
  }

  /** The next basic attack. Returns the seconds until another, and how long it is seen; null when something else goes on. */
  swing(): { waitSec: number; animSec: number } | null {
    if (this.isBusy) return null;
    if (this.knight) {
      const waitSec = this.knight.swing(this.knightHost);
      return waitSec === null ? null : { waitSec, animSec: Math.min(0.3, waitSec * 0.6) };
    }
    const last = this.combo?.next() ?? false;
    const beat = BASIC_COMBO_WAIT_SEC[this.classId];
    const waitSec = beat ? (last ? beat.last : beat.quick) : PRIEST_BASIC_WAIT_SEC;
    if (this.cross) return { waitSec, animSec: this.swingCross(this.cross) };
    const def = (last && this.finisher) || this.basic;
    castSkill(def, this.shotHost(def), this.rt, { keepPrimed: true });
    return { waitSec, animSec: 0.18 + (def.fx?.projectiles?.windupSec ?? 0) };
  }

  /** True when the blow was parried. */
  tryParry(attacker: SkillTarget | null): boolean {
    return this.knight?.tryParry(attacker, this.knightHost, this.rt) ?? false;
  }

  /** How far a slide or a leap carries in this step; null when walking. */
  glideStep(dt: number): Point | null {
    return this.knight?.slideStep(dt) ?? this.archer?.step(dt) ?? null;
  }

  tick(dt: number) {
    this.rootSec = Math.max(0, this.rootSec - dt);
    this.combo?.tick(dt);
    this.knight?.tick(dt, this.knightHost);
    this.charm?.step(dt, this.charmWorld);
    this.rt.tick(dt, this.host);
  }

  /** The road moved under everything that lies on it. */
  shiftX(dx: number) {
    this.rt.shiftX(dx);
    this.knight?.shiftX(dx);
    this.charm?.shiftX(dx);
  }

  clear() {
    this.rootSec = 0;
    this.rt.clear();
    this.knight?.clear();
    this.archer?.clear();
    this.charm?.clear();
    this.combo?.clear();
  }

  private glide(move: ArcherMove, def: ClassSkillDef, way?: Point) {
    const leap = def.id === ARCHER_LEAP.id;
    const { x, y, facing } = this.host.player();
    if (this.charm?.letGo()) this.hooks.hasten?.(ARCHER_CHARM.id, Infinity);
    if (leap) move.leap(way ?? move.way);
    else move.slide(way ?? { x: facing, y: 0 });
    const invuln = def.fx?.move?.invulnSec;
    if (invuln) this.host.addInvuln(invuln);
    audioManager.playSlash();
    this.host.fx.castVfx?.({
      kind: 'cast', vfxId: def.fx!.vfxId!, x, y, facing: move.way.x < 0 ? -1 : 1, ...(leap ? {} : { aim: move.way }),
      hitbox: { shape: 'box', rangeX: leap ? 0 : def.fx!.move!.dist, minX: 0, halfZ: leap ? 0 : 20 },
      hits: 1, intervalSec: 0, color: 0, stillHeld: () => !move.leaping,
    });
  }

  /** On the nearest enemy in reach, or else ahead. */
  private placeFor(def: ClassSkillDef): Point | null {
    if (def.aimMode !== 'place') return null;
    const me = this.host.player();
    const near = this.nearest(def.range);
    return near ? { x: near.x, y: near.y } : { x: me.x + me.facing * (def.fx?.zone?.frontOffset ?? 120), y: me.y };
  }

  private nearest(range: number): SkillTarget | null {
    const me = this.host.player();
    let best: SkillTarget | null = null;
    for (const t of this.host.targets()) if (apart(t, me) <= range + (t.bodyRadius ?? 16) && (!best || apart(t, me) < apart(best, me))) best = t;
    return best;
  }

  private drawCharm(charm: ArcherCharm, to: Point) {
    const { x, y } = this.host.player();
    const far = Math.max(1, apart({ x, y }, to));
    const aim = { x: (to.x - x) / far, y: ((to.y - y) * GROUND_DEPTH_RATIO) / far };
    charm.cast({ x, y }, to, this.host.maxHp);
    audioManager.playHeal();
    this.host.fx.castVfx?.({
      kind: 'cast', vfxId: 'archer_charm', x, y, facing: aim.x < 0 ? -1 : 1, aim,
      hitbox: { shape: 'box', rangeX: ARCHER_CHARM.range, minX: 0, halfZ: 20 }, hits: 1, intervalSec: 0, color: 0, stillHeld: () => charm.drawing || charm.flying,
    });
  }

  /** Charmed: drawn next to the heart, where it does nothing until the heart is gone. */
  private hold(id: string) {
    const heart = this.charm?.heart;
    const target = this.host.targets().find((t) => t.id === id);
    if (!heart || !target) return;
    const far = apart(target, heart);
    const gap = 34 + (target.bodyRadius ?? 16);
    if (far > gap) this.host.moveTarget(id, heart.x + ((target.x - heart.x) * gap) / far, heart.y + ((target.y - heart.y) * gap) / far);
    this.rt.applyCc(target, { type: 'stun', sec: heart.left }, this.host);
    this.host.fx.text(target.x, target.y - 92, '매혹 ♥', '#FF9DB2');
  }

  /** The thin basic shots touch what they reach, not everything near their line. */
  private shotHost(def: ClassSkillDef): SkillHost {
    const seeks = def.fx?.vfxId === 'mage_seeker_ball';
    const host = Object.create(this.host) as SkillHost;
    host.spawnProjectile = (x, y, vx, vy, dmg, color, opts) => this.host.spawnProjectile(x, y, vx, vy, dmg, color, seeks ? { ...opts, radius: BASIC_SHOT_RADIUS, seeks } : opts);
    return host;
  }

  /** 성직자: swung at whoever is right in front, else it falls on the nearest. Returns how long it is seen. */
  private swingCross(swung: ClassSkillDef): number {
    const me = this.host.player();
    const near = this.nearest(this.basic.range);
    const host = Object.create(this.host) as SkillHost;
    // the screen shakes when it lands, not when it starts
    host.fx = { ...this.host.fx, shake: () => {}, text: () => {} };
    if (near && apart(near, me) <= CROSS_SWING.near + (near.bodyRadius ?? 16)) {
      castSkill(swung, host, this.rt, { keepPrimed: true });
      return 0.3;
    }
    const at = near ?? { x: me.x + me.facing * (this.basic.fx?.targetNearest?.fallbackDist ?? 185), y: me.y };
    host.player = () => ({ x: at.x, y: at.y, facing: me.facing });
    castSkill(
      { ...this.basic, hitbox: { shape: 'ellipse', rangeX: CROSS_RADIUS, halfZ: CROSS_RADIUS / GROUND_DEPTH_RATIO, offsetX: 0 }, fx: { ...this.basic.fx, targetNearest: undefined } },
      host,
      this.rt,
      { keepPrimed: true },
    );
    return 0.3;
  }
}

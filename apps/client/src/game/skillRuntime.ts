import type * as PIXI from 'pixi.js';
import {
  CrowdControl,
  isTargetInHitbox25D,
  SkillMarkTracker,
  STAGGER_DMG_MULT,
  type ClassSkillDef,
  type SkillCrowdControl,
  type SkillHitbox25D,
  type SkillMarkApply,
  type SkillVfxId,
  type SkillZoneFx,
} from '@moratorium/shared';
import { audioManager } from './audioManager';

/**
 * Scene-independent skill execution (docs/13 §4, P2).
 *
 * DungeonScene and BossRaidScene each implement `SkillHost` (geometry, damage, VFX primitives) and own one
 * `SkillRuntime` (crowd control, ground zones, channel, counter stance, primed crit, marks, multi-hit pulses).
 * `castSkill` holds the per-kind behaviour once, so a skill behaves the same in both scenes apart from the host
 * `tuning` values that preserve each scene's legacy numbers.
 *
 * Overlay VFX (`fx.castVfx`) are optional and purely visual: without them every hit, mark and number is identical.
 */

export interface SkillTarget {
  id: string;
  x: number;
  y: number;
  /** bosses resist crowd control and are never pulled */
  isBoss: boolean;
  /** body radius used by 2.5D hitboxes (boss 36, raid seal 20, mob 16 when absent) */
  bodyRadius?: number;
  /** inert objects (raid seals): can be damaged and marked, never crowd-controlled */
  ccImmune?: boolean;
}

export interface SkillHostTuning {
  dashDist: number;
  dashMargin: number;
  dashCrescent: number;
  dashRangeMult: number;
  burstRingMult: number;
  meleeCrescent: number;
}

/** Overlay effect triggers (apps/client/src/game/vfx). All positions are world coordinates; `y` is ground Y. */
export type SkillVfxEvent =
  | {
      kind: 'cast';
      vfxId: SkillVfxId;
      x: number;
      y: number;
      facing: 1 | -1;
      hitbox: SkillHitbox25D;
      hits: number;
      intervalSec: number;
      color: number;
    }
  /** `y` here is the projectile's flight height (visual), `groundY` the lane it hits on */
  | { kind: 'projectile'; vfxId: SkillVfxId; x: number; y: number; groundY: number; vx: number; life: number; facing: 1 | -1 }
  | { kind: 'impact'; vfxId: SkillVfxId; x: number; y: number }
  | { kind: 'bloom'; x: number; y: number; stacks: number; resonance: boolean }
  | { kind: 'zone'; vfxId: SkillVfxId; x: number; y: number; radius: number; radiusZ: number; sec: number; tickSec?: number }
  | { kind: 'scatter'; vfxId: SkillVfxId; x: number; y: number; radius: number; toX: number };

export interface SkillProjectileOpts {
  /** ground-depth half width: hits only targets whose ground Y is within this of `groundY` */
  halfZ?: number;
  /** ground Y of the lane the shot travels on (defaults to the host's own legacy height check) */
  groundY?: number;
  /** flight time in seconds (defaults to the host's legacy life) */
  life?: number;
  vfxId?: SkillVfxId;
  /** called once per target the shot damages */
  onHit?: (target: SkillTarget) => void;
}

export interface SkillHost {
  readonly atk: number;
  readonly maxHp: number;
  readonly arenaW: number;
  readonly tuning: SkillHostTuning;
  player(): { x: number; y: number; facing: 1 | -1 };
  setPlayerX(x: number): void;
  addInvuln(sec: number): void;
  setShield(sec: number): void;
  healPlayer(amount: number): void;
  targets(): SkillTarget[];
  /** hit every living target near (cx, cy); returns the targets that were hit */
  hitInRadius(cx: number, cy: number, radius: number, dmg: number, heavy: boolean): SkillTarget[];
  /** hit every living target inside a 2.5D ground hitbox; hosts without it fall back to `hitInRadius` */
  hitInHitbox25D?(originX: number, originY: number, facing: 1 | -1, box: SkillHitbox25D, dmg: number, heavy: boolean): SkillTarget[];
  damageTarget(id: string, dmg: number, heavy: boolean): void;
  /** reposition a (non-boss) target, e.g. pull */
  moveTarget(id: string, x: number, y: number): void;
  spawnProjectile(x: number, y: number, vx: number, vy: number, dmg: number, color: number, opts?: SkillProjectileOpts): void;
  fx: {
    ring(x: number, y: number, r: number, color: number): void;
    spark(x: number, y: number, color: number, n: number): void;
    crescent(x: number, y: number, r: number, inner: number, outer: number): void;
    afterimage(): void;
    text(x: number, y: number, s: string, color: string): void;
    shake(sec: number): void;
    /** overlay effect; returns true when it was actually drawn (the caller then skips its Pixi fallback) */
    castVfx?(ev: SkillVfxEvent): boolean | void;
  };
}

/**
 * Vertical squash of ground zones. Both scenes test hits as hypot(dx, dy × 1.35) ≤ r, so drawing / buff checks
 * use ry = r / 1.35 and the zone you see is the zone that hits (for target centres; the raid adds the boss / seal
 * body radius, +36 / +20, exactly like every other AoE).
 */
export const ZONE_Y_RATIO = 1 / 1.35;
/** zone heals are paid out in chunks of this many seconds' worth (one readable popup instead of per-frame "+1") */
const ZONE_HEAL_FLUSH_SEC = 0.5;
/** 나비 흩어짐: radius of the fragrance mist left at the origin */
export const SCATTER_MIST_RADIUS = 90;
/** default body radius of a target without one */
const MOB_BODY_RADIUS = 16;
const BOSS_BODY_RADIUS = 36;
const MARK_TEXT_COLOR = '#D8B4FE';
const MARK_SPARK_COLOR = 0xc084fc;

/** Where crowd control takes effect: the raid's own state, or the dungeon world. */
export type CrowdControlSink = Pick<CrowdControl, 'apply' | 'isStaggered' | 'tick'>;

export interface ActiveZone {
  x: number;
  y: number;
  remaining: number;
  fx: SkillZoneFx;
  color: number;
  tickTimer: number;
  /** remaining damage ticks: exactly round(sec / tickSec), first tick on placement */
  ticksLeft: number;
  healAcc: number;
  /** an overlay effect draws this zone; the Pixi layer only keeps a faint outline */
  overlay?: boolean;
}

interface ChannelState {
  def: ClassSkillDef;
  left: number;
  interval: number;
  timer: number;
  dmgPerHit: number;
  forceCrit: boolean;
  color: number;
}

/** One hit of a multi-hit hitbox skill, fixed to the ground where it was cast. */
interface HitboxPulse {
  type: 'pulse';
  delay: number;
  def: ClassSkillDef;
  box: SkillHitbox25D;
  ox: number;
  oy: number;
  facing: 1 | -1;
  dmg: number;
  crit: boolean;
  /** targets already struck by this cast: first-hit effects (CC, mark, bloom) resolve once per target */
  struck: Set<string>;
}

/** A later shot of a volley; it leaves from where the caster is when it fires. */
interface DelayedShot {
  type: 'shot';
  delay: number;
  def: ClassSkillDef;
  dmg: number;
  color: number;
  index: number;
}

type PendingAction = HitboxPulse | DelayedShot;

const colorNum = (hex: string) => parseInt(hex.replace('#', ''), 16);
const bodyOf = (t: SkillTarget) => t.bodyRadius ?? (t.isBoss ? BOSS_BODY_RADIUS : MOB_BODY_RADIUS);

export class SkillRuntime {
  readonly zones: ActiveZone[] = [];
  /** per-target marks (마녀 [향기]); scenes read it to draw pips */
  readonly marks = new SkillMarkTracker();
  private readonly pending: PendingAction[] = [];
  private zonesDrawn = false;
  private channel: ChannelState | null = null;
  private counterDef: ClassSkillDef | null = null;
  private counterRemaining = 0;
  private critPrimedRemaining = 0;
  /** true only while a cast (or channel tick) whose hits must crit is resolving */
  forceCrit = false;
  /** bumped by `clear()`; callbacks captured before it (shots still in flight) check it and do nothing */
  private gen = 0;

  constructor(private readonly crowd: CrowdControlSink) {}

  // ---------- crowd control ----------
  applyCc(target: SkillTarget, cc: SkillCrowdControl, host: SkillHost) {
    if (target.ccImmune) return;
    this.crowd.apply(target.id, target.isBoss, cc);
    if (target.isBoss) {
      if (cc.type === 'launch') host.fx.text(target.x, target.y - 150, '흐트러짐!', '#FDE68A');
      return;
    }
    const label = cc.type === 'stun' ? '기절' : cc.type === 'freeze' ? '빙결' : cc.type === 'launch' ? '띄움' : null;
    if (label) host.fx.text(target.x, target.y - 96, label, '#BAE6FD');
  }

  /** extra damage taken while staggered */
  damageTakenMultOf(id: string): number {
    return this.crowd.isStaggered(id) ? STAGGER_DMG_MULT : 1;
  }

  // ---------- marks ----------
  /** Applies a mark; a popup only when the stacks actually rose (capped pool ticks stay quiet). */
  applyMark(target: SkillTarget, spec: SkillMarkApply, host: SkillHost): number {
    const before = this.marks.get(target.id, spec.id);
    const stacks = this.marks.add(target.id, spec);
    if (stacks > before) {
      host.fx.text(target.x, target.y - (target.isBoss ? 150 : 92), `향기 ${stacks}`, MARK_TEXT_COLOR);
      host.fx.spark(target.x, target.y - (target.isBoss ? 80 : 40), MARK_SPARK_COLOR, 4);
    }
    return stacks;
  }

  // ---------- zones ----------
  addZone(x: number, y: number, fx: SkillZoneFx, color: number, overlay = false) {
    const ticksLeft = fx.tickSec && fx.tickMult ? Math.round(fx.sec / fx.tickSec) : 0;
    this.zones.push({ x, y, remaining: fx.sec, fx, color, tickTimer: 0, ticksLeft, healAcc: 0, overlay });
  }

  /** dungeon world conveyor: keep ground zones and pending ground hits glued to the road */
  shiftX(dx: number) {
    for (const z of this.zones) z.x += dx;
    for (const p of this.pending) if (p.type === 'pulse') p.ox += dx;
  }

  private static inZone(z: ActiveZone, x: number, y: number): boolean {
    return Math.hypot((x - z.x) / z.fx.radius, (y - z.y) / (z.fx.radius * ZONE_Y_RATIO)) <= 1;
  }

  /** player damage-taken multiplier from zones the player stands in */
  playerDamageTakenMult(px: number, py: number): number {
    let m = 1;
    for (const z of this.zones) if (z.fx.dmgTakenMult != null && SkillRuntime.inZone(z, px, py)) m = Math.min(m, z.fx.dmgTakenMult);
    return m;
  }

  /** player damage multiplier from zones the player stands in (non-stacking: strongest wins) */
  playerAtkMult(px: number, py: number): number {
    let m = 1;
    for (const z of this.zones) if (z.fx.atkMult != null && SkillRuntime.inZone(z, px, py)) m = Math.max(m, z.fx.atkMult);
    return m;
  }

  drawZones(g: PIXI.Graphics) {
    if (this.zones.length === 0) {
      if (this.zonesDrawn) g.clear();
      this.zonesDrawn = false;
      return;
    }
    this.zonesDrawn = true;
    g.clear();
    for (const z of this.zones) {
      const fade = Math.min(1, z.remaining / 0.4);
      const ell = g.ellipse(z.x, z.y, z.fx.radius, z.fx.radius * ZONE_Y_RATIO);
      if (z.overlay) ell.stroke({ color: z.color, width: 1.5, alpha: 0.28 * fade });
      else ell.fill({ color: z.color, alpha: 0.16 * fade }).stroke({ color: z.color, width: 2, alpha: 0.7 * fade });
    }
  }

  // ---------- counter stance ----------
  startCounter(def: ClassSkillDef, sec: number) {
    this.counterDef = def;
    this.counterRemaining = sec;
  }

  isCounterActive(): boolean {
    return this.counterRemaining > 0 && this.counterDef !== null;
  }

  /** Call where the player would take a hit. Returns the counter skill if the hit is negated. */
  tryConsumeCounter(): ClassSkillDef | null {
    if (!this.isCounterActive()) return null;
    const def = this.counterDef;
    this.counterRemaining = 0;
    this.counterDef = null;
    return def;
  }

  // ---------- channel ----------
  startChannel(def: ClassSkillDef, atk: number, forceCrit: boolean) {
    const ch = def.fx?.channel;
    if (!ch || ch.hits <= 0) return;
    this.channel = {
      def,
      left: ch.hits,
      interval: ch.sec / ch.hits,
      // hits land at interval, 2×interval … sec, so the root lasts the full channel time
      timer: ch.sec / ch.hits,
      dmgPerHit: Math.round((atk * def.powerMultiplier) / ch.hits),
      forceCrit,
      color: colorNum(def.color),
    };
  }

  isChanneling(): boolean {
    return this.channel !== null;
  }

  cancelChannel() {
    this.channel = null;
  }

  // ---------- primed crit ----------
  primeCrit(sec: number) {
    this.critPrimedRemaining = Math.max(this.critPrimedRemaining, sec);
  }

  /** consumes the primed crit (if any) for the cast that is starting */
  takePrimedCrit(): boolean {
    if (this.critPrimedRemaining <= 0) return false;
    this.critPrimedRemaining = 0;
    return true;
  }

  // ---------- multi-hit pulses & delayed shots ----------
  queue(action: PendingAction) {
    this.pending.push(action);
  }

  /** pending pulses / shots (tests, HUD) */
  get pendingCount(): number {
    return this.pending.length;
  }

  /** One hit of a hitbox skill; first-hit effects (CC, mark, bloom) resolve once per target per cast. */
  resolvePulse(p: HitboxPulse, host: SkillHost) {
    const prevCrit = this.forceCrit;
    this.forceCrit = p.crit;
    try {
      const fx = p.def.fx ?? {};
      const hits = hitHitbox(host, p.ox, p.oy, p.facing, p.box, p.dmg, true);
      for (const tg of hits) {
        if (p.struck.has(tg.id)) continue;
        p.struck.add(tg.id);
        if (fx.cc) this.applyCc(tg, fx.cc, host);
        if (fx.markApply) this.applyMark(tg, fx.markApply, host);
        if (fx.markBloom) this.resolveBloom(tg, fx.markBloom, host);
      }
    } finally {
      this.forceCrit = prevCrit;
    }
  }

  private resolveBloom(tg: SkillTarget, bloom: NonNullable<NonNullable<ClassSkillDef['fx']>['markBloom']>, host: SkillHost) {
    const stacks = this.marks.get(tg.id, bloom.id);
    if (stacks <= 0) return;
    if (bloom.consume) this.marks.consume(tg.id, bloom.id);
    const bonus = Math.round(host.atk * bloom.bonusMultPerStack * stacks);
    if (bonus > 0) host.damageTarget(tg.id, bonus, true);
    host.fx.text(tg.x, tg.y - (tg.isBoss ? 172 : 112), bloom.consume ? `개화! ×${stacks}` : `공명 개화! ×${stacks}`, bloom.consume ? '#E9D5FF' : '#FDE68A');
    const shown = host.fx.castVfx?.({ kind: 'bloom', x: tg.x, y: tg.y, stacks, resonance: !bloom.consume }) === true;
    if (!shown) host.fx.ring(tg.x, tg.y - 40, 40 + stacks * 14, bloom.consume ? 0xa855f7 : 0xf4d35e);
  }

  /** The player fell: everything of theirs that is still going on ends. */
  clear() {
    this.gen += 1;
    this.zones.length = 0;
    this.pending.length = 0;
    this.marks.clear();
    this.channel = null;
    this.counterDef = null;
    this.counterRemaining = 0;
    this.critPrimedRemaining = 0;
  }

  /** current `clear()` generation (see `gen`) */
  get generation(): number {
    return this.gen;
  }

  // ---------- frame ----------
  tick(dt: number, host: SkillHost) {
    this.crowd.tick(dt);
    this.marks.tick(dt);
    this.counterRemaining = Math.max(0, this.counterRemaining - dt);
    if (this.counterRemaining <= 0) this.counterDef = null;
    this.critPrimedRemaining = Math.max(0, this.critPrimedRemaining - dt);

    if (this.pending.length > 0) {
      const due: PendingAction[] = [];
      for (let i = this.pending.length - 1; i >= 0; i--) {
        const a = this.pending[i];
        a.delay -= dt;
        if (a.delay <= 0) {
          due.push(a);
          this.pending.splice(i, 1);
        }
      }
      due.sort((a, b) => a.delay - b.delay);
      for (const a of due) {
        if (a.type === 'pulse') this.resolvePulse(a, host);
        else fireShot(a.def, host, this, a.dmg, a.color, a.index);
      }
    }

    const p = host.player();
    for (let i = this.zones.length - 1; i >= 0; i--) {
      const z = this.zones[i];
      const step = Math.min(dt, z.remaining);
      z.remaining -= dt;
      if (z.fx.tickSec && z.fx.tickMult) {
        z.tickTimer -= dt;
        while (z.tickTimer <= 0 && z.ticksLeft > 0) {
          z.tickTimer += z.fx.tickSec;
          z.ticksLeft -= 1;
          const tickDmg = Math.round(host.atk * z.fx.tickMult);
          if (z.fx.markApply) {
            // 2.5D zones (마녀 향기 웅덩이): the same ellipse in both scenes, body radius included
            const box: SkillHitbox25D = { shape: 'ellipse', rangeX: z.fx.radius, halfZ: z.fx.radius * ZONE_Y_RATIO, offsetX: 0 };
            for (const tg of hitHitbox(host, z.x, z.y, 1, box, tickDmg, false)) this.applyMark(tg, z.fx.markApply, host);
          } else host.hitInRadius(z.x, z.y, z.fx.radius, tickDmg, false);
          host.fx.spark(z.x + (Math.random() - 0.5) * z.fx.radius, z.y - 20, z.color, 5);
        }
      }
      if (z.fx.healPctPerSec && SkillRuntime.inZone(z, p.x, p.y)) {
        z.healAcc += host.maxHp * z.fx.healPctPerSec * step;
        // Flush in ~0.5s chunks (one readable "+N" popup) and whatever is left when the zone expires.
        const chunk = Math.max(1, host.maxHp * z.fx.healPctPerSec * ZONE_HEAL_FLUSH_SEC);
        if (z.healAcc >= chunk || (z.remaining <= 0 && z.healAcc >= 1)) {
          const amt = Math.floor(z.healAcc);
          z.healAcc -= amt;
          host.healPlayer(amt);
        }
      }
      if (z.remaining <= 0) this.zones.splice(i, 1);
    }

    if (this.channel) {
      const ch = this.channel;
      ch.timer -= dt;
      while (ch.timer <= 0 && ch.left > 0) {
        ch.timer += ch.interval;
        ch.left -= 1;
        const pl = host.player();
        const cx = pl.x + pl.facing * 62;
        this.forceCrit = ch.forceCrit;
        host.fx.crescent(cx, pl.y - 46, 96, 0xffffff, ch.color);
        host.hitInRadius(cx, pl.y, ch.def.range, ch.dmgPerHit, ch.left === 0);
        this.forceCrit = false;
        audioManager.playSlash();
      }
      if (ch.left <= 0) this.channel = null;
    }
  }
}

/**
 * 2.5D hitbox hit through the host, or the closest radius check for hosts that don't implement it
 * (replay hosts, older mocks): a circle over the box's X span / the ellipse's X radius.
 */
function hitHitbox(host: SkillHost, ox: number, oy: number, f: 1 | -1, box: SkillHitbox25D, dmg: number, heavy: boolean): SkillTarget[] {
  if (host.hitInHitbox25D) return host.hitInHitbox25D(ox, oy, f, box, dmg, heavy);
  if (box.shape === 'ellipse') return host.hitInRadius(ox + f * (box.offsetX ?? 0), oy, box.rangeX, dmg, heavy);
  const minX = box.minX ?? -24;
  return host.hitInRadius(ox + (f * (minX + box.rangeX)) / 2, oy, (box.rangeX - minX) / 2, dmg, heavy);
}

/** Overlay effect for `def` (if it has one); true when it was drawn. */
function showVfx(host: SkillHost, ev: SkillVfxEvent): boolean {
  return host.fx.castVfx?.(ev) === true;
}

/** Hit `i` of `hits` when `total` damage is split evenly: the remainder goes to the first hits, so the sum is exact. */
export function splitDamage(total: number, hits: number, i: number): number {
  const base = Math.floor(total / hits);
  return base + (i < total - base * hits ? 1 : 0);
}

/** Projectile flight height above the caster's feet (legacy first shot). */
const SHOT_HEIGHT = 54;
/** Shots spawn this far ahead of the caster. */
const SHOT_SPAWN_OFFSET = 30;

/** One shot of a `fx.projectiles` volley, from where the caster stands now. */
function fireShot(def: ClassSkillDef, host: SkillHost, rt: SkillRuntime, dmg: number, color: number, index: number) {
  const pr = def.fx?.projectiles;
  const speed = pr?.speed ?? 680;
  const reach = def.hitbox?.rangeX ?? def.range;
  const { x: px, y: py, facing: f } = host.player();
  const x = px + f * SHOT_SPAWN_OFFSET;
  // the shot starts SHOT_SPAWN_OFFSET ahead, so it flies the rest and expires at px ± reach
  const life = Math.max(0.1, (reach - SHOT_SPAWN_OFFSET) / speed);
  // alternate shots sit a little apart in height so a volley reads as two shots
  const y = py - SHOT_HEIGHT + (index % 2 === 1 ? 10 : 0);
  const vfxId = def.fx?.vfxId;
  const markApply = def.fx?.markApply;
  const gen = rt.generation;
  // the Pixi orb is hidden only when the overlay really drew this shot
  const drawn = !!vfxId && showVfx(host, { kind: 'projectile', vfxId, x, y, groundY: py, vx: f * speed, life, facing: f });
  host.spawnProjectile(x, y, f * speed, 0, dmg, color, {
    halfZ: pr?.halfZ ?? (def.hitbox && def.hitbox.halfZ !== 'ignore' ? def.hitbox.halfZ : undefined),
    groundY: py,
    life,
    ...(drawn ? { vfxId } : {}),
    onHit: (tg) => {
      // fired before the caster fell (rt.clear()): the shot may still deal damage, but marks / effects are gone
      if (rt.generation !== gen) return;
      if (markApply) rt.applyMark(tg, markApply, host);
      if (vfxId) showVfx(host, { kind: 'impact', vfxId, x: tg.x, y: tg.y });
    },
  });
  if (index > 0) audioManager.playMagic();
}

/** Hitbox kinds (burst_aoe / nova with `def.hitbox`): first pulse now, the rest queued on the cast ground. */
function castHitboxSkill(def: ClassSkillDef, host: SkillHost, rt: SkillRuntime, color: number, crit: boolean) {
  const box = def.hitbox!;
  const fx = def.fx ?? {};
  const { x: px, y: py, facing: f } = host.player();
  const hits = Math.max(1, Math.floor(fx.multiHit?.hits ?? 1));
  const interval = Math.max(0, fx.multiHit?.intervalSec ?? 0.1);
  const total = Math.round(host.atk * def.powerMultiplier);
  audioManager.playMagic();
  host.fx.shake(def.kind === 'nova' ? 0.18 : 0.28);
  const shown = !!fx.vfxId && showVfx(host, { kind: 'cast', vfxId: fx.vfxId, x: px, y: py, facing: f, hitbox: box, hits, intervalSec: interval, color });
  if (!shown) {
    const minX = box.shape === 'ellipse' ? -box.rangeX : (box.minX ?? -24);
    const cx = px + f * (box.shape === 'ellipse' ? (box.offsetX ?? 0) : (minX + box.rangeX) / 2);
    host.fx.ring(cx, py - 20, ((box.rangeX - minX) / 2) * host.tuning.burstRingMult, color);
    host.fx.spark(cx, py - 35, color, 16);
  }
  const base: HitboxPulse = { type: 'pulse', delay: 0, def, box, ox: px, oy: py, facing: f, dmg: splitDamage(total, hits, 0), crit, struck: new Set() };
  rt.resolvePulse(base, host);
  for (let i = 1; i < hits; i++) rt.queue({ ...base, delay: i * interval, dmg: splitDamage(total, hits, i) });
}

/**
 * Executes `def` for the player through `host`. Cooldown / MP / cut-in stay in the scene.
 * Damage = host ATK × powerMultiplier (multi-hit kinds split the total).
 */
export function castSkill(def: ClassSkillDef, host: SkillHost, rt: SkillRuntime) {
  const color = colorNum(def.color);
  const { x: px, y: py, facing: f } = host.player();
  const dmg = Math.round(host.atk * def.powerMultiplier);
  const t = host.tuning;
  const fx = def.fx ?? {};
  const clampX = (x: number) => Math.max(t.dashMargin, Math.min(host.arenaW - t.dashMargin, x));

  // A primed crit (검사 그림자 회피) applies to the next skill that is not itself a reposition.
  const crit = def.kind !== 'reposition' && rt.takePrimedCrit();
  rt.forceCrit = crit;
  try {
    switch (def.kind) {
      case 'heal':
      case 'shield': {
        audioManager.playHeal();
        const healAmt = Math.round(host.maxHp * def.powerMultiplier);
        if (healAmt > 0) host.healPlayer(healAmt);
        if (def.kind === 'shield') host.setShield(4.5);
        host.fx.ring(px, py - 30, 92, color);
        break;
      }
      case 'projectile': {
        audioManager.playMagic();
        const pr = fx.projectiles;
        if (pr) {
          const count = Math.max(1, Math.floor(pr.count));
          const stagger = Math.max(0, pr.staggerSec ?? 0);
          for (let i = 0; i < count; i++) {
            const per = pr.splitTotal ? splitDamage(dmg, count, i) : dmg;
            if (i === 0 || stagger === 0) fireShot(def, host, rt, per, color, i);
            else rt.queue({ type: 'shot', delay: i * stagger, def, dmg: per, color, index: i });
          }
          break;
        }
        host.spawnProjectile(px + f * 30, py - 54, f * 680, 0, dmg, color);
        host.spawnProjectile(px + f * 30, py - 34, f * 620, 0, Math.round(host.atk * def.powerMultiplier * 0.65), color);
        break;
      }
      case 'dash_slash':
      case 'dash_stun': {
        audioManager.playSlash();
        host.fx.afterimage();
        const dist = fx.move?.dist ?? t.dashDist;
        const targetX = clampX(px + f * dist);
        host.fx.crescent((px + targetX) / 2, py - 46, t.dashCrescent, 0xffffff, color);
        host.setPlayerX(targetX);
        host.addInvuln(fx.move?.invulnSec ?? 0.38);
        const hits = host.hitInRadius(targetX, py, def.range * t.dashRangeMult, dmg, true);
        if (fx.cc) for (const h of hits) rt.applyCc(h, fx.cc, host);
        break;
      }
      case 'burst_aoe': {
        if (def.hitbox) {
          castHitboxSkill(def, host, rt, color, crit);
          break;
        }
        audioManager.playMagic();
        host.fx.shake(0.28);
        const cx = px + f * 115;
        host.fx.ring(cx, py - 20, def.range * t.burstRingMult, color);
        host.fx.spark(cx, py - 35, color, 16);
        host.hitInRadius(cx, py, def.range, dmg, true);
        break;
      }
      case 'pull': {
        audioManager.playMagic();
        host.fx.ring(px, py - 30, 70, color);
        for (const tg of host.targets()) {
          const dx = tg.x - px;
          if (dx * f < -20 || Math.abs(dx) > def.range || Math.abs(tg.y - py) > 95) continue;
          host.fx.spark(tg.x, tg.y - 40, color, 6);
          host.damageTarget(tg.id, dmg, false);
          if (!tg.isBoss) host.moveTarget(tg.id, clampX(px + f * 70), tg.y + (py - tg.y) * 0.5);
          if (fx.cc) rt.applyCc(tg, fx.cc, host);
        }
        break;
      }
      case 'counter': {
        audioManager.playHeal();
        rt.startCounter(def, fx.counterWindowSec ?? 0.6);
        host.fx.ring(px, py - 40, 80, color);
        host.fx.text(px, py - 120, '반격 자세', '#FDE68A');
        break;
      }
      case 'reposition': {
        audioManager.playMagic();
        const move = fx.move;
        if (move) {
          let dir: 1 | -1 = move.dir === 'forward' ? f : (-f as 1 | -1);
          if (move.dir === 'awayFromNearest') {
            let nearest: SkillTarget | null = null;
            // 2.5D ground distance (depth weighted × 1.35 like every zone), not X alone
            const dist = (tg: SkillTarget) => Math.hypot(tg.x - px, (tg.y - py) / ZONE_Y_RATIO);
            for (const tg of host.targets()) {
              if (!nearest || dist(tg) < dist(nearest)) nearest = tg;
            }
            if (nearest) dir = nearest.x >= px ? -1 : 1;
          }
          host.fx.afterimage();
          host.setPlayerX(clampX(px + dir * move.dist));
          if (move.invulnSec) host.addInvuln(move.invulnSec);
        }
        if (fx.zone) placeZone(fx.zone, px, py, host, rt, color);
        if (fx.nextSkillCritSec) {
          rt.primeCrit(fx.nextSkillCritSec);
          const p = host.player();
          host.fx.text(p.x, p.y - 120, '다음 스킬 치명타', '#E2E8F0');
        }
        let shown = false;
        if (fx.markApply) {
          // 나비 흩어짐: fragrance mist at the origin marks (and slows) whoever stands in it
          const mist: SkillHitbox25D = { shape: 'ellipse', rangeX: SCATTER_MIST_RADIUS, halfZ: SCATTER_MIST_RADIUS * ZONE_Y_RATIO };
          for (const tg of host.targets()) {
            if (!isTargetInHitbox25D({ x: px, y: py }, f, mist, tg, bodyOf(tg))) continue;
            rt.applyMark(tg, fx.markApply, host);
            if (fx.cc) rt.applyCc(tg, fx.cc, host);
          }
          if (fx.vfxId) {
            shown = showVfx(host, { kind: 'scatter', vfxId: fx.vfxId, x: px, y: py, radius: SCATTER_MIST_RADIUS, toX: host.player().x });
          }
        }
        if (!shown) host.fx.ring(px, py - 30, 60, color);
        break;
      }
      case 'nova': {
        if (def.hitbox) {
          castHitboxSkill(def, host, rt, color, crit);
          break;
        }
        audioManager.playMagic();
        host.fx.shake(0.18);
        host.fx.ring(px, py - 20, def.range * 0.85, color);
        host.fx.spark(px, py - 40, color, 18);
        const hits = host.hitInRadius(px, py, def.range, dmg, true);
        if (fx.cc) for (const h of hits) rt.applyCc(h, fx.cc, host);
        break;
      }
      case 'zone': {
        audioManager.playMagic();
        if (fx.zone) placeZone(fx.zone, px, py, host, rt, color, fx.vfxId);
        break;
      }
      case 'launch': {
        audioManager.playSlash();
        host.fx.shake(0.16);
        const cx = px + f * 60;
        host.fx.crescent(cx, py - 60, 110, 0xffffff, color);
        const hits = host.hitInRadius(cx, py, def.range, dmg, true);
        if (fx.cc) for (const h of hits) rt.applyCc(h, fx.cc, host);
        break;
      }
      case 'channel': {
        rt.startChannel(def, host.atk, crit);
        host.fx.text(px, py - 120, def.name, '#FBCFE8');
        break;
      }
      default: {
        // melee_aoe
        audioManager.playSlash();
        host.fx.shake(0.2);
        const cx = px + f * 76;
        host.fx.crescent(cx, py - 48, t.meleeCrescent, 0xffffff, color);
        host.hitInRadius(cx, py, def.range, dmg, true);
      }
    }
  } finally {
    rt.forceCrit = false;
  }
}

/**
 * Counter-stance riposte after `SkillRuntime.tryConsumeCounter` negated a hit.
 * `attackerX` turns the riposte toward whoever struck (a hit from behind is answered behind).
 */
export function castCounterStrike(def: ClassSkillDef, host: SkillHost, rt: SkillRuntime, attackerX?: number) {
  const p = host.player();
  const px = p.x;
  const py = p.y;
  const f: 1 | -1 = attackerX == null || attackerX === px ? p.facing : attackerX > px ? 1 : -1;
  const color = colorNum(def.color);
  audioManager.playSlash();
  host.addInvuln(0.35);
  host.fx.shake(0.3);
  host.fx.text(px, py - 125, '반격!', '#FDE047');
  host.fx.crescent(px + f * 50, py - 50, 140, 0xffffff, color);
  host.fx.spark(px, py - 50, color, 20);
  rt.forceCrit = false;
  host.hitInRadius(px + f * 40, py, def.range, Math.round(host.atk * def.powerMultiplier), true);
}

function placeZone(zone: SkillZoneFx, px: number, py: number, host: SkillHost, rt: SkillRuntime, color: number, vfxId?: SkillVfxId) {
  const p = host.player();
  let x = p.x;
  let y = p.y;
  if (zone.at === 'origin') {
    x = px;
    y = py;
  } else if (zone.at === 'front') {
    x = p.x + p.facing * (zone.frontOffset ?? 120);
  }
  x = Math.max(zone.radius * 0.5, Math.min(host.arenaW - zone.radius * 0.5, x));
  const shown =
    !!vfxId &&
    showVfx(host, { kind: 'zone', vfxId, x, y, radius: zone.radius, radiusZ: zone.radius * ZONE_Y_RATIO, sec: zone.sec, tickSec: zone.tickSec });
  rt.addZone(x, y, zone, color, shown);
  if (!shown) host.fx.ring(x, y - 10, zone.radius * 0.9, color);
}

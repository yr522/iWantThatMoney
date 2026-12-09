import type * as PIXI from 'pixi.js';
import type { ClassSkillDef, SkillCrowdControl, SkillZoneFx } from '@moratorium/shared';
import { audioManager } from './audioManager';

/**
 * Scene-independent skill execution (docs/13 §4, P2).
 *
 * DungeonScene and BossRaidScene each implement `SkillHost` (geometry, damage, VFX primitives) and own one
 * `SkillRuntime` (crowd control, ground zones, channel, counter stance, primed crit). `castSkill` holds the
 * per-kind behaviour once, so a skill behaves the same in both scenes apart from the host `tuning` values
 * that preserve each scene's legacy numbers.
 */

export interface SkillTarget {
  id: string;
  x: number;
  y: number;
  /** bosses resist crowd control and are never pulled */
  isBoss: boolean;
}

export interface SkillHostTuning {
  dashDist: number;
  dashMargin: number;
  dashCrescent: number;
  dashRangeMult: number;
  burstRingMult: number;
  meleeCrescent: number;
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
  damageTarget(id: string, dmg: number, heavy: boolean): void;
  /** reposition a (non-boss) target, e.g. pull */
  moveTarget(id: string, x: number, y: number): void;
  spawnProjectile(x: number, y: number, vx: number, vy: number, dmg: number, color: number): void;
  fx: {
    ring(x: number, y: number, r: number, color: number): void;
    spark(x: number, y: number, color: number, n: number): void;
    crescent(x: number, y: number, r: number, inner: number, outer: number): void;
    afterimage(): void;
    text(x: number, y: number, s: string, color: string): void;
    shake(sec: number): void;
  };
}

/** Boss crowd-control resistance (docs/13 §3-2). */
export const BOSS_CC_DURATION_MULT = 0.3;
/**
 * Vertical squash of ground zones. Both scenes test hits as hypot(dx, dy × 1.35) ≤ r, so drawing / buff checks
 * use ry = r / 1.35 and the zone you see is the zone that hits (for target centres; the raid adds the boss / seal
 * body radius, +36 / +20, exactly like every other AoE).
 */
const ZONE_Y_RATIO = 1 / 1.35;
/** zone heals are paid out in chunks of this many seconds' worth (one readable popup instead of per-frame "+1") */
const ZONE_HEAL_FLUSH_SEC = 0.5;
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

const colorNum = (hex: string) => parseInt(hex.replace('#', ''), 16);

export class SkillRuntime {
  private cc = new Map<string, CcState>();
  readonly zones: ActiveZone[] = [];
  private zonesDrawn = false;
  private channel: ChannelState | null = null;
  private counterDef: ClassSkillDef | null = null;
  private counterRemaining = 0;
  private critPrimedRemaining = 0;
  /** true only while a cast (or channel tick) whose hits must crit is resolving */
  forceCrit = false;

  // ---------- crowd control ----------
  applyCc(target: SkillTarget, cc: SkillCrowdControl, host: SkillHost) {
    const s = this.ccOf(target.id);
    if (target.isBoss) {
      if (cc.type === 'launch') {
        s.stagger = Math.max(s.stagger, BOSS_STAGGER_SEC);
        host.fx.text(target.x, target.y - 150, '흐트러짐!', '#FDE68A');
        return;
      }
      if (cc.type === 'slow') {
        // Bosses get a weaker slow (never below 60% speed).
        s.slow = Math.max(s.slow, cc.sec);
        s.slowMult = Math.max(0.6, cc.slowMult ?? 0.5);
        return;
      }
      const sec = cc.sec * BOSS_CC_DURATION_MULT;
      if (cc.type === 'stun') s.stun = Math.max(s.stun, sec);
      else s.freeze = Math.max(s.freeze, sec);
      return;
    }
    if (cc.type === 'stun') s.stun = Math.max(s.stun, cc.sec);
    else if (cc.type === 'freeze') s.freeze = Math.max(s.freeze, cc.sec);
    else if (cc.type === 'launch') {
      s.launch = Math.max(s.launch, cc.sec);
      s.launchMax = Math.max(s.launchMax, cc.sec);
    } else {
      s.slow = Math.max(s.slow, cc.sec);
      s.slowMult = cc.slowMult ?? 0.5;
    }
    const label = cc.type === 'stun' ? '기절' : cc.type === 'freeze' ? '빙결' : cc.type === 'launch' ? '띄움' : null;
    if (label) host.fx.text(target.x, target.y - 96, label, '#BAE6FD');
  }

  /** false while stunned / frozen / airborne: the target neither moves nor starts attacks */
  canAct(id: string): boolean {
    const s = this.cc.get(id);
    return !s || (s.stun <= 0 && s.freeze <= 0 && s.launch <= 0);
  }

  /** movement speed multiplier (0 when unable to act) */
  moveMult(id: string): number {
    const s = this.cc.get(id);
    if (!s) return 1;
    if (!this.canAct(id)) return 0;
    return s.slow > 0 ? s.slowMult : 1;
  }

  isFrozen(id: string): boolean {
    return (this.cc.get(id)?.freeze ?? 0) > 0;
  }

  /** visual lift while airborne */
  liftOf(id: string): number {
    const s = this.cc.get(id);
    if (!s || s.launch <= 0 || s.launchMax <= 0) return 0;
    const t = 1 - s.launch / s.launchMax;
    return Math.sin(Math.PI * t) * LAUNCH_HEIGHT;
  }

  /** extra damage taken while staggered */
  damageTakenMultOf(id: string): number {
    return (this.cc.get(id)?.stagger ?? 0) > 0 ? STAGGER_DMG_MULT : 1;
  }

  private ccOf(id: string): CcState {
    let s = this.cc.get(id);
    if (!s) {
      s = { stun: 0, freeze: 0, launch: 0, launchMax: 0, slow: 0, slowMult: 1, stagger: 0 };
      this.cc.set(id, s);
    }
    return s;
  }

  // ---------- zones ----------
  addZone(x: number, y: number, fx: SkillZoneFx, color: number) {
    const ticksLeft = fx.tickSec && fx.tickMult ? Math.round(fx.sec / fx.tickSec) : 0;
    this.zones.push({ x, y, remaining: fx.sec, fx, color, tickTimer: 0, ticksLeft, healAcc: 0 });
  }

  /** dungeon world conveyor: keep ground zones glued to the road */
  shiftX(dx: number) {
    for (const z of this.zones) z.x += dx;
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
      g.ellipse(z.x, z.y, z.fx.radius, z.fx.radius * ZONE_Y_RATIO)
        .fill({ color: z.color, alpha: 0.16 * fade })
        .stroke({ color: z.color, width: 2, alpha: 0.7 * fade });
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

  // ---------- frame ----------
  tick(dt: number, host: SkillHost) {
    for (const [id, s] of this.cc) {
      s.stun = Math.max(0, s.stun - dt);
      s.freeze = Math.max(0, s.freeze - dt);
      s.launch = Math.max(0, s.launch - dt);
      if (s.launch <= 0) s.launchMax = 0;
      s.slow = Math.max(0, s.slow - dt);
      if (s.slow <= 0) s.slowMult = 1;
      s.stagger = Math.max(0, s.stagger - dt);
      if (s.stun + s.freeze + s.launch + s.slow + s.stagger <= 0) this.cc.delete(id);
    }
    this.counterRemaining = Math.max(0, this.counterRemaining - dt);
    if (this.counterRemaining <= 0) this.counterDef = null;
    this.critPrimedRemaining = Math.max(0, this.critPrimedRemaining - dt);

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
          host.hitInRadius(z.x, z.y, z.fx.radius, Math.round(host.atk * z.fx.tickMult), false);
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
            for (const tg of host.targets()) {
              if (!nearest || Math.abs(tg.x - px) < Math.abs(nearest.x - px)) nearest = tg;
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
        host.fx.ring(px, py - 30, 60, color);
        break;
      }
      case 'nova': {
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
        if (fx.zone) placeZone(fx.zone, px, py, host, rt, color);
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

function placeZone(zone: SkillZoneFx, px: number, py: number, host: SkillHost, rt: SkillRuntime, color: number) {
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
  rt.addZone(x, y, zone, color);
  host.fx.ring(x, y - 10, zone.radius * 0.9, color);
}

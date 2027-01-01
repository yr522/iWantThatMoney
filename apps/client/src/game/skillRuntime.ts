import { CROSS_IMPACT_SEC, isPriestBasic } from './basicAttack';
import { weakestMember, type PartyMember } from './priest/party';
import { PRIEST_SCALE_RULES, type PriestScale } from './priest/priestScale';
import type * as PIXI from 'pixi.js';
import {
  CrowdControl,
  aimedGroundPoint,
  aimedOffset,
  groundCircle,
  isTargetInAimedHitbox25D,
  isTargetInHitbox25D,
  GROUND_DEPTH_RATIO,
  type GroundAim,
  SkillMarkTracker,
  STAGGER_DMG_MULT,
  type ClassSkillDef,
  type SkillCrowdControl,
  type SkillHitbox25D,
  type SkillMarkApply,
  type SkillMarkId,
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
      /** Visual height in combat units for effects that descend onto a target. */
      targetHeight?: number;
      vfxId: SkillVfxId;
      x: number;
      y: number;
      facing: 1 | -1;
      aim?: GroundAim;
      hitbox: SkillHitbox25D;
      hits: number;
      intervalSec: number;
      color: number;
      /** which form of the effect (기사: combo hit, gauge stage) */
      variant?: number;
      /** how far the caster has gone since (depth stretched as on the 3D floor), for effects that go along */
      follow?: () => { x: number; y: number };
      /** cast with the key held down: true as long as it still is */
      stillHeld?: () => boolean;
    }
  /** `y` here is the projectile's flight height (visual), `groundY` the lane it hits on; with `aim` the shot flies that way at |vx| */
  | { kind: 'projectile'; vfxId: SkillVfxId; vfxTag?: string; x: number; y: number; groundY: number; vx: number; life: number; facing: 1 | -1; aim?: GroundAim }
  | { kind: 'lob'; vfxId: SkillVfxId; x: number; y: number; toX: number; toY: number; flightSec: number; arcHeight: number; radius: number; variant?: number }
  | { kind: 'impact'; vfxId: SkillVfxId; x: number; y: number; radius?: number; variant?: number;
      /** the way the shot was going */
      aim?: GroundAim }
  | { kind: 'expire'; vfxId: SkillVfxId; x: number; y: number; groundY?: number }
  | { kind: 'bloom'; markId?: SkillMarkId; x: number; y: number; stacks: number; resonance: boolean }
  | { kind: 'zone'; vfxId: SkillVfxId; x: number; y: number; radius: number; radiusZ: number; sec: number; tickSec?: number; variant?: number;
      /** where the player stands in the zone, from its centre (depth stretched as on the 3D floor); null = outside */
      standing?: () => { x: number; y: number } | null;
      /** what stands in the zone and takes blows (궁수's heart): how many it took, and how it ended, if it has */
      decoy?: () => { blows: number; end: 'broken' | 'over' | null } }
  | { kind: 'scatter'; vfxId: SkillVfxId; x: number; y: number; radius: number; toX: number };

export interface SkillProjectileOpts {
  /** ground-depth half width: hits only targets whose ground Y is within this of `groundY` */
  halfZ?: number;
  /** ground Y of the lane the shot travels on (defaults to the host's own legacy height check) */
  groundY?: number;
  /** flight time in seconds (defaults to the host's legacy life) */
  life?: number;
  /** true when the shot pierces through every target along its path (붉은 매듭 화살) */
  pierce?: boolean;
  vfxId?: SkillVfxId;
  /** unique handle linking a projectile to its active 3D/overlay VFX so hit/tracking can sync or cancel it */
  vfxTag?: string;
  /** ground-depth speed of an aimed shot; hosts that give no aim never see it */
  groundVy?: number;
  /** bends after an enemy it comes close to (seekerShot.ts) */
  seeks?: boolean;
  /** called once per target the shot damages */
  onHit?: (target: SkillTarget) => void;
  /** size on the floor, where the host's own is not meant */
  radius?: number;
  /** a wide shot: how far to either side of its line it strikes, on the floor */
  halfWidth?: number;
  /** hits do not end it, nor do walls: it strikes whoever it touches again this often */
  rehitSec?: number;
  /** called when its time is up, whether it hit or not */
  onEnd?: (x: number, y: number, groundY: number) => void;
  /** called when the shot reaches max range without hitting any target */
  onExpire?: (x: number, y: number, groundY: number) => void;
}

export interface SkillHost {
  readonly atk: number;
  readonly maxHp: number;
  readonly arenaW: number;
  readonly tuning: SkillHostTuning;
  /**
   * `aim`: hosts with free aiming; forward skills then point there instead of straight left or right.
   * `place`: the picked centre of the `aimMode: 'place'` skill being cast.
   */
  player(): { x: number; y: number; facing: 1 | -1; aim?: GroundAim; place?: { x: number; y: number } };
  setPlayerX(x: number): void;
  addInvuln(sec: number): void;
  setShield(sec: number): void;
  healPlayer(amount: number): void;
  /** everyone a heal can reach, the player first; hosts without it heal the player alone */
  party?(): readonly PartyMember[];
  targets(): SkillTarget[];
  /** hit every living target near (cx, cy); returns the targets that were hit */
  hitInRadius(cx: number, cy: number, radius: number, dmg: number, heavy: boolean): SkillTarget[];
  /** hit every living target inside a 2.5D ground hitbox; hosts without it fall back to `hitInRadius` */
  hitInHitbox25D?(originX: number, originY: number, facing: 1 | -1, box: SkillHitbox25D, dmg: number, heavy: boolean, aim?: GroundAim): SkillTarget[];
  damageTarget(id: string, dmg: number, heavy: boolean): void;
  /** reposition a (non-boss) target, e.g. pull */
  moveTarget(id: string, x: number, y: number): void;
  spawnProjectile(x: number, y: number, vx: number, vy: number, dmg: number, color: number, opts?: SkillProjectileOpts): void;
  /**
   * What the cast under way is, as the host marks it (an ultimate, a combo's last swing). Hits that land later
   * (queued pulses, shots, lobs, zones, delayed strikes) take it along and are dealt inside `withHitTag`, so they
   * feel like the cast they came from. Hosts without them treat every hit alike.
   */
  hitTag?(): unknown;
  withHitTag?(tag: unknown, run: () => void): void;
  fx: {
    ring(x: number, y: number, r: number, color: number): void;
    spark(x: number, y: number, color: number, n: number): void;
    crescent(x: number, y: number, r: number, inner: number, outer: number): void;
    afterimage(): void;
    text(x: number, y: number, s: string, color: string): void;
    shake(sec: number): void;
    /** overlay effect; returns true when it was actually drawn (the caller then skips its Pixi fallback) */
    castVfx?(ev: SkillVfxEvent): boolean | void;
    /** cancels a tagged in-flight VFX (e.g. a non-piercing projectile that hit a target early) */
    cancelVfx?(tag: string): void;
  };
}

/**
 * Vertical squash of ground zones. Both scenes test hits as hypot(dx, dy × 1.35) ≤ r, so drawing / buff checks
 * use ry = r / 1.35 and the zone you see is the zone that hits (for target centres; the raid adds the boss / seal
 * body radius, +36 / +20, exactly like every other AoE).
 */
export const ZONE_Y_RATIO = 1 / 1.35;

/** Deals a hit that lands later as part of the cast `tag` was taken from (see `SkillHost.hitTag`). */
export function inHitTag(host: SkillHost, tag: unknown, run: () => void) {
  if (tag === undefined || !host.withHitTag) run();
  else host.withHitTag(tag, run);
}
/** zone heals are paid out in chunks of this many seconds' worth (one readable popup instead of per-frame "+1") */
const ZONE_HEAL_FLUSH_SEC = 0.5;
/** 나비 흩어짐: radius of the fragrance mist left at the origin */
export const SCATTER_MIST_RADIUS = 90;
/** default body radius of a target without one */
const MOB_BODY_RADIUS = 16;
const BOSS_BODY_RADIUS = 36;
const MARK_TEXT_COLOR = '#D8B4FE';
const MARK_SPARK_COLOR = 0xc084fc;
const KNOT_TEXT_COLOR = '#FDA4AF';
const KNOT_SPARK_COLOR = 0xf43f5e;
const SPIRIT_TEXT_COLOR = '#4ADE80';
const SPIRIT_SPARK_COLOR = 0x22c55e;
const SCRIPTURE_TEXT_COLOR = '#E6D5A8';

const SPIRIT_OPEN_SEC = 6;
const PENANCE_SEC = 6;
const SPIRIT_BRAND_MULT = 0.45;
const SPIRIT_BRAND_SPEC: SkillMarkApply = { id: 'spirit_brand', delta: 1, max: 1, durationSec: 8 };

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
  /** how many of `fx.strikes` have landed */
  struck: number;
  /** how many times `fx.healTick` has come */
  healed: number;
  /** an overlay effect draws this zone; the Pixi layer only keeps a faint outline */
  overlay?: boolean;
  /** purification burst multiplier fired when the zone expires (침묵의 성역) */
  expireMult?: number;
  vfxId?: SkillVfxId;
  /** the cast that placed it (`SkillHost.hitTag`) */
  hitTag?: unknown;
}

interface ChannelState {
  aim?: GroundAim;
  def: ClassSkillDef;
  left: number;
  interval: number;
  timer: number;
  dmgPerHit: number;
  forceCrit: boolean;
  color: number;
  extraMark?: SkillMarkApply;
  extraMarkStruck: Set<string>;
  hitTag?: unknown;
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
  aim?: GroundAim;
  dmg: number;
  crit: boolean;
  extraMark?: SkillMarkApply;
  /** priest [악령 개방] active on this cast (healer_w grants 1-shot spirit_brand instead of detonating) */
  grantSpiritBrand?: boolean;
  /** a later hit that only comes while the key is held */
  hold?: boolean;
  /** targets already struck by this cast: first-hit effects (CC, mark, bloom, pull) resolve once per target */
  struck: Set<string>;
  /** the cast it belongs to (`SkillHost.hitTag`) */
  hitTag?: unknown;
}

/** Shared state across every shot of a single volley cast (하트 연사 multi-hit tracking). */
interface VolleyState {
  aim?: GroundAim;
  hitCounts: Map<string, number>;
  extraMark?: SkillMarkApply;
  extraMarkStruck: Set<string>;
}

/** A later shot of a volley; it leaves from where the caster is when it fires. */
interface DelayedShot {
  type: 'shot';
  delay: number;
  def: ClassSkillDef;
  dmg: number;
  color: number;
  index: number;
  volley: VolleyState;
  hitTag?: unknown;
}

interface NextSkillBoostState {
  remaining: number;
  dmgMult: number;
  extraMark?: SkillMarkApply;
}

/** A lobbed ground-targeted throw (e.g. potion flask) that impacts after its parabolic flight. */
interface PendingLob {
  type: 'lob';
  delay: number;
  def: ClassSkillDef;
  toX: number;
  toY: number;
  radius: number;
  dmg: number;
  color: number;
  crit: boolean;
  extraMark?: SkillMarkApply;
  variant: number;
  hitTag?: unknown;
}

type PendingAction = HitboxPulse | DelayedShot | PendingLob;

const colorNum = (hex: string) => parseInt(hex.replace('#', ''), 16);
const bodyOf = (t: SkillTarget) => t.bodyRadius ?? (t.isBoss ? BOSS_BODY_RADIUS : MOB_BODY_RADIUS);

export class SkillRuntime {
  readonly zones: ActiveZone[] = [];
  /** per-target marks (마녀 [향기]); scenes read it to draw pips */
  readonly marks = new SkillMarkTracker();
  /** True while a ground zone's damage tick is being dealt: hosts may show it as damage over time. */
  dotTick = false;
  private readonly pending: PendingAction[] = [];
  private zonesDrawn = false;
  private channel: ChannelState | null = null;
  private counterDef: ClassSkillDef | null = null;
  private counterRemaining = 0;
  private critPrimedRemaining = 0;
  private boostState: NextSkillBoostState | null = null;
  private rhythmRemaining = 0;
  private rhythmCdHastePct = 0;
  private rhythmMoveSpeedPct = 0;
  private spiritOpenRemaining = 0;
  private penanceRemaining = 0;
  /** the remade 성직자's scale; where there is one, it takes the place of 악령 개방 and 참회 */
  priestScale: PriestScale | null = null;
  /** true only while a cast (or channel tick) whose hits must crit is resolving */
  forceCrit = false;
  /** extra crit chance (percentage points) while a bloom at max stacks is resolving (심장 관통 3단계 치확 +30%) */
  bonusCritPct = 0;
  /** bumped by `clear()`; callbacks captured before it (shots still in flight) check it and do nothing */
  private gen = 0;
  /** last chosen color variant per skill id so consecutive throws feel varied */
  private readonly lastColorVariant = new Map<string, number>();

  constructor(private readonly crowd: CrowdControlSink) {}

  /** Picks a random color variant in [0, count), avoiding an immediate repeat when count >= 2. */
  pickColorVariant(skillId: string, count: number): number {
    const n = Math.max(1, Math.floor(count));
    if (n <= 1) return 0;
    const prev = this.lastColorVariant.get(skillId);
    let next = Math.floor(Math.random() * n);
    if (prev !== undefined && next === prev) {
      next = (prev + 1 + Math.floor(Math.random() * (n - 1))) % n;
    }
    this.lastColorVariant.set(skillId, next);
    return next;
  }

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
      const isKnot = spec.id === 'red_knot';
      const isSpirit = spec.id === 'spirit_brand';
      const label = isKnot ? `매듭 ${stacks}` : isSpirit ? '악령 낙인' : `향기 ${stacks}`;
      const textCol = isKnot ? KNOT_TEXT_COLOR : isSpirit ? SPIRIT_TEXT_COLOR : MARK_TEXT_COLOR;
      const sparkCol = isKnot ? KNOT_SPARK_COLOR : isSpirit ? SPIRIT_SPARK_COLOR : MARK_SPARK_COLOR;
      host.fx.text(target.x, target.y - (target.isBoss ? 150 : 92), label, textCol);
      host.fx.spark(target.x, target.y - (target.isBoss ? 80 : 40), sparkCol, 4);
    }
    return stacks;
  }

  /** Detonates a pre-existing 1-shot [악령 낙인] on `tg` (self-only bonus ×0.45). */
  detonateSpiritBrand(tg: SkillTarget, host: SkillHost): boolean {
    if (this.marks.get(tg.id, 'spirit_brand') <= 0) return false;
    this.marks.consume(tg.id, 'spirit_brand');
    const bonus = Math.round(host.atk * SPIRIT_BRAND_MULT);
    if (bonus > 0) host.damageTarget(tg.id, bonus, true);
    host.fx.text(tg.x, tg.y - (tg.isBoss ? 172 : 112), '낙인 폭발!', SPIRIT_TEXT_COLOR);
    const shown = host.fx.castVfx?.({ kind: 'bloom', markId: 'spirit_brand', x: tg.x, y: tg.y, stacks: 1, resonance: false }) === true;
    if (!shown) host.fx.ring(tg.x, tg.y - 40, 48, SPIRIT_SPARK_COLOR);
    return true;
  }

  /** Returns the primary mark active on a target (used by scenes for pips). */
  primaryMarkOf(targetId: string): { id: SkillMarkId; stacks: number } | null {
    const knot = this.marks.get(targetId, 'red_knot');
    if (knot > 0) return { id: 'red_knot', stacks: knot };
    const brand = this.marks.get(targetId, 'spirit_brand');
    if (brand > 0) return { id: 'spirit_brand', stacks: brand };
    const frag = this.marks.get(targetId, 'fragrance');
    if (frag > 0) return { id: 'fragrance', stacks: frag };
    return null;
  }

  // ---------- priest 1:1 alternation (성서 ↔ 악령) ----------
  get isSpiritOpen(): boolean {
    return this.spiritOpenRemaining > 0;
  }

  get isPenance(): boolean {
    return this.penanceRemaining > 0;
  }

  consumeSpiritOpen(): boolean {
    if (this.spiritOpenRemaining <= 0) return false;
    this.spiritOpenRemaining = 0;
    return true;
  }

  consumePenance(): boolean {
    if (this.penanceRemaining <= 0) return false;
    this.penanceRemaining = 0;
    return true;
  }

  grantSpiritOpen() {
    this.spiritOpenRemaining = SPIRIT_OPEN_SEC;
  }

  grantPenance() {
    this.penanceRemaining = PENANCE_SEC;
  }

  // ---------- self rhythm buff (발레 리듬) ----------
  activateSelfBuff(buff: { sec: number; cdHastePct: number; moveSpeedPct: number }) {
    this.rhythmRemaining = Math.max(this.rhythmRemaining, buff.sec);
    this.rhythmCdHastePct = Math.max(this.rhythmCdHastePct, buff.cdHastePct);
    this.rhythmMoveSpeedPct = Math.max(this.rhythmMoveSpeedPct, buff.moveSpeedPct);
  }

  cdHasteMult(): number {
    return this.rhythmRemaining > 0 ? 1 + this.rhythmCdHastePct / 100 : 1;
  }

  moveSpeedMult(): number {
    return this.rhythmRemaining > 0 ? 1 + this.rhythmMoveSpeedPct / 100 : 1;
  }

  get rhythmBuffActive(): boolean {
    return this.rhythmRemaining > 0;
  }

  // ---------- next-skill boost (발레 스텝) ----------
  primeBoost(spec: { sec: number; dmgMult: number; extraMark?: SkillMarkApply }) {
    this.boostState = { remaining: spec.sec, dmgMult: spec.dmgMult, extraMark: spec.extraMark };
  }

  takePrimedBoost(): { dmgMult: number; extraMark?: SkillMarkApply } | null {
    if (!this.boostState || this.boostState.remaining <= 0) return null;
    const { dmgMult, extraMark } = this.boostState;
    this.boostState = null;
    return { dmgMult, extraMark };
  }

  // ---------- zones ----------
  addZone(x: number, y: number, fx: SkillZoneFx, color: number, overlay = false, expireMult?: number, vfxId?: SkillVfxId, hitTag?: unknown) {
    const ticksLeft = fx.tickSec && fx.tickMult ? Math.round(fx.sec / fx.tickSec) : 0;
    this.zones.push({ x, y, remaining: fx.sec, fx, color, tickTimer: 0, ticksLeft, healAcc: 0, struck: 0, healed: 0, overlay, expireMult, vfxId, hitTag });
  }

  /** dungeon world conveyor: keep ground zones and pending ground hits glued to the road */
  shiftX(dx: number) {
    for (const z of this.zones) z.x += dx;
    for (const p of this.pending) {
      if (p.type === 'pulse') p.ox += dx;
      else if (p.type === 'lob') p.toX += dx;
    }
  }

  static inZone(z: Pick<ActiveZone, 'x' | 'y' | 'fx'>, x: number, y: number): boolean {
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
  startChannel(def: ClassSkillDef, atk: number, forceCrit: boolean, boost?: { dmgMult: number; extraMark?: SkillMarkApply } | null, aim?: GroundAim, hitTag?: unknown) {
    const ch = def.fx?.channel;
    if (!ch || ch.hits <= 0) return;
    const mult = boost?.dmgMult ?? 1;
    this.channel = {
      def,
      aim,
      left: ch.hits,
      interval: ch.sec / ch.hits,
      // hits land at interval, 2×interval … sec, so the root lasts the full channel time
      timer: ch.sec / ch.hits,
      dmgPerHit: Math.round((atk * def.powerMultiplier * mult) / ch.hits),
      forceCrit,
      color: colorNum(def.color),
      extraMark: boost?.extraMark,
      extraMarkStruck: new Set(),
      hitTag,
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

  // ---------- skills held down ----------
  private held: { active: boolean } | null = null;

  /** Starts a held cast; the returned state turns inactive when the key is let go. */
  startHold(): { readonly active: boolean } {
    this.releaseHold();
    this.held = { active: true };
    return this.held;
  }

  /** The key was let go: the hits that needed it do not come any more. */
  releaseHold() {
    if (!this.held) return;
    this.held.active = false;
    this.held = null;
    for (let i = this.pending.length - 1; i >= 0; i--) {
      const a = this.pending[i];
      if (a.type === 'pulse' && a.hold) this.pending.splice(i, 1);
    }
  }

  // ---------- multi-hit pulses & delayed shots ----------
  queue(action: PendingAction) {
    this.pending.push(action);
  }

  /** pending pulses / shots (tests, HUD) */
  get pendingCount(): number {
    return this.pending.length;
  }

  /** One hit of a hitbox skill; first-hit effects (CC, mark, bloom, pull) resolve once per target per cast. */
  resolvePulse(p: HitboxPulse, host: SkillHost) {
    const prevCrit = this.forceCrit;
    const prevBonusCrit = this.bonusCritPct;
    this.forceCrit = p.crit;
    const bloom = p.def.fx?.markBloom;
    try {
      const fx = p.def.fx ?? {};
      // For skills like 심장 관통 that grant +30% crit at max knot stacks, inspect surviving targets before the hit.
      if (bloom?.critBonusAtMax) {
        const hasMax = host
          .targets()
          .some((t) => inHitbox({ x: p.ox, y: p.oy }, p.facing, p.box, t, p.aim) && this.marks.get(t.id, bloom.id) >= 3);
        if (hasMax) this.bonusCritPct = bloom.critBonusAtMax;
      }
      const hits = hitHitbox(host, p.ox, p.oy, p.facing, p.box, p.dmg, true, p.aim);
      const clampX = (x: number) => Math.max(host.tuning.dashMargin, Math.min(host.arenaW - host.tuning.dashMargin, x));
      for (const tg of hits) {
        if (p.struck.has(tg.id)) continue;
        p.struck.add(tg.id);
        if (fx.pull && !tg.isBoss) {
          if (p.aim) {
            const from = { x: p.ox, y: p.oy };
            const to = aimedGroundPoint(from, p.aim, 75, aimedOffset(from, p.aim, tg).side * 0.5);
            host.moveTarget(tg.id, clampX(to.x), to.y);
          } else {
            host.moveTarget(tg.id, clampX(p.ox + p.facing * 75), tg.y + (p.oy - tg.y) * 0.5);
          }
        }
        if (fx.cc) this.applyCc(tg, fx.cc, host);
        if (fx.markApply) this.applyMark(tg, fx.markApply, host);
        if (p.extraMark) this.applyMark(tg, p.extraMark, host);
        if (p.grantSpiritBrand) {
          this.applyMark(tg, SPIRIT_BRAND_SPEC, host);
        } else if (fx.priestSchool === 'scripture' || fx.priestSchool === 'spirit') {
          this.detonateSpiritBrand(tg, host);
        }
        if (fx.markBloom) this.resolveBloom(tg, fx.markBloom, host);
      }
    } finally {
      this.forceCrit = prevCrit;
      this.bonusCritPct = prevBonusCrit;
    }
  }

  private resolveBloom(tg: SkillTarget, bloom: NonNullable<NonNullable<ClassSkillDef['fx']>['markBloom']>, host: SkillHost) {
    const stacks = this.marks.get(tg.id, bloom.id);
    if (stacks <= 0) return;
    const isKnot = bloom.id === 'red_knot';
    if (bloom.consume) this.marks.consume(tg.id, bloom.id);
    const bonus = Math.round(host.atk * bloom.bonusMultPerStack * stacks);
    const prevBonusCrit = this.bonusCritPct;
    if (stacks >= 3 && bloom.critBonusAtMax) this.bonusCritPct = bloom.critBonusAtMax;
    try {
      if (bonus > 0) host.damageTarget(tg.id, bonus, true);
    } finally {
      this.bonusCritPct = prevBonusCrit;
    }
    if (bloom.selfBuff) this.activateSelfBuff(bloom.selfBuff);
    const text = isKnot ? `매듭 절단! ×${stacks}` : bloom.consume ? `개화! ×${stacks}` : `공명 개화! ×${stacks}`;
    const textCol = isKnot ? KNOT_TEXT_COLOR : bloom.consume ? '#E9D5FF' : '#FDE68A';
    host.fx.text(tg.x, tg.y - (tg.isBoss ? 172 : 112), text, textCol);
    const shown = host.fx.castVfx?.({ kind: 'bloom', markId: bloom.id, x: tg.x, y: tg.y, stacks, resonance: !bloom.consume }) === true;
    if (!shown) host.fx.ring(tg.x, tg.y - 40, 40 + stacks * 14, isKnot ? 0xf43f5e : bloom.consume ? 0xa855f7 : 0xf4d35e);
  }

  /** Resolves a lobbed potion/projectile impact at the exact moment it hits the floor. */
  resolveLob(lob: PendingLob, host: SkillHost) {
    const prevCrit = this.forceCrit;
    this.forceCrit = lob.crit;
    try {
      const fx = lob.def.fx ?? {};
      const box = groundCircle(lob.radius);
      audioManager.playMagic();
      host.fx.shake(0.14);
      const shown =
        !!fx.vfxId &&
        showVfx(host, { kind: 'impact', vfxId: fx.vfxId, x: lob.toX, y: lob.toY, radius: lob.radius, variant: lob.variant });
      if (!shown) {
        host.fx.ring(lob.toX, lob.toY - 16, lob.radius * host.tuning.burstRingMult, lob.color);
        host.fx.spark(lob.toX, lob.toY - 30, lob.color, 16);
      }
      if (lob.dmg > 0) {
        const hits = hitHitbox(host, lob.toX, lob.toY, 1, box, lob.dmg, true);
        for (const tg of hits) {
          if (fx.cc) this.applyCc(tg, fx.cc, host);
          if (fx.markApply) this.applyMark(tg, fx.markApply, host);
          if (lob.extraMark) this.applyMark(tg, lob.extraMark, host);
        }
      }
      if (fx.zone) {
        placeZoneAt(fx.zone, lob.toX, lob.toY, host, this, lob.color, fx.vfxId, undefined, lob.variant);
      }
    } finally {
      this.forceCrit = prevCrit;
    }
  }

  /** The player fell: everything of theirs that is still going on ends. */
  clear() {
    this.gen += 1;
    this.releaseHold();
    this.zones.length = 0;
    this.pending.length = 0;
    this.marks.clear();
    this.channel = null;
    this.counterDef = null;
    this.counterRemaining = 0;
    this.critPrimedRemaining = 0;
    this.boostState = null;
    this.rhythmRemaining = 0;
    this.rhythmCdHastePct = 0;
    this.rhythmMoveSpeedPct = 0;
    this.spiritOpenRemaining = 0;
    this.penanceRemaining = 0;
    this.priestScale?.clear();
    this.bonusCritPct = 0;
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
    this.spiritOpenRemaining = Math.max(0, this.spiritOpenRemaining - dt);
    this.penanceRemaining = Math.max(0, this.penanceRemaining - dt);
    if (this.boostState) {
      this.boostState.remaining -= dt;
      if (this.boostState.remaining <= 0) this.boostState = null;
    }
    if (this.rhythmRemaining > 0) {
      this.rhythmRemaining = Math.max(0, this.rhythmRemaining - dt);
      if (this.rhythmRemaining <= 0) {
        this.rhythmCdHastePct = 0;
        this.rhythmMoveSpeedPct = 0;
      }
    }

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
        inHitTag(host, a.hitTag, () => {
          if (a.type === 'pulse') this.resolvePulse(a, host);
          else if (a.type === 'lob') this.resolveLob(a, host);
          else fireShot(a.def, host, this, a.dmg, a.color, a.index, a.volley);
        });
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
          this.dotTick = true;
          try {
            inHitTag(host, z.hitTag, () => {
              if (z.fx.markApply) {
                // 2.5D zones (마녀 향기 웅덩이): the same ellipse in both scenes, body radius included
                const box: SkillHitbox25D = { shape: 'ellipse', rangeX: z.fx.radius, halfZ: z.fx.radius * ZONE_Y_RATIO, offsetX: 0 };
                for (const tg of hitHitbox(host, z.x, z.y, 1, box, tickDmg, false)) this.applyMark(tg, z.fx.markApply!, host);
              } else host.hitInRadius(z.x, z.y, z.fx.radius, tickDmg, false);
            });
          } finally {
            this.dotTick = false;
          }
          host.fx.spark(z.x + (Math.random() - 0.5) * z.fx.radius, z.y - 20, z.color, 5);
        }
      }
      for (let s = z.fx.strikes?.[z.struck]; s && z.fx.sec - z.remaining >= s.at; s = z.fx.strikes?.[z.struck]) {
        z.struck += 1;
        const box: SkillHitbox25D = { shape: 'ellipse', rangeX: z.fx.radius, halfZ: z.fx.radius * ZONE_Y_RATIO, offsetX: 0 };
        const strikeDmg = Math.round(host.atk * s.mult);
        const heavy = !!s.shake;
        inHitTag(host, z.hitTag, () => hitHitbox(host, z.x, z.y, 1, box, strikeDmg, heavy));
        if (s.shake) {
          host.fx.shake(s.shake);
          audioManager.playMagic();
        }
      }
      const heal = z.fx.healTick;
      while (heal && z.fx.sec - z.remaining >= (z.healed + 1) * heal.everySec - 1e-6 && (z.healed + 1) * heal.everySec <= z.fx.sec + 1e-6) {
        z.healed += 1;
        const amount = healFromAtk(host.atk, heal.mult);
        const party = host.party?.() ?? [];
        for (const m of party) {
          const at = m.at();
          if (m.hp > 0 && m.hp < m.maxHp && SkillRuntime.inZone(z, at.x, at.y)) m.heal(amount);
        }
        if (party.length === 0 && SkillRuntime.inZone(z, p.x, p.y)) host.healPlayer(amount);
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
      if (z.remaining <= 0) {
        if (z.expireMult && z.expireMult > 0) {
          const box: SkillHitbox25D = { shape: 'ellipse', rangeX: z.fx.radius, halfZ: z.fx.radius * ZONE_Y_RATIO, offsetX: 0 };
          const burstDmg = Math.round(host.atk * z.expireMult);
          inHitTag(host, z.hitTag, () => {
            for (const tg of hitHitbox(host, z.x, z.y, 1, box, burstDmg, true)) this.detonateSpiritBrand(tg, host);
          });
          if (z.vfxId) host.fx.castVfx?.({ kind: 'impact', vfxId: z.vfxId, x: z.x, y: z.y });
          host.fx.ring(z.x, z.y - 20, z.fx.radius * 0.9, z.color);
          host.fx.text(z.x, z.y - 110, '정화 폭발!', SCRIPTURE_TEXT_COLOR);
        }
        this.zones.splice(i, 1);
      }
    }

    if (this.channel) {
      const ch = this.channel;
      ch.timer -= dt;
      while (ch.timer <= 0 && ch.left > 0) {
        ch.timer += ch.interval;
        ch.left -= 1;
        const isFinal = ch.left === 0;
        const pl = host.player();
        this.forceCrit = ch.forceCrit;
        try {
          inHitTag(host, ch.hitTag, () => {
            if (ch.def.hitbox) {
              const hits = hitHitbox(host, pl.x, pl.y, pl.facing, ch.def.hitbox, ch.dmgPerHit, isFinal, ch.aim);
              for (const tg of hits) {
                if (ch.extraMark && !ch.extraMarkStruck.has(tg.id)) {
                  ch.extraMarkStruck.add(tg.id);
                  this.applyMark(tg, ch.extraMark, host);
                }
                if (isFinal && ch.def.fx?.markBloom) {
                  this.resolveBloom(tg, ch.def.fx.markBloom, host);
                }
              }
              audioManager.playMagic();
            } else {
              const cx = pl.x + pl.facing * 62;
              host.fx.crescent(cx, pl.y - 46, 96, 0xffffff, ch.color);
              host.hitInRadius(cx, pl.y, ch.def.range, ch.dmgPerHit, isFinal);
              audioManager.playSlash();
            }
          });
        } finally {
          this.forceCrit = false;
        }
      }
      if (ch.left <= 0) this.channel = null;
    }
  }
}

/**
 * 2.5D hitbox hit through the host, or the closest radius check for hosts that don't implement it
 * (replay hosts, older mocks): a circle over the box's X span / the ellipse's X radius.
 */
function hitHitbox(host: SkillHost, ox: number, oy: number, f: 1 | -1, box: SkillHitbox25D, dmg: number, heavy: boolean, aim?: GroundAim): SkillTarget[] {
  if (host.hitInHitbox25D) return host.hitInHitbox25D(ox, oy, f, box, dmg, heavy, aim);
  if (box.shape === 'ellipse') return host.hitInRadius(ox + f * (box.offsetX ?? 0), oy, box.rangeX, dmg, heavy);
  const minX = box.minX ?? -24;
  return host.hitInRadius(ox + (f * (minX + box.rangeX)) / 2, oy, (box.rangeX - minX) / 2, dmg, heavy);
}

function inHitbox(origin: { x: number; y: number }, f: 1 | -1, box: SkillHitbox25D, t: SkillTarget, aim?: GroundAim): boolean {
  return aim ? isTargetInAimedHitbox25D(origin, aim, box, t, bodyOf(t)) : isTargetInHitbox25D(origin, f, box, t, bodyOf(t));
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
let shotVfxSeq = 0;

/** One shot of a `fx.projectiles` volley, from where the caster stands now. */
function fireShot(def: ClassSkillDef, host: SkillHost, rt: SkillRuntime, dmg: number, color: number, index: number, volley: VolleyState) {
  const pr = def.fx?.projectiles;
  const speed = pr?.speed ?? 680;
  const reach = def.hitbox?.rangeX ?? def.range;
  const { x: px, y: py, facing: f } = host.player();
  const { aim } = volley;
  const start = aim ? aimedGroundPoint({ x: px, y: py }, aim, SHOT_SPAWN_OFFSET) : { x: px + f * SHOT_SPAWN_OFFSET, y: py };
  const { x } = start;
  const vx = (aim ? aim.x : f) * speed;
  // the shot starts SHOT_SPAWN_OFFSET ahead, so it flies the rest and expires at px ± reach
  const life = Math.max(0.1, (reach - SHOT_SPAWN_OFFSET) / speed);
  // alternate shots sit a little apart in height so a volley reads as distinct shots
  // a large one floats higher, clear of the floor with its glow
  const y = start.y - Math.max(SHOT_HEIGHT, (pr?.radius ?? 0) * 1.7) + (index % 2 === 1 ? 10 : 0);
  const vfxId = def.fx?.vfxId;
  // the first shot was drawn on the bow when the skill began; each later one leaves it on its own
  if (pr?.windupSec && vfxId && def.hitbox && index > 0) {
    showVfx(host, { kind: 'cast', vfxId, x: px, y: py, facing: f, aim, hitbox: def.hitbox, hits: 1, intervalSec: 0, color, variant: index });
  }
  const vfxTag = vfxId ? `proj_${++shotVfxSeq}` : undefined;
  const markApply = def.fx?.markApply;
  const multiHitMark = pr?.markOnMultiHit;
  const gen = rt.generation;
  // the Pixi orb is hidden only when the overlay really drew this shot
  const drawn = !!vfxId && showVfx(host, { kind: 'projectile', vfxId, vfxTag, x, y, groundY: start.y, vx: f * speed, life, facing: f, aim });
  host.spawnProjectile(x, y, vx, 0, dmg, color, {
    halfZ: pr?.halfZ ?? (def.hitbox && def.hitbox.halfZ !== 'ignore' ? def.hitbox.halfZ : undefined),
    groundY: start.y,
    ...(aim ? { groundVy: (aim.y * speed) / GROUND_DEPTH_RATIO } : {}),
    life,
    ...(pr?.pierce ? { pierce: true } : {}),
    ...(pr?.radius ? { radius: pr.radius } : {}),
    ...(pr?.halfWidth ? { halfWidth: pr.halfWidth } : {}),
    ...(pr?.rehitSec ? { rehitSec: pr.rehitSec } : {}),
    ...(drawn ? { vfxId, vfxTag } : {}),
    onHit: (tg) => {
      // fired before the caster fell (rt.clear()): the shot may still deal damage, but marks / effects are gone
      if (rt.generation !== gen) return;
      const count = (volley.hitCounts.get(tg.id) ?? 0) + 1;
      volley.hitCounts.set(tg.id, count);
      if (markApply) rt.applyMark(tg, markApply, host);
      if (def.fx?.priestSchool === 'scripture') rt.detonateSpiritBrand(tg, host);
      if (volley.extraMark && !volley.extraMarkStruck.has(tg.id)) {
        volley.extraMarkStruck.add(tg.id);
        rt.applyMark(tg, volley.extraMark, host);
      }
      if (multiHitMark && multiHitMark.atHits.includes(count)) rt.applyMark(tg, multiHitMark.apply, host);
      if (vfxTag && !pr?.pierce) host.fx.cancelVfx?.(vfxTag);
      if (vfxId) showVfx(host, { kind: 'impact', vfxId, x: tg.x, y: tg.y, aim: aim ?? { x: f, y: 0 } });
    },
    onEnd: (ex, ey, eg) => {
      const burst = pr?.burst;
      if (!burst || rt.generation !== gen) return;
      if (vfxTag) host.fx.cancelVfx?.(vfxTag);
      if (vfxId) showVfx(host, { kind: 'expire', vfxId, x: ex, y: ey, groundY: eg });
      host.fx.shake(0.2);
      const area: SkillHitbox25D = { shape: 'ellipse', rangeX: burst.radius, halfZ: burst.radius * ZONE_Y_RATIO, offsetX: 0 };
      hitHitbox(host, ex, eg, 1, area, Math.round((dmg / def.powerMultiplier) * burst.mult), true);
    },
    onExpire: (ex, ey, eg) => {
      if (rt.generation !== gen || pr?.burst) return;
      if (vfxTag) host.fx.cancelVfx?.(vfxTag);
      if (vfxId) showVfx(host, { kind: 'expire', vfxId, x: ex, y: ey, groundY: eg });
    },
  });
  if (index > 0) audioManager.playMagic();
  else if (pr?.shake) {
    host.fx.shake(pr.shake);
    audioManager.playSlash();
  }
}

/** Hitbox kinds (burst_aoe / nova with `def.hitbox`): first pulse now, the rest queued on the cast ground. */
function castHitboxSkill(
  def: ClassSkillDef,
  host: SkillHost,
  rt: SkillRuntime,
  color: number,
  crit: boolean,
  boost: { dmgMult: number; extraMark?: SkillMarkApply } | null,
  priestDmgMult = 1,
  grantSpiritBrand = false,  held: boolean,
) {
  const searchBox = def.hitbox!;
  const fx = def.fx ?? {};
  const { x: px, y: py, facing: f, aim: playerAim, place } = host.player();
  const placed = place && def.placeRadius ? { at: place, box: groundCircle(def.placeRadius) } : null;
  const aim = placed ? undefined : playerAim; // a circle has no direction
  const clampX = (x: number) => Math.max(host.tuning.dashMargin, Math.min(host.arenaW - host.tuning.dashMargin, x));

  let { x: ox, y: oy } = placed?.at ?? { x: px, y: py };
  let box: SkillHitbox25D = placed?.box ?? searchBox;
  // Targeted enemy-position strike (성서의 구절): find nearest target inside def.hitbox, or fall back forward.
  if (fx.targetNearest) {
    let best: SkillTarget | null = null;
    let bestDist = Infinity;
    for (const tg of host.targets()) {
      if (!isTargetInHitbox25D({ x: px, y: py }, f, searchBox, tg, bodyOf(tg))) continue;
      const d = Math.hypot(tg.x - px, (tg.y - py) / ZONE_Y_RATIO);
      if (d < bestDist) {
        bestDist = d;
        best = tg;
      }
    }
    ox = best ? best.x : clampX(px + f * fx.targetNearest.fallbackDist);
    oy = best ? best.y : py;
    box = { shape: 'ellipse', rangeX: fx.targetNearest.radius, halfZ: fx.targetNearest.radius * ZONE_Y_RATIO, offsetX: 0 };
  }

  const hits = Math.max(1, Math.floor(fx.multiHit?.hits ?? 1));
  const interval = Math.max(0, fx.multiHit?.intervalSec ?? 0.1);
  // The priest's cross hits when it lands; other skills wait for `multiHit.startSec`.
  const start = fx.vfxId === 'priest_cross' ? CROSS_IMPACT_SEC : Math.max(0, fx.multiHit?.startSec ?? 0);
  const total = Math.round(host.atk * def.powerMultiplier * (boost?.dmgMult ?? 1) * priestDmgMult);
  audioManager.playMagic();
  host.fx.shake(def.kind === 'nova' ? 0.18 : 0.28);
  const hold = held ? fx.multiHit?.hold : undefined;
  const holding = hold && rt.startHold();
  const stillHeld = holding && (() => holding.active);
  const shown = !!fx.vfxId && showVfx(host, { kind: 'cast', vfxId: fx.vfxId, x: ox, y: oy, facing: f, aim, hitbox: box, hits, intervalSec: interval, color, stillHeld });
  if (!shown) {
    const minX = box.shape === 'ellipse' ? -box.rangeX : (box.minX ?? -24);
    const cx = ox + f * (box.shape === 'ellipse' ? (box.offsetX ?? 0) : (minX + box.rangeX) / 2);
    host.fx.ring(cx, oy - 20, ((box.rangeX - minX) / 2) * host.tuning.burstRingMult, color);
    host.fx.spark(cx, oy - 35, color, 16);
  }
  const base: HitboxPulse = {
    type: 'pulse',
    delay: 0,
    def,
    box,
    ox,
    oy,
    facing: f,
    aim,
    dmg: splitDamage(total, hits, 0),
    crit,
    extraMark: boost?.extraMark,
    grantSpiritBrand,
    struck: new Set(),
    hitTag: host.hitTag?.(),
  };
  if (start > 0) rt.queue({ ...base, delay: start });
  else rt.resolvePulse(base, host);
  for (let i = 1; i < hits; i++) rt.queue({ ...base, delay: start + i * interval, dmg: splitDamage(total, hits, i) });
  if (hold) {
    const dmg = Math.round((total / def.powerMultiplier) * hold.mult);
    const last = (hits - 1) * interval;
    for (let i = 1; last + i * hold.intervalSec <= hold.maxSec + 1e-6; i++) {
      rt.queue({ ...base, delay: start + last + i * hold.intervalSec, dmg, hold: true });
    }
  }
}

/**
 * Executes `def` for the player through `host`. Cooldown / MP / cut-in stay in the scene.
 * Damage = host ATK × powerMultiplier (multi-hit kinds split the total).
 * `held`: its key is down; a skill that can be held goes on until `rt.releaseHold()`.
 * `keepPrimed`: leave a primed crit / next-skill boost for the next cast (a repeating basic attack would eat it at once).
 */
export function castSkill(def: ClassSkillDef, host: SkillHost, rt: SkillRuntime, { keepPrimed = false, held = false } = {}) {
  const color = colorNum(def.color);
  const { x: px, y: py, facing: f, aim } = host.player();
  const ahead = (dist: number) => (aim ? aimedGroundPoint({ x: px, y: py }, aim, dist) : { x: px + f * dist, y: py });
  // A primed crit (검사 그림자 회피) or next-skill boost (큐피드 발레 스텝) applies to the next non-reposition skill.
  const usesPrimed = def.kind !== 'reposition' && !keepPrimed;
  const crit = usesPrimed && rt.takePrimedCrit();
  const boost = usesPrimed ? rt.takePrimedBoost() : null;
  const fx = def.fx ?? {};

  // Priest 1:1 alternation: [성서] consumes [참회] and grants [악령 개방]; [악령] consumes [악령 개방] and grants [참회]; [복합] ignores both.
  let priestDmgMult = 1;
  let priestHealPct = def.powerMultiplier;
  let grantSpiritBrand = false;
  if (rt.priestScale && fx.priestSchool) {
    const side = fx.priestSchool === 'scripture' ? 'holy' : fx.priestSchool === 'spirit' ? 'spirit' : null;
    const basic = isPriestBasic(fx.vfxId);
    const heal = def.kind === 'heal' || !!fx.zone?.healTick;
    // a 성스러움 charge spent on an attack looks after the weakest of the party
    const mercy = !basic && !heal && rt.priestScale.view.state === 'holy';
    const mult = rt.priestScale.cast(side, { basic, heal });
    if (mercy) healWeakest(host, healFromAtk(host.atk, PRIEST_SCALE_RULES.holyAttackHeal), color);
    if (def.kind === 'heal') priestHealPct *= mult;
    else priestDmgMult = mult;
  } else if (fx.priestSchool === 'scripture') {
    if (rt.consumePenance()) {
      priestDmgMult = 1.25;
      if (def.kind === 'heal') priestHealPct = 0.4;
    }
    rt.grantSpiritOpen();
    host.fx.text(px, py - 134, '악령 개방!', SPIRIT_TEXT_COLOR);
  } else if (fx.priestSchool === 'spirit') {
    if (rt.consumeSpiritOpen()) {
      priestDmgMult = 1.3;
      if (def.id === 'healer_w') grantSpiritBrand = true;
    }
    rt.grantPenance();
    host.fx.text(px, py - 134, '참회!', SCRIPTURE_TEXT_COLOR);
  }
  if (fx.shieldSec) {
    host.setShield(fx.shieldSec);
    host.fx.text(px, py - 134, '봉인 보호막!', SCRIPTURE_TEXT_COLOR);
  }

  const dmg = Math.round(host.atk * def.powerMultiplier * (boost?.dmgMult ?? 1) * priestDmgMult);
  const t = host.tuning;
  const clampX = (x: number) => Math.max(t.dashMargin, Math.min(host.arenaW - t.dashMargin, x));

  rt.forceCrit = crit;
  try {
    switch (def.kind) {
      case 'heal':
      case 'shield': {
        audioManager.playHeal();
        const weakest = fx.healsWeakest ? weakestMember(host.party?.() ?? []) : null;
        const share = def.kind === 'heal' ? priestHealPct : def.powerMultiplier;
        const healAmt = fx.healFromAtk ? healFromAtk(host.atk, share) : Math.round((weakest?.maxHp ?? host.maxHp) * share);
        if (healAmt > 0) {
          if (weakest) weakest.heal(healAmt);
          else host.healPlayer(healAmt);
        }
        if (weakest && def.hitbox) showHealLight(host, weakest, def.hitbox, color);
        if (def.kind === 'shield') host.setShield(fx.shieldSec ?? 4.5);
        const shown =
          !!fx.vfxId &&
          !!def.hitbox &&
          showVfx(host, { kind: 'cast', vfxId: fx.vfxId, x: px, y: py, facing: f, hitbox: def.hitbox, hits: 1, intervalSec: 0.2, color, follow: () => {
            const p = host.player();
            return { x: p.x - px, y: (p.y - py) * GROUND_DEPTH_RATIO };
          } });
        if (!shown) host.fx.ring(px, py - 30, 92, color);
        break;
      }
      case 'projectile': {
        audioManager.playMagic();
        const pr = fx.projectiles;
        if (pr) {
          const count = Math.max(1, Math.floor(pr.count));
          const stagger = Math.max(0, pr.staggerSec ?? 0);
          const windup = Math.max(0, pr.windupSec ?? 0);
          if (windup > 0 && fx.vfxId && def.hitbox) {
            showVfx(host, { kind: 'cast', vfxId: fx.vfxId, x: px, y: py, facing: f, aim, hitbox: def.hitbox, hits: 1, intervalSec: 0, color, follow: () => {
              const p = host.player();
              return { x: p.x - px, y: (p.y - py) * GROUND_DEPTH_RATIO };
            } });
          }
          const volley: VolleyState = { aim, hitCounts: new Map(), extraMark: boost?.extraMark, extraMarkStruck: new Set() };
          for (let i = 0; i < count; i++) {
            const per = pr.splitTotal ? splitDamage(dmg, count, i) : dmg;
            const delay = windup + i * stagger;
            if (delay === 0) fireShot(def, host, rt, per, color, i, volley);
            else rt.queue({ type: 'shot', delay, def, dmg: per, color, index: i, volley, hitTag: host.hitTag?.() });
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
        if (fx.lob) {
          const p = host.player();
          const radius = def.placeRadius ?? fx.zone?.radius ?? def.hitbox?.rangeX ?? 100;
          const fallbackDist = fx.zone?.frontOffset ?? Math.min(180, def.range * 0.6);
          const rawTarget = p.place ?? ahead(fallbackDist);
          const margin = radius * 0.5;
          const toX = Math.max(margin, Math.min(host.arenaW - margin, rawTarget.x));
          const toY = rawTarget.y;
          const dist = Math.hypot(toX - px, (toY - py) * GROUND_DEPTH_RATIO);
          const speed = Math.max(120, fx.lob.speed ?? 950);
          const minSec = fx.lob.minSec ?? 0.24;
          const maxSec = fx.lob.maxSec ?? 0.42;
          const flightSec = Math.max(minSec, Math.min(maxSec, dist / speed + 0.14));
          const variant = rt.pickColorVariant(def.id, fx.lob.colorVariants ?? 1);
          audioManager.playSlash();
          if (fx.vfxId) {
            showVfx(host, {
              kind: 'lob',
              vfxId: fx.vfxId,
              x: px,
              y: py,
              toX,
              toY,
              flightSec,
              arcHeight: fx.lob.arcHeight,
              radius,
              variant,
            });
          }
          rt.queue({
            type: 'lob',
            delay: flightSec,
            def,
            toX,
            toY,
            radius,
            dmg,
            color,
            crit,
            extraMark: boost?.extraMark,
            variant,
            hitTag: host.hitTag?.(),
          });
          break;
        }
        if (def.hitbox) {
          castHitboxSkill(def, host, rt, color, crit, boost, priestDmgMult, grantSpiritBrand, held);
          break;
        }
        audioManager.playMagic();
        host.fx.shake(0.28);
        const { x: cx, y: cy } = ahead(115);
        host.fx.ring(cx, cy - 20, def.range * t.burstRingMult, color);
        host.fx.spark(cx, cy - 35, color, 16);
        host.hitInRadius(cx, cy, def.range, dmg, true);
        break;
      }
      case 'pull': {
        audioManager.playMagic();
        host.fx.ring(px, py - 30, 70, color);
        for (const tg of host.targets()) {
          const off = aim ? aimedOffset({ x: px, y: py }, aim, tg) : { along: (tg.x - px) * f, side: (tg.y - py) * GROUND_DEPTH_RATIO };
          if (off.along < -20 || off.along > def.range || Math.abs(off.side) > 95 * GROUND_DEPTH_RATIO) continue;
          host.fx.spark(tg.x, tg.y - 40, color, 6);
          host.damageTarget(tg.id, dmg, false);
          const to = aim ? aimedGroundPoint({ x: px, y: py }, aim, 70, off.side * 0.5) : { x: px + f * 70, y: tg.y + (py - tg.y) * 0.5 };
          if (!tg.isBoss) host.moveTarget(tg.id, clampX(to.x), to.y);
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
        // 발레 스텝 / 회피는 진행 중인 채널링(피루엣 사격 등)을 즉시 끊는다.
        rt.cancelChannel();
        audioManager.playMagic();
        // 붕대 결박: strike & stun targets at the origin before retreating.
        if (def.powerMultiplier > 0 && def.hitbox) {
          const hits = hitHitbox(host, px, py, f, def.hitbox, dmg, true, aim);
          for (const tg of hits) {
            if (fx.cc) rt.applyCc(tg, fx.cc, host);
            if (fx.priestSchool === 'spirit') rt.detonateSpiritBrand(tg, host);
          }
        }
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
        if (fx.nextSkillBoost) {
          rt.primeBoost(fx.nextSkillBoost);
          const p = host.player();
          host.fx.text(p.x, p.y - 120, '발레 리듬!', '#FBCFE8');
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
        } else if (fx.vfxId) {
          shown = showVfx(host, { kind: 'scatter', vfxId: fx.vfxId, x: px, y: py, radius: 68, toX: host.player().x });
        }
        if (!shown) host.fx.ring(px, py - 30, 60, color);
        break;
      }
      case 'nova': {
        if (def.hitbox) {
          castHitboxSkill(def, host, rt, color, crit, boost, priestDmgMult, grantSpiritBrand, held);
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
        if (fx.zone) {
          const expireMult = fx.zone.expireMult ? fx.zone.expireMult * priestDmgMult : undefined;
          const { strikes, healTick } = fx.zone;
          const zone =
            priestDmgMult === 1
              ? fx.zone
              : {
                  ...fx.zone,
                  ...(strikes ? { strikes: strikes.map((s) => ({ ...s, mult: s.mult * priestDmgMult })) } : {}),
                  ...(healTick ? { healTick: { ...healTick, mult: healTick.mult * priestDmgMult } } : {}),
                };
          placeZone(zone, px, py, host, rt, color, fx.vfxId, expireMult);
        }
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
        rt.startChannel(def, host.atk, crit, boost, aim, host.hitTag?.());
        if (fx.vfxId && def.hitbox && fx.channel) {
          showVfx(host, {
            kind: 'cast',
            vfxId: fx.vfxId,
            x: px,
            y: py,
            facing: f,
            aim,
            hitbox: def.hitbox,
            hits: fx.channel.hits,
            intervalSec: fx.channel.sec / Math.max(1, fx.channel.hits),
            color,
          });
        }
        host.fx.text(px, py - 120, def.name, '#FBCFE8');
        break;
      }
      default: {
        // melee_aoe
        audioManager.playSlash();
        host.fx.shake(0.2);
        const { x: cx, y: cy } = ahead(76);
        host.fx.crescent(cx, cy - 48, t.meleeCrescent, 0xffffff, color);
        host.hitInRadius(cx, cy, def.range, dmg, true);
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

/** A heal by the caster's attack, rounded up. The little taken off keeps a whole number whole: 100 × 1.1 is 110.00000000000001 */
function healFromAtk(atk: number, mult: number): number {
  return Math.ceil(atk * mult - 1e-9);
}

const HEAL_LIGHT_BOX: SkillHitbox25D = { shape: 'lane', rangeX: 240, minX: -120, halfZ: 'ignore' };

function showHealLight(host: SkillHost, member: PartyMember, hitbox: SkillHitbox25D, color: number) {
  const from = member.at();
  showVfx(host, { kind: 'cast', vfxId: 'priest_heal_light', ...from, facing: host.player().facing, hitbox, hits: 1, intervalSec: 0, color, follow: () => {
    const at = member.at();
    return { x: at.x - from.x, y: (at.y - from.y) * GROUND_DEPTH_RATIO };
  } });
}

function healWeakest(host: SkillHost, amount: number, color: number) {
  const member = weakestMember(host.party?.() ?? []);
  if (!member) return host.healPlayer(amount);
  member.heal(amount);
  showHealLight(host, member, HEAL_LIGHT_BOX, color);
}

function placeZone(
  zone: SkillZoneFx,
  px: number,
  py: number,
  host: SkillHost,
  rt: SkillRuntime,
  color: number,
  vfxId?: SkillVfxId,
  expireMult?: number,
) {
  const p = host.player();
  let x = p.x;
  let y = p.y;
  if (p.place) ({ x, y } = p.place);
  else if (zone.at === 'origin') {
    x = px;
    y = py;
  } else if (zone.at === 'front') {
    x = p.x + p.facing * (zone.frontOffset ?? 120);
  }
  x = Math.max(zone.radius * 0.5, Math.min(host.arenaW - zone.radius * 0.5, x));
  placeZoneAt(zone, x, y, host, rt, color, vfxId, expireMult);
}

function placeZoneAt(
  zone: SkillZoneFx,
  x: number,
  y: number,
  host: SkillHost,
  rt: SkillRuntime,
  color: number,
  vfxId?: SkillVfxId,
  expireMult?: number,
  variant?: number,
) {
  const clampedX = Math.max(zone.radius * 0.5, Math.min(host.arenaW - zone.radius * 0.5, x));
  const shown =
    !!vfxId &&
    showVfx(host, {
      kind: 'zone',
      vfxId,
      x: clampedX,
      y,
      radius: zone.radius,
      radiusZ: zone.radius * ZONE_Y_RATIO,
      sec: zone.sec,
      tickSec: zone.tickSec,
      ...(zone.atkMult ? { standing: () => {
        const p = host.player();
        return SkillRuntime.inZone({ x: clampedX, y, fx: zone }, p.x, p.y) ? { x: p.x - clampedX, y: (p.y - y) / ZONE_Y_RATIO } : null;
      } } : {}),
      ...(variant !== undefined ? { variant } : {}),
    });
  rt.addZone(clampedX, y, zone, color, shown, expireMult, vfxId, host.hitTag?.());
  if (!shown) host.fx.ring(clampedX, y - 10, zone.radius * 0.9, color);
}

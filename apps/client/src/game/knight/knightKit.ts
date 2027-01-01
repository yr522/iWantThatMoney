import { GROUND_DEPTH_RATIO, type ClassSkillDef, type GroundAim, type SkillHitbox25D, type SkillVfxId } from '@moratorium/shared';
import { audioManager } from '../audioManager';
import { inHitTag, type SkillHost, type SkillRuntime, type SkillTarget } from '../skillRuntime';
import { DAWN_STAGE_NAME, DawnGauge, type DawnStage } from './dawnGauge';
import {
  FIRST_LIGHT_HIT_SEC,
  HORIZON_BURSTS,
  HORIZON_CUT_SEC,
  horizonAt,
  KNIGHT_COMBO,
  KNIGHT_COMBO_RESET_SEC,
  KNIGHT_FIRST_LIGHT,
  KNIGHT_GAUGE_GAIN,
  KNIGHT_HORIZON,
  KNIGHT_PARRY,
  KNIGHT_PARRY_REFUND_SEC,
  KNIGHT_PARRY_WINDOW_SEC,
  KNIGHT_SLIDE,
  KNIGHT_SLIDE_SEC,
  KNIGHT_SUNRISE,
  SUNRISE,
  sunriseBeatAt,
} from './knightSkills';

/**
 * What makes the 기사 play differently: a three-hit combo, a parry, a slide and the 여명 gauge they fill.
 * Works through `SkillHost` like the shared skill runtime, so hunt and raid can take it over later.
 */

export interface KnightHooks {
  /** freezes the scene for a moment */
  hitStop(sec: number): void;
  /** 해돋이 makes 지평선 가르기 ready again */
  refreshHorizon(): void;
  /** a parry that worked brings the next one closer */
  hastenParry(sec: number): void;
}

const PARRY_SAFE_SEC = 0.4;

const STAGE_TEXT_COLOR: Record<DawnStage, string> = { 0: '#FFFFFF', 1: '#A9C6FF', 2: '#FFC98F' };

/** A blow on its way, fixed to the ground where it was swung. */
interface Strike {
  delay: number;
  x: number;
  y: number;
  facing: 1 | -1;
  aim?: GroundAim;
  box: SkillHitbox25D;
  dmg: number;
  heavy: boolean;
  shake: number;
  hitStop: number;
  onLand?: (hit: SkillTarget[]) => void;
  /** the cast it was swung in (`SkillHost.hitTag`) */
  hitTag?: unknown;
}

interface Slide {
  aim: GroundAim;
  time: number;
}

/** Fast off the mark, then slowing down. */
const slideReach = (time: number) => {
  const u = Math.min(1, time / KNIGHT_SLIDE_SEC);
  return 1 - (1 - u) ** 2.2;
};

export class KnightKit {
  readonly gauge = new DawnGauge();
  private readonly strikes: Strike[] = [];
  private comboIndex = 0;
  private comboTimer = 0;
  private firstAim: GroundAim | null = null;
  private parryTimer = 0;
  private rootTimer = 0;
  private slide: Slide | null = null;

  constructor(private readonly hooks: KnightHooks) {}

  /** The skill as it would go off now: 지평선 가르기 depends on the gauge. */
  current(def: ClassSkillDef): ClassSkillDef {
    return def.id === KNIGHT_HORIZON.id ? horizonAt(this.gauge.stage) : def;
  }

  /** Which way the combo under way began; null when the next swing is a first one. */
  get comboAim(): GroundAim | null {
    return this.comboIndex > 0 ? this.firstAim : null;
  }

  get isSliding(): boolean {
    return this.slide !== null;
  }

  get isParrying(): boolean {
    return this.parryTimer > 0;
  }

  /** Neither walking nor swinging: shield up, or calling the sun. */
  get isRooted(): boolean {
    return this.parryTimer > 0 || this.rootTimer > 0;
  }

  /** Why `def` cannot be used right now; null when it can. */
  blockedBy(def: ClassSkillDef): 'busy' | 'gauge' | null {
    if (this.rootTimer > 0) return 'busy';
    if (this.parryTimer > 0 && def.id !== KNIGHT_SLIDE.id) return 'busy';
    return def.id === KNIGHT_HORIZON.id && this.gauge.stage === 0 ? 'gauge' : null;
  }

  /** One left click. Returns the seconds until the next, or null while something else keeps the knight busy. */
  swing(host: SkillHost): number | null {
    if (this.isRooted || this.slide) return null;
    const index = this.comboIndex;
    if (index === 0) this.firstAim = host.player().aim ?? null;
    const { powerMultiplier, hitDelaySec, cooldownSec, hitbox } = KNIGHT_COMBO[index];
    const finisher = index === KNIGHT_COMBO.length - 1;
    this.comboIndex = (index + 1) % KNIGHT_COMBO.length;
    this.comboTimer = KNIGHT_COMBO_RESET_SEC;
    audioManager.playSlash();
    this.show(host, 'knight_slash', hitbox, index + this.gauge.stage * KNIGHT_COMBO.length);
    this.strike(host, hitbox, powerMultiplier, hitDelaySec, {
      heavy: finisher,
      shake: finisher ? 0.16 : 0,
      hitStop: finisher ? 0.05 : 0,
      onLand: (hit) => {
        if (finisher && hit.length > 0) this.charge(KNIGHT_GAUGE_GAIN.finisher, host);
      },
    });
    return cooldownSec;
  }

  /** Uses a skill of the kit. `slideAim`: which way 슬라이딩 goes. */
  cast(def: ClassSkillDef, host: SkillHost, slideAim?: GroundAim) {
    switch (def.id) {
      case KNIGHT_FIRST_LIGHT.id:
        audioManager.playSlash();
        this.show(host, 'knight_first_light', def.hitbox!, this.gauge.stage);
        this.strike(host, def.hitbox!, def.powerMultiplier, FIRST_LIGHT_HIT_SEC, { heavy: true, shake: 0.2, hitStop: 0.04 });
        this.charge(KNIGHT_GAUGE_GAIN.skill, host);
        break;
      case KNIGHT_PARRY.id:
        audioManager.playHeal();
        this.parryTimer = KNIGHT_PARRY_WINDOW_SEC;
        this.show(host, 'knight_parry', { shape: 'ellipse', rangeX: 50, halfZ: 37, offsetX: 0 });
        break;
      case KNIGHT_SLIDE.id:
        this.startSlide(host, slideAim);
        this.charge(KNIGHT_GAUGE_GAIN.skill, host);
        break;
      case KNIGHT_HORIZON.id:
        this.castHorizon(host);
        break;
      case KNIGHT_SUNRISE.id:
        this.castSunrise(host);
        break;
    }
  }

  private castHorizon(host: SkillHost) {
    const { hitbox, powerMultiplier } = horizonAt(this.gauge.stage);
    const stage = this.gauge.spend();
    if (stage === 0) return;
    audioManager.playSlash();
    audioManager.playMagic();
    this.show(host, 'knight_horizon', hitbox!, stage);
    if (stage === 1) {
      this.strike(host, hitbox!, powerMultiplier, HORIZON_CUT_SEC, { heavy: true, shake: 0.2, hitStop: 0.05 });
      return;
    }
    HORIZON_BURSTS.forEach(({ at, share }, i) => {
      const last = i === HORIZON_BURSTS.length - 1;
      this.strike(host, hitbox!, powerMultiplier * share, at, { heavy: true, shake: last ? 0.36 : 0.16, hitStop: last ? 0.09 : 0.015 });
    });
  }

  private castSunrise(host: SkillHost) {
    const { hitbox, powerMultiplier } = KNIGHT_SUNRISE;
    audioManager.playMagic();
    this.rootTimer = SUNRISE.root;
    host.addInvuln(SUNRISE.safe);
    // without an aim: whichever way the knight looks, the sun comes up facing the camera
    const { x, y } = host.player();
    host.fx.castVfx?.({ kind: 'cast', vfxId: 'knight_sunrise', x, y, facing: 1, hitbox: hitbox!, hits: 1, intervalSec: 0, color: 0 });
    for (let i = 0; i < SUNRISE.beats; i++) this.strike(host, hitbox!, SUNRISE.beatPower, sunriseBeatAt(i), { heavy: false, shake: 0.08, hitStop: 0.02 });
    this.strike(host, hitbox!, powerMultiplier, SUNRISE.strike, {
      heavy: true,
      shake: 0.42,
      hitStop: 0.09,
      onLand: () => {
        audioManager.playSunsetBell();
        this.gauge.fill();
        this.announce(2, host);
        this.hooks.refreshHorizon();
      },
    });
  }

  private startSlide(host: SkillHost, slideAim?: GroundAim) {
    const { x, y, facing, aim } = host.player();
    const { dist, invulnSec } = KNIGHT_SLIDE.fx!.move!;
    const way = slideAim ?? aim ?? { x: facing, y: 0 };
    this.parryTimer = 0;
    this.slide = { aim: way, time: 0 };
    host.addInvuln(invulnSec ?? KNIGHT_SLIDE_SEC);
    audioManager.playSlash();
    host.fx.castVfx?.({
      kind: 'cast',
      vfxId: 'knight_slide',
      x,
      y,
      facing: way.x < 0 ? -1 : 1,
      aim: way,
      hitbox: { shape: 'box', rangeX: dist, minX: 0, halfZ: 20 },
      hits: 1,
      intervalSec: KNIGHT_SLIDE_SEC,
      color: 0,
      variant: this.gauge.stage,
    });
  }

  /** How far to move the knight this frame while sliding (combat px), or null when not sliding. */
  slideStep(dt: number): { x: number; y: number } | null {
    const { slide } = this;
    if (!slide) return null;
    const from = slideReach(slide.time);
    slide.time += dt;
    const step = (slideReach(slide.time) - from) * KNIGHT_SLIDE.fx!.move!.dist;
    if (slide.time >= KNIGHT_SLIDE_SEC) this.slide = null;
    return { x: slide.aim.x * step, y: (slide.aim.y * step) / GROUND_DEPTH_RATIO };
  }

  /** Call where the knight would take a hit. True when it was parried, which answers the attacker. */
  tryParry(attacker: SkillTarget | null, host: SkillHost, rt: SkillRuntime): boolean {
    if (this.parryTimer <= 0) return false;
    this.parryTimer = 0;
    const { x, y, facing } = host.player();
    const dx = attacker ? attacker.x - x : facing;
    const dz = attacker ? (attacker.y - y) * GROUND_DEPTH_RATIO : 0;
    const len = Math.max(1e-3, Math.hypot(dx, dz));
    audioManager.playThud(1);
    audioManager.playSlash();
    host.addInvuln(PARRY_SAFE_SEC);
    host.fx.shake(0.26);
    host.fx.text(x, y, '패링!', '#FFE3A3');
    host.fx.castVfx?.({
      kind: 'cast',
      vfxId: 'knight_parry_hit',
      x,
      y,
      facing: dx < 0 ? -1 : 1,
      aim: { x: dx / len, y: dz / len },
      hitbox: { shape: 'ellipse', rangeX: 60, halfZ: 45, offsetX: 0 },
      hits: 1,
      intervalSec: 0,
      color: 0,
    });
    if (attacker) {
      host.damageTarget(attacker.id, Math.round(host.atk * KNIGHT_PARRY.powerMultiplier), true);
      rt.applyCc(attacker, KNIGHT_PARRY.fx!.cc!, host);
    }
    this.charge(KNIGHT_GAUGE_GAIN.parry, host);
    // the shield is already down again, so one cast gives this once
    this.hooks.hastenParry(KNIGHT_PARRY_REFUND_SEC);
    this.hooks.hitStop(0.12);
    return true;
  }

  tick(dt: number, host: SkillHost) {
    this.parryTimer = Math.max(0, this.parryTimer - dt);
    this.rootTimer = Math.max(0, this.rootTimer - dt);
    this.comboTimer = Math.max(0, this.comboTimer - dt);
    if (this.comboTimer <= 0) this.comboIndex = 0;
    for (const s of this.strikes) s.delay -= dt;
    // taken out before landing: what a blow sets off may queue another
    const due = this.strikes.filter((s) => s.delay <= 0);
    if (due.length === 0) return;
    this.strikes.splice(0, this.strikes.length, ...this.strikes.filter((s) => s.delay > 0));
    for (const s of due) this.land(s, host);
  }

  /** The ground moved under the blows still on their way. */
  shiftX(dx: number) {
    for (const s of this.strikes) s.x += dx;
  }

  clear() {
    this.gauge.clear();
    this.strikes.length = 0;
    this.comboIndex = 0;
    this.comboTimer = 0;
    this.parryTimer = 0;
    this.rootTimer = 0;
    this.slide = null;
  }

  private land(s: Strike, host: SkillHost) {
    let hit: SkillTarget[] = [];
    inHitTag(host, s.hitTag, () => {
      hit = host.hitInHitbox25D
        ? host.hitInHitbox25D(s.x, s.y, s.facing, s.box, s.dmg, s.heavy, s.aim)
        : host.hitInRadius(s.x + (s.box.shape === 'ellipse' ? 0 : (s.facing * s.box.rangeX) / 2), s.y, s.box.shape === 'ellipse' ? s.box.rangeX : s.box.rangeX / 2, s.dmg, s.heavy);
    });
    if (hit.length > 0) {
      if (s.shake > 0) host.fx.shake(s.shake);
      if (s.hitStop > 0) this.hooks.hitStop(s.hitStop);
      if (s.heavy) audioManager.playThud(0.7);
    }
    s.onLand?.(hit);
  }

  private strike(
    host: SkillHost,
    box: SkillHitbox25D,
    powerMultiplier: number,
    delay: number,
    opts: Pick<Strike, 'heavy' | 'shake' | 'hitStop' | 'onLand'>,
  ) {
    const { x, y, facing, aim } = host.player();
    this.strikes.push({ delay, x, y, facing, aim, box, dmg: Math.round(host.atk * powerMultiplier), hitTag: host.hitTag?.(), ...opts });
  }

  private charge(amount: number, host: SkillHost) {
    const reached = this.gauge.add(amount);
    if (reached) this.announce(reached, host);
  }

  private announce(stage: DawnStage, host: SkillHost) {
    const { x, y } = host.player();
    host.fx.text(x, y, DAWN_STAGE_NAME[stage], STAGE_TEXT_COLOR[stage]);
    host.fx.castVfx?.({ kind: 'impact', vfxId: 'knight_stage', x, y, variant: stage });
  }

  private show(host: SkillHost, vfxId: SkillVfxId, hitbox: SkillHitbox25D, variant = 0) {
    const { x, y, facing, aim } = host.player();
    host.fx.castVfx?.({ kind: 'cast', vfxId, x, y, facing, aim, hitbox, hits: 1, intervalSec: 0, color: 0, variant });
  }
}

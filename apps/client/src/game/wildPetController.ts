/**
 * Wild pets of a field (docs/40-pets.md): squirrels that hop between spots of their zones and can be tamed.
 * Online the server owns them (apps/server/src/private/wildPets.ts) and this only draws what it tells; without a
 * server (the demo) a small copy of the same roaming runs here.
 *
 * Taming has two steps. Holding the pet (click it or press Z next to it) stops it; a timing bar then asks for one
 * good or perfect hit, and a miss scares it off. After that the camera comes close and the player rubs it
 * PET_STROKE_NEED times, and the pet is theirs. Walking, a ground click or Esc gives it up at any point.
 */
import * as THREE from 'three';
import {
  pickPetColor, PET_SPECIES, PET_STROKE_NEED, PET_TAME_MIN_HOLD_MS, PET_TAME_REACH_WORLD, WILD_PET_PICK_MARGIN,
  gatherTimingZone, judgeGatherTiming, pickInitialWildPetZones, pickPointInZone, pickRespawnZone, pickWildPetWaypoint, rollGatherTargetCenter,
  WILD_PET_LEAVE_GRACE_MS, sampleWildPetPosition, sanitizeWildPetState, wildPetRestMs, wildPetStayMs,
  type FieldWildPetConfig, type PetColorId, type PetSpeciesId, type WildPetState, type WildPetZoneDef,
} from '@moratorium/shared';
import { audioManager } from './audioManager';
import { MIRROR_LAYER } from './planarMirror';
import { PetFrames, PetHearts, petHeight, petWidth } from './petSprites';
import type { PetSceneHooks } from './petFollowerController';
import { RubCounter, rubDistance, type RanchCameraFocus } from './ranchController';

type ProjectFn = (x: number, y: number, z: number, cssW: number, cssH: number) => { sx: number; sy: number; depth: number } | null;

/** The server side of taming; absent in the demo. */
export interface WildPetNet {
  selfId: string;
  sendHold: (petId: string) => void;
  sendRelease: () => void;
  sendTame: (petId: string) => void;
}

/** What the HUD shows: the Z prompt next to a wild pet, and the rubbing step. */
export interface WildPetHud {
  /** A wild pet is in reach and nothing is going on. */
  prompt: boolean;
  /** A taming is under way (asking, timing bar, rubbing or being stored): other field actions wait. */
  busy: boolean;
  petting: { name: string; strokes: number; need: number; leftSec: number; title: string; hint: string } | null;
}

export interface WildPetControllerOptions extends PetSceneHooks {
  fieldId: string;
  cfg: FieldWildPetConfig;
  net: WildPetNet | null;
  /** False for spots on another floor. */
  onThisFloor: (x: number, z: number) => boolean;
  /** Demo: zones on the floor people arrive on, where the first pet always goes (wildPetHomeZoneTest). */
  isHomeZone: (zone: WildPetZoneDef) => boolean;
  self: () => { x: number; z: number };
  walkTo: (x: number, z: number) => void;
  halt: () => void;
  face: (x: number) => void;
  focusCamera: (focus: RanchCameraFocus | null) => void;
  /** The player keeps a pet already: one is all they may have. */
  hasPet: () => boolean;
  /** Taming is allowed right now (not in a fight, not resting…). */
  mayTame: () => boolean;
  onNotice: (text: string) => void;
  onHudChange: (hud: WildPetHud | null) => void;
  /** The demo tamed one: the page keeps it in the profile. Online the page hears `wild_pet_tame_ok` itself. */
  onDemoTamed: (species: PetSpeciesId, color: PetColorId) => void;
}

/** Hop height of a wild squirrel (metres). */
const HOP_HEIGHT = 0.24;
/** The name tag shows this close, or when the pointer is on it. */
const TAG_NEAR_M = 4.5;
/** Clicked from farther than reach: walk to this distance first. */
const APPROACH_STOP_M = 1.4;
/** An approach that never arrives is given up. */
const APPROACH_MS = 9000;
/** The timing bar: a short pause, then one sweep. */
const TIMING_LEAD_MS = 260;
const TIMING_WINDOW_MS = 1100;
/** The timing judges like a beginner's licence: taming is for everyone. */
const TIMING_LEVEL = 1;
/** Waiting for the server to answer the hold. */
const ASK_MS = 4000;
const PETTING_SEC = 15;
const PET_CAMERA_DIST = 5.2;
const BOUNCE_S = 0.22;
const HUD_MS = 120;
/** One that wanders off shrinks away this long. */
const LEAVE_S = 0.45;

/** The demo copy lets go of a pet like the server does. */
const DEMO_RELEASE_REST_MS = 900;

const REFUSALS: Record<string, string> = {
  has_pet: '펫 세 칸이 모두 찼어요.',
  held: '다른 분이 이 동물을 달래고 있어요.',
  range: '조금 더 가까이 가 주세요.',
  gone: '동물이 어디론가 가 버렸어요.',
  busy: '잠시 후에 다시 해 주세요.',
  too_fast: '조금 더 천천히 달래 주세요.',
  not_held: '동물이 달아났어요.',
  expired: '동물이 기다리다 달아났어요.',
  failed: '동물을 데려오지 못했어요. 잠시 후 다시 해 주세요.',
};

interface PetView {
  state: WildPetState;
  mesh: THREE.Mesh;
  shadow: THREE.Mesh;
  tag: HTMLDivElement;
  x: number;
  z: number;
  lift: number;
  bounce: number;
  /** Demo only: when it sets off next. */
  nextMoveAt: number;
  /** Demo only: when it wanders off. */
  leaveAt: number;
}

type Session =
  | { step: 'asking'; petId: string; since: number }
  | { step: 'timing'; petId: string; heldAt: number; cycleStart: number; center: number; cursor: number | null; resolvedAt: number | null }
  | { step: 'petting'; petId: string; heldAt: number; strokes: number; rubs: RubCounter; endsAt: number }
  | { step: 'taming'; petId: string; since: number };

interface TimingBar {
  root: HTMLDivElement;
  good: HTMLDivElement;
  perfect: HTMLDivElement;
  cursor: HTMLDivElement;
  zoneKey: string;
}

export class WildPetController {
  private readonly frames = new PetFrames();
  private readonly hearts: PetHearts;
  private readonly material: THREE.MeshBasicMaterial;
  private readonly pets = new Map<string, PetView>();
  /** Gone already, only still shrinking on screen. */
  private leaving: { v: PetView; left: number; w: number; h: number; s: number }[] = [];
  /** Local clock minus the server's, from the last message. */
  private clockOffset = 0;
  private session: Session | null = null;
  private approach: { petId: string; until: number } | null = null;
  private hovered: string | null = null;
  private bar: TimingBar | null = null;
  private hudJson = '';
  private sinceHud = HUD_MS;
  private disposed = false;
  /** Demo: the next time a free zone may get a new pet. */
  private demoNextSpawn = 0;
  private demoSeq = 0;

  constructor(private readonly o: WildPetControllerOptions) {
    this.material = new THREE.MeshBasicMaterial({ map: o.sheet, color: o.sheet ? 0xffffff : 0xb46936, alphaTest: 0.35, side: THREE.DoubleSide });
    o.light(this.material);
    this.hearts = new PetHearts(o.scene, o.unlit);
    if (!o.net) this.demoStart();
  }

  // ───────────── Server messages ─────────────

  private rebase(serverNow: unknown) {
    if (typeof serverNow === 'number' && Number.isFinite(serverNow)) this.clockOffset = performance.now() - serverNow;
  }

  private local(raw: WildPetState): WildPetState {
    return { ...raw, moveStartMs: raw.moveStartMs + this.clockOffset };
  }

  /** Everything there is in the field now. */
  applySync(fieldId: string, serverNow: unknown, list: unknown) {
    if (fieldId !== this.o.fieldId || !Array.isArray(list) || this.disposed) return;
    this.rebase(serverNow);
    const keep = new Set<string>();
    for (const raw of list) {
      const s = sanitizeWildPetState(raw);
      if (!s) continue;
      keep.add(s.id);
      this.upsert(this.local(s));
    }
    for (const id of [...this.pets.keys()]) if (!keep.has(id)) this.leave(id);
    this.checkSession();
  }

  /** One pet appeared, set off or was held or let go. */
  applyEvent(fieldId: string, serverNow: unknown, raw: unknown) {
    if (fieldId !== this.o.fieldId || this.disposed) return;
    const s = sanitizeWildPetState(raw);
    if (!s) return;
    this.rebase(serverNow);
    this.upsert(this.local(s));
    this.checkSession();
  }

  /** Someone tamed it: it leaves the field. */
  applyTamed(fieldId: string, petId: unknown, by: unknown) {
    if (fieldId !== this.o.fieldId || typeof petId !== 'string') return;
    const v = this.pets.get(petId);
    if (v && by !== this.o.net?.selfId) this.hearts.burst(v.x, this.o.ground(v.x, v.z) + petHeight(v.state.species), v.z, 3, 0.3);
    this.remove(petId);
    if (this.session?.petId === petId && by !== this.o.net?.selfId) this.end('다른 분이 이 동물을 데려갔어요.');
  }

  /** The pet this player tamed is stored (the page puts it in the profile). */
  applyTameOk(fieldId: string, wildId: unknown) {
    if (fieldId !== this.o.fieldId) return;
    if (this.session && (this.session.petId === wildId || this.session.step === 'taming')) this.end(null);
    if (typeof wildId === 'string') this.remove(wildId);
  }

  applyRefused(petId: unknown, reason: unknown) {
    if (!this.session || (typeof petId === 'string' && petId !== this.session.petId)) return;
    const text = (typeof reason === 'string' && REFUSALS[reason]) || '동물이 달아났어요.';
    this.end(text, false);
  }

  /** The session follows what the server says about its pet. */
  private checkSession() {
    const s = this.session;
    if (!s || !this.o.net) return;
    const v = this.pets.get(s.petId);
    if (!v) {
      if (s.step !== 'taming') this.end('동물이 어디론가 가 버렸어요.', false);
      return;
    }
    const by = v.state.heldBy;
    if (s.step === 'asking') {
      if (by === this.o.net.selfId) this.beginTiming(s.petId);
      else if (by !== null) this.end(REFUSALS.held, false);
      return;
    }
    if (s.step !== 'taming' && by !== this.o.net.selfId) this.end('동물이 달아났어요.', false);
  }

  // ───────────── Pets on screen ─────────────

  private upsert(state: WildPetState) {
    let v = this.pets.get(state.id);
    if (!v) {
      const mesh = new THREE.Mesh(this.frames.get(state.species, state.color, false, false), this.material);
      mesh.layers.enable(MIRROR_LAYER);
      mesh.userData.wildPetId = state.id;
      const shadow = new THREE.Mesh(this.o.shadowGeo, this.o.shadowMat);
      shadow.renderOrder = 1;
      this.o.scene.add(mesh, shadow);
      const tag = document.createElement('div');
      tag.className = 'pet-tag is-wild';
      tag.textContent = `야생 ${PET_SPECIES[state.species].name}`;
      tag.style.visibility = 'hidden';
      this.o.overlayEl.appendChild(tag);
      const at = sampleWildPetPosition(state, performance.now());
      v = { state, mesh, shadow, tag, x: at.x, z: at.z, lift: 0, bounce: 0, nextMoveAt: 0, leaveAt: Infinity };
      this.pets.set(state.id, v);
    }
    v.state = state;
  }

  /** It wandered off: out of the game at once, and off the screen a moment later. */
  private leave(id: string) {
    const v = this.pets.get(id);
    if (!v) return;
    this.remove(id);
    if (!v.mesh.visible) return;
    this.o.scene.add(v.mesh, v.shadow);
    this.leaving.push({ v, left: LEAVE_S, w: v.mesh.scale.x, h: v.mesh.scale.y, s: v.shadow.scale.x });
  }

  private updateLeaving(step: number) {
    if (!this.leaving.length) return;
    this.leaving = this.leaving.filter((l) => {
      l.left -= step;
      if (l.left <= 0) {
        this.o.scene.remove(l.v.mesh, l.v.shadow);
        return false;
      }
      const k = l.left / LEAVE_S;
      l.v.mesh.scale.set(l.w * k, l.h * k, 1);
      l.v.shadow.scale.set(l.s * k, 1, l.s * k * 0.5);
      return true;
    });
  }

  private remove(id: string) {
    const v = this.pets.get(id);
    if (!v) return;
    this.o.scene.remove(v.mesh, v.shadow);
    v.tag.remove();
    this.pets.delete(id);
    if (this.hovered === id) this.hovered = null;
    if (this.approach?.petId === id) this.approach = null;
  }

  /** The wild pet under the pointer, with its distance along the ray. */
  pick(raycaster: THREE.Raycaster): { petId: string; distance: number } | null {
    const targets = [...this.pets.values()].filter((v) => v.mesh.visible).map((v) => v.mesh);
    const hit = raycaster.intersectObjects(targets, false)[0];
    const id = hit?.object.userData.wildPetId;
    return typeof id === 'string' ? { petId: id, distance: hit.distance } : null;
  }

  setHover(petId: string | null) {
    this.hovered = petId;
  }

  // ───────────── Taming ─────────────

  isBusy() {
    return this.session !== null;
  }

  isPetting() {
    return this.session?.step === 'petting';
  }

  /** The timing bar is up: Z (or a tap on it) is the hit. */
  isTiming() {
    return this.session?.step === 'timing';
  }

  /** A pet in reach that nobody holds, nearest first. */
  private nearest(): PetView | null {
    const self = this.o.self();
    let best: PetView | null = null;
    let bestD = PET_TAME_REACH_WORLD;
    for (const v of this.pets.values()) {
      if (!v.mesh.visible || v.state.heldBy !== null) continue;
      const d = Math.hypot(v.x - self.x, v.z - self.z);
      if (d <= bestD) [best, bestD] = [v, d];
    }
    return best;
  }

  /**
   * Z: hits the timing bar, or starts on the nearest pet. True when the key was used. Someone who keeps a pet
   * already is never stopped by one in reach: their Z goes on to the trees (clicking the squirrel still says why).
   */
  trigger(): boolean {
    const s = this.session;
    if (s) {
      if (s.step === 'timing') this.hitTiming();
      return true;
    }
    if (this.o.hasPet()) return false;
    const v = this.nearest();
    if (!v) return false;
    this.begin(v);
    return true;
  }

  /**
   * The field's Z key, asked before the trees. While taming it only ever hits the timing bar and is used up (never
   * starts logging); otherwise it starts on a pet in reach unless the player is already logging. True when used.
   */
  pressZ(gathering: boolean): boolean {
    if (this.session) {
      if (this.session.step === 'timing') this.hitTiming();
      return true;
    }
    return !gathering && this.trigger();
  }

  /**
   * The pet was clicked: start, or walk up to it first. `beforeStart` runs only when one of those really happens
   * (so whatever the player was doing is given up then, not for a squirrel they may not take). True when it did.
   */
  want(petId: string, beforeStart?: () => void): boolean {
    const v = this.pets.get(petId);
    if (!v || this.session) return false;
    if (!this.allowed()) return false;
    if (v.state.heldBy !== null) {
      this.o.onNotice(REFUSALS.held);
      return false;
    }
    beforeStart?.();
    const self = this.o.self();
    const d = Math.hypot(v.x - self.x, v.z - self.z);
    if (d <= PET_TAME_REACH_WORLD) {
      this.begin(v);
      return true;
    }
    const k = (d - APPROACH_STOP_M) / d;
    this.o.walkTo(self.x + (v.x - self.x) * k, self.z + (v.z - self.z) * k);
    this.approach = { petId, until: performance.now() + APPROACH_MS };
    return true;
  }

  private allowed(): boolean {
    if (this.o.hasPet()) {
      this.o.onNotice(REFUSALS.has_pet);
      return false;
    }
    return this.o.mayTame();
  }

  private begin(v: PetView) {
    this.approach = null;
    if (!this.allowed()) return;
    if (v.state.heldBy !== null) return this.o.onNotice(REFUSALS.held);
    this.o.halt();
    this.o.face(v.x);
    if (this.o.net) {
      this.session = { step: 'asking', petId: v.state.id, since: performance.now() };
      this.o.net.sendHold(v.state.id);
    } else {
      this.demoHold(v);
      this.beginTiming(v.state.id);
    }
    this.sinceHud = HUD_MS;
  }

  private beginTiming(petId: string) {
    const now = performance.now();
    this.session = { step: 'timing', petId, heldAt: now, cycleStart: now + TIMING_LEAD_MS, center: rollGatherTargetCenter(), cursor: null, resolvedAt: null };
    this.sinceHud = HUD_MS;
  }

  /** Hits the timing bar; nothing outside it. */
  hitTiming() {
    const s = this.session;
    if (s?.step !== 'timing' || s.resolvedAt !== null) return;
    const now = performance.now();
    if (now < s.cycleStart) return;
    this.resolveTiming(Math.min(1, (now - s.cycleStart) / TIMING_WINDOW_MS));
  }

  private resolveTiming(cursor: number | null) {
    const s = this.session;
    if (s?.step !== 'timing') return;
    s.cursor = cursor;
    s.resolvedAt = performance.now();
    const { grade } = judgeGatherTiming(cursor, s.center, TIMING_LEVEL);
    if (grade === 'ok') {
      audioManager.playThud(0.6);
      this.end(cursor === null ? '동물이 기다리다 달아났어요.' : '동물이 놀라서 달아났어요.');
      return;
    }
    // Good or perfect: the camera comes close and the rubbing starts.
    const v = this.pets.get(s.petId);
    if (!v) return this.end('동물이 어디론가 가 버렸어요.');
    this.hearts.burst(v.x, this.o.ground(v.x, v.z) + petHeight(v.state.species), v.z, grade === 'perfect' ? 3 : 2, 0.3);
    this.session = { step: 'petting', petId: s.petId, heldAt: s.heldAt, strokes: 0, rubs: new RubCounter(), endsAt: performance.now() + PETTING_SEC * 1000 };
    const self = this.o.self();
    this.o.focusCamera({ x: (self.x + v.x) / 2, z: (self.z + v.z) / 2, dist: PET_CAMERA_DIST });
    this.hideBar();
    this.sinceHud = HUD_MS;
  }

  /** The pointer moved over the screen while rubbing. */
  rub(clientX: number, cssW: number) {
    const s = this.session;
    if (s?.step !== 'petting') return;
    if (!s.rubs.move(clientX, rubDistance(cssW))) return;
    s.strokes++;
    const v = this.pets.get(s.petId);
    if (v) {
      v.bounce = BOUNCE_S;
      this.hearts.burst(v.x, this.o.ground(v.x, v.z) + petHeight(v.state.species) * 0.95, v.z, 1, 0.3);
    }
    audioManager.playPetStroke(s.strokes, PET_STROKE_NEED);
    this.sinceHud = HUD_MS;
    if (s.strokes >= PET_STROKE_NEED) this.tame(s.petId, s.heldAt);
  }

  liftRub() {
    if (this.session?.step === 'petting') this.session.rubs.lift();
  }

  private tame(petId: string, heldAt: number) {
    const v = this.pets.get(petId);
    if (v) this.hearts.burst(v.x, this.o.ground(v.x, v.z) + petHeight(v.state.species), v.z, 5, 0.34);
    this.o.focusCamera(null);
    const net = this.o.net;
    if (net) {
      const session: Session = { step: 'taming', petId, since: performance.now() };
      this.session = session;
      // The server refuses a taming finished sooner than PET_TAME_MIN_HOLD_MS after the hold; very quick hands wait a moment.
      const wait = Math.max(0, heldAt + PET_TAME_MIN_HOLD_MS + 200 - performance.now());
      window.setTimeout(() => {
        if (this.session === session && !this.disposed) net.sendTame(petId);
      }, wait);
      this.sinceHud = HUD_MS;
      return;
    }
    const kind = v?.state;
    this.session = null;
    this.remove(petId);
    this.demoNextSpawn = Math.max(this.demoNextSpawn, performance.now() + this.o.cfg.respawnCheckSec * 1000);
    if (kind) this.o.onDemoTamed(kind.species, kind.color);
    this.sinceHud = HUD_MS;
  }

  /** Gives it up: walking, a ground click, Esc or the window losing focus. */
  cancel() {
    this.approach = null;
    if (!this.session || this.session.step === 'taming') return;
    this.end(null);
  }

  /** Every way out of a session ends here. `release` tells the server to let go of the pet. */
  private end(notice: string | null, release = true) {
    const s = this.session;
    this.session = null;
    this.hideBar();
    this.o.focusCamera(null);
    if (s && release && s.step !== 'taming') {
      if (this.o.net) this.o.net.sendRelease();
      else this.demoRelease(s.petId);
    }
    if (notice) this.o.onNotice(notice);
    this.sinceHud = HUD_MS;
  }

  // ───────────── Every frame ─────────────

  update(dt: number) {
    if (this.disposed) return;
    const now = performance.now();
    if (!this.o.net) this.demoTick(now);
    const step = Math.min(0.1, Math.max(0, dt));
    for (const v of this.pets.values()) {
      const at = sampleWildPetPosition(v.state, now);
      v.x = at.x;
      v.z = at.z;
      v.lift = at.moving ? Math.abs(Math.sin(at.hopPhase * Math.PI)) : 0;
      v.bounce = Math.max(0, v.bounce - step);
      const visible = this.o.onThisFloor(v.x, v.z);
      v.mesh.visible = visible;
      v.shadow.visible = visible;
      if (!visible) continue;
      const mine = this.session?.petId === v.state.id;
      const happy = mine && (this.session?.step === 'petting' || this.session?.step === 'taming');
      v.mesh.geometry = this.frames.get(v.state.species, v.state.color, happy, false);
      const y = this.o.ground(v.x, v.z);
      const jump = v.bounce > 0 ? Math.sin((1 - v.bounce / BOUNCE_S) * Math.PI) * 0.08 : 0;
      const h = petHeight(v.state.species);
      const squash = v.bounce > 0 ? Math.sin((1 - v.bounce / BOUNCE_S) * Math.PI) * 0.08 : 0;
      v.mesh.position.set(v.x, y + v.lift * HOP_HEIGHT + jump, v.z);
      v.mesh.scale.set(petWidth(v.state.species) * v.state.facing * (1 + squash), h * (1 - squash), 1);
      const s = petWidth(v.state.species) * 0.42 * (1 - v.lift * 0.35);
      v.shadow.position.set(v.x, y + 0.015, v.z + 0.02);
      v.shadow.scale.set(s, 1, s * 0.5);
    }
    this.updateLeaving(step);
    this.hearts.update(step);
    this.watchSession(now);
    this.sinceHud += step * 1000;
    if (this.sinceHud >= HUD_MS) {
      this.sinceHud = 0;
      this.pushHud(now);
    }
  }

  private watchSession(now: number) {
    const a = this.approach;
    if (a) {
      const v = this.pets.get(a.petId);
      const self = this.o.self();
      if (!v || now > a.until || v.state.heldBy !== null) this.approach = null;
      else if (Math.hypot(v.x - self.x, v.z - self.z) <= PET_TAME_REACH_WORLD) this.begin(v);
    }
    const s = this.session;
    if (!s) return;
    if ((s.step === 'asking' && now - s.since > ASK_MS) || (s.step === 'taming' && now - s.since > ASK_MS * 2)) {
      this.end('동물이 대답이 없어요. 다시 해 주세요.', s.step === 'asking');
      return;
    }
    if (s.step === 'timing' && s.resolvedAt === null && now >= s.cycleStart + TIMING_WINDOW_MS) this.resolveTiming(null);
    if (s.step === 'petting' && now >= s.endsAt) this.end('동물이 기다리다 달아났어요.');
    // Leaving the window ends it: nobody rubs what they do not see.
    if (s.step === 'petting' && (document.visibilityState === 'hidden' || !document.hasFocus())) this.end(null);
  }

  private pushHud(now: number) {
    const s = this.session;
    let petting: WildPetHud['petting'] = null;
    if (s?.step === 'petting') {
      const v = this.pets.get(s.petId);
      const name = v ? PET_SPECIES[v.state.species].name : '동물';
      petting = {
        name,
        strokes: Math.min(s.strokes, PET_STROKE_NEED),
        need: PET_STROKE_NEED,
        leftSec: Math.max(0, Math.ceil((s.endsAt - now) / 1000)),
        title: `야생 ${name} 길들이기`,
        hint: '동물 위에서 좌우로 문질러 주세요',
      };
    }
    const hud: WildPetHud = { prompt: !s && !this.o.hasPet() && this.nearest() !== null, busy: s !== null, petting };
    const json = JSON.stringify(hud);
    if (json === this.hudJson) return;
    this.hudJson = json;
    this.o.onHudChange(hud.prompt || hud.busy || hud.petting ? hud : null);
  }

  projectOverlay(project: ProjectFn, cssW: number, cssH: number) {
    const self = this.o.self();
    for (const v of this.pets.values()) {
      const busy = this.session?.petId === v.state.id;
      const show = v.mesh.visible && !busy && (this.hovered === v.state.id || Math.hypot(v.x - self.x, v.z - self.z) <= TAG_NEAR_M);
      const p = show ? project(v.x, this.o.ground(v.x, v.z) - 0.04, v.z, cssW, cssH) : null;
      v.tag.style.visibility = p ? 'visible' : 'hidden';
      if (!p) continue;
      v.tag.style.transform = `translate3d(${p.sx.toFixed(1)}px, ${p.sy.toFixed(1)}px, 0) translate(-50%, 2px)`;
      v.tag.style.zIndex = String(Math.round((1 - p.depth) * 1000));
    }
    this.updateBar(project, cssW, cssH);
  }

  // ───────────── Timing bar (like the gathering one) ─────────────

  private buildBar(): TimingBar {
    const root = document.createElement('div');
    root.style.cssText = 'position:absolute;left:0;top:0;padding:14px;pointer-events:auto;touch-action:none;cursor:pointer;visibility:hidden;will-change:transform;';
    const track = document.createElement('div');
    track.style.cssText = 'position:relative;width:168px;height:18px;background:var(--ui-text,#1E1E1E);border:2px solid var(--ui-panel-solid,#F4F1EA);box-shadow:0 0 0 2px var(--ui-text,#1E1E1E),0 4px 12px rgba(0,0,0,0.45);box-sizing:border-box;overflow:visible;';
    const zones = document.createElement('div');
    zones.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none;';
    const good = document.createElement('div');
    good.style.cssText = 'position:absolute;top:0;bottom:0;background:color-mix(in srgb, var(--ui-success,#3E7A55) 75%, #8FF0A4);';
    const perfect = document.createElement('div');
    perfect.style.cssText = 'position:absolute;top:0;bottom:0;background:linear-gradient(180deg, #FFE885 0%, var(--map-plot,#D9A514) 100%);box-shadow:inset 0 0 0 1px rgba(255,255,255,0.75);';
    const cursor = document.createElement('div');
    cursor.style.cssText = 'position:absolute;top:-5px;bottom:-5px;width:4px;margin-left:-2px;background:#FFFFFF;border:1px solid var(--ui-text,#1E1E1E);box-shadow:0 0 6px rgba(255,255,255,0.95);pointer-events:none;';
    zones.append(good, perfect);
    track.append(zones, cursor);
    root.appendChild(track);
    root.addEventListener('pointerdown', (ev) => {
      ev.stopPropagation();
      ev.preventDefault();
      this.hitTiming();
    });
    this.o.overlayEl.appendChild(root);
    return { root, good, perfect, cursor, zoneKey: '' };
  }

  private hideBar() {
    if (this.bar) this.bar.root.style.visibility = 'hidden';
  }

  private updateBar(project: ProjectFn, cssW: number, cssH: number) {
    const s = this.session;
    const v = s?.step === 'timing' ? this.pets.get(s.petId) : null;
    if (s?.step !== 'timing' || !v) return this.hideBar();
    const top = project(v.x, this.o.ground(v.x, v.z) + petHeight(v.state.species) + 0.25, v.z, cssW, cssH);
    if (!top) return this.hideBar();
    const bar = (this.bar ??= this.buildBar());
    const { perfectHalf, goodHalf } = gatherTimingZone(TIMING_LEVEL);
    const zoneKey = s.center.toFixed(3);
    if (zoneKey !== bar.zoneKey) {
      bar.zoneKey = zoneKey;
      const place = (el: HTMLDivElement, half: number) => {
        const lo = Math.max(0, s.center - half);
        const hi = Math.min(1, s.center + half);
        el.style.left = `${(lo * 100).toFixed(2)}%`;
        el.style.width = `${((hi - lo) * 100).toFixed(2)}%`;
      };
      place(bar.good, goodHalf);
      place(bar.perfect, perfectHalf);
    }
    const now = performance.now();
    const cursor = s.resolvedAt !== null ? (s.cursor ?? 1) : now < s.cycleStart ? 0 : Math.min(1, (now - s.cycleStart) / TIMING_WINDOW_MS);
    bar.cursor.style.left = `${(cursor * 100).toFixed(2)}%`;
    bar.root.style.visibility = 'visible';
    const sx = Math.max(104, Math.min(cssW - 104, top.sx));
    const sy = Math.max(76, Math.min(cssH - 96, top.sy - 16));
    bar.root.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
    bar.root.style.zIndex = String(Math.round((1 - top.depth) * 1000) + 700);
  }

  // ───────────── Demo: the same roaming without a server ─────────────

  /** The first pets, as the server places them (pickInitialWildPetZones): one is always on the arrival floor. */
  private demoStart() {
    for (const zone of pickInitialWildPetZones(this.o.cfg, this.o.isHomeZone, Math.random)) this.demoSpawn(zone);
    this.demoNextSpawn = performance.now() + this.o.cfg.respawnCheckSec * 1000;
  }

  private demoSpawn(zone: WildPetZoneDef) {
    const species = zone.species[Math.floor(Math.random() * zone.species.length)] ?? 'squirrel';
    const at = pickPointInZone(zone, Math.random, WILD_PET_PICK_MARGIN);
    const now = performance.now();
    const id = `demo-${++this.demoSeq}`;
    this.upsert({
      id, species, color: pickPetColor(species, Math.random), zoneId: zone.id,
      fromX: at.x, fromZ: at.z, toX: at.x, toZ: at.z, moveStartMs: now, moveDurationMs: 0, facing: Math.random() < 0.5 ? 1 : -1, heldBy: null,
    });
    const v = this.pets.get(id);
    if (!v) return;
    v.nextMoveAt = now + wildPetRestMs(Math.random);
    v.leaveAt = now + wildPetStayMs(this.o.cfg, Math.random);
  }

  /** The same steps, leaving and respawns as the server's tick (pickWildPetWaypoint, pickRespawnZone). */
  private demoTick(now: number) {
    for (const v of this.pets.values()) {
      const s = v.state;
      if (s.heldBy !== null) continue;
      if (now >= v.leaveAt) {
        this.leave(s.id);
        continue;
      }
      if (now < v.nextMoveAt) continue;
      const zone = this.o.cfg.zones.find((z) => z.id === s.zoneId);
      if (!zone) continue;
      const to = pickWildPetWaypoint(zone, { x: s.toX, z: s.toZ }, Math.random);
      if (!to) {
        v.nextMoveAt = now + wildPetRestMs(Math.random);
        continue;
      }
      const dist = Math.hypot(to.x - s.toX, to.z - s.toZ);
      const ms = Math.round((dist / PET_SPECIES[s.species].roamSpeed) * 1000);
      const facing = to.x > s.toX + 0.05 ? 1 : to.x < s.toX - 0.05 ? -1 : s.facing;
      v.state = { ...s, fromX: s.toX, fromZ: s.toZ, toX: to.x, toZ: to.z, moveStartMs: now, moveDurationMs: ms, facing };
      v.nextMoveAt = now + ms + wildPetRestMs(Math.random);
    }
    if (now < this.demoNextSpawn) return;
    this.demoNextSpawn = now + this.o.cfg.respawnCheckSec * 1000;
    const used = new Map<string, number>();
    for (const v of this.pets.values()) used.set(v.state.zoneId, (used.get(v.state.zoneId) ?? 0) + 1);
    const zone = pickRespawnZone(this.o.cfg, (id) => used.get(id) ?? 0, this.pets.size, Math.random);
    if (zone) this.demoSpawn(zone);
  }

  private demoHold(v: PetView) {
    const now = performance.now();
    const at = sampleWildPetPosition(v.state, now);
    v.state = { ...v.state, fromX: at.x, fromZ: at.z, toX: at.x, toZ: at.z, moveStartMs: now, moveDurationMs: 0, heldBy: 'self' };
  }

  private demoRelease(petId: string) {
    const v = this.pets.get(petId);
    if (!v) return;
    v.state = { ...v.state, heldBy: null };
    v.nextMoveAt = performance.now() + DEMO_RELEASE_REST_MS;
    v.leaveAt = Math.max(v.leaveAt, performance.now() + WILD_PET_LEAVE_GRACE_MS);
  }

  dispose() {
    if (this.session && this.session.step !== 'taming') this.end(null);
    this.disposed = true;
    for (const id of [...this.pets.keys()]) this.remove(id);
    this.updateLeaving(LEAVE_S);
    this.bar?.root.remove();
    this.bar = null;
    this.hearts.dispose();
    this.material.dispose();
    this.frames.dispose();
    this.o.onHudChange(null);
  }
}

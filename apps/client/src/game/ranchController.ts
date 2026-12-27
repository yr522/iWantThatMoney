/**
 * The shared ranch in the field (docs/35-ranch-design.md): animals, troughs, sacks and everything a player does there.
 * Owned by Field25DScene. What the ranch is like comes from the `RanchMirror`; this class draws it, finds out what Z
 * would do and carries it out. It disposes everything it creates.
 */
import * as THREE from 'three';
import {
  LIFE_MATERIALS, RANCH_AREA, RANCH_CARRY_SHOWN_MS, RANCH_DEATH_MS, RANCH_FEEDS, RANCH_FEED_IDS, RANCH_GATHER_COOLDOWN_MS, RANCH_HAPPY_EFFECT_MS, RANCH_HARVESTS,
  RANCH_PET_HOLD_MS, RANCH_PET_STROKES, RANCH_REACH, RANCH_SACK_PORTIONS, RANCH_SPECIES, RANCH_SPECIES_IDS, inRanchPen, ranchBubble, ranchCapacity,
  ranchCare, ranchEaters, ranchGrowth, ranchHarvestsLeft, ranchHoldMs, ranchMood, ranchReady, ranchRoll, ranchStage, ranchStageScale, ranchWhere, troughOutlook,
  type RanchAnimal, type RanchFeedId, type RanchHold, type RanchMessage, type RanchPose, type RanchSpeciesId, type RanchStage, type RanchWorld,
} from '@moratorium/shared';
import { withParticle } from '../korean';
import { audioManager } from './audioManager';
import type { FieldShadows, ShadowGround } from './fieldShadows';
import { MIRROR_LAYER } from './planarMirror';
import { POSE_COLS, RanchFrames, RanchMarks, animalHeight, animalWidth, coatOf, spriteDefFor, type RanchMark } from './ranchSprites';
import type { RanchDeed, RanchHost, RanchHudSnapshot, RanchMineState, RanchPetting } from './ranchTypes';

/** Animals are placed this often and glide in between. */
const STEP_MS = 100;
const HUD_MS = 250;
/** Other people's names show up only this close, so sixty of them do not cover the pasture. */
/** Only the closest few are named, or a herd at the trough disappears behind its names. */
const NAME_NEAR_M = 5;
const NAMES_NEAR = 4;
const MARK_M = 0.72;
/** Farther than this in one step is no walk: it was called over. */
const JUMP_M = 1.6;
const FADE_S = 0.7;
const TOAST_MS = 3200;
/** How far the camera comes in for a pat, in metres. */
const PET_CAMERA_DIST = 5.6;
/** A turn back shorter than this many pixels is a wobble of the hand, not a new rub. */
const RUB_WOBBLE_PX = 6;
const BOUNCE_S = 0.32;
/** A happy animal sends up a little heart this often. */
const HAPPY_HEART_S = 0.85;

/** Pixels the pointer must travel one way before turning back counts as a rub. */
export const rubDistance = (cssW: number) => Math.max(24, Math.min(52, cssW * 0.035));

/** Counts rubs from pointer positions along the screen: one way far enough, then back. */
export class RubCounter {
  private lastX: number | null = null;
  private dir = 0;
  private run = 0;
  private back = 0;

  /** True when this move finished one rub. */
  move(x: number, need: number): boolean {
    const last = this.lastX;
    this.lastX = x;
    if (last === null || x === last) return false;
    const d = Math.sign(x - last);
    const step = Math.abs(x - last);
    if (this.dir === 0 || d === this.dir) {
      this.dir = d;
      this.run += step + this.back;
      this.back = 0;
      return false;
    }
    this.back += step;
    if (this.back < RUB_WOBBLE_PX) return false;
    const counted = this.run >= need;
    this.dir = d;
    this.run = this.back;
    this.back = 0;
    return counted;
  }

  /** The finger was lifted: the next touch starts fresh. */
  lift() {
    this.lastX = null;
    this.dir = 0;
    this.run = 0;
    this.back = 0;
  }
}

export interface RanchCameraFocus {
  x: number;
  z: number;
  dist: number;
}

export interface RanchTrough {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  /** Absent when it could not be loaded. */
  pictures: Record<'empty' | 'half' | 'full', THREE.Texture | null>;
}

export interface RanchPerson {
  x: number;
  z: number;
  groundY: number;
  facing: 1 | -1;
  height: number;
}

export interface RanchControllerOptions {
  scene: THREE.Scene;
  overlayEl: HTMLElement;
  unitPlane: THREE.PlaneGeometry;
  shadows: FieldShadows | null;
  sheets: Record<RanchSpeciesId, THREE.Texture | null>;
  babySheets: Record<RanchSpeciesId, THREE.Texture | null>;
  /** The milk cans of the dairy bench, to click. */
  dairy: THREE.Mesh | null;
  sacks: Record<RanchFeedId, THREE.Texture | null>;
  troughs: Partial<Record<RanchFeedId, RanchTrough>>;
  /** The heaps at the barn, to click. */
  piles: Partial<Record<RanchFeedId, THREE.Mesh>>;
  host: RanchHost;
  ground: (x: number, z: number) => ShadowGround;
  person: (id: string) => RanchPerson | null;
  walkTo: (x: number, z: number) => void;
  /** Stands still, on this page and for everybody else. */
  halt: () => void;
  face: (x: number) => void;
  onNotice: (text: string) => void;
  /** Lights new materials like everything else in the field. */
  onNewMaterial: () => void;
  /** Keeps a material in its own colours, whatever the light. */
  unlit: (mat: THREE.MeshBasicMaterial) => void;
  openKeeper: () => void;
  /** Brings the camera in on a point and holds it there; null gives it back to the player. */
  focusCamera: (focus: RanchCameraFocus | null) => void;
}

type ProjectFn = (x: number, y: number, z: number, cssW: number, cssH: number) => { sx: number; sy: number; depth: number } | null;

interface AnimalView {
  id: string;
  species: RanchSpeciesId;
  stage: RanchStage;
  coat: number;
  mesh: THREE.Mesh;
  shadow: THREE.Mesh | null;
  mark: THREE.Mesh;
  markKind: RanchMark | null;
  x: number;
  z: number;
  from: { x: number; z: number };
  to: { x: number; z: number };
  /** Share of the current step that has passed. */
  t: number;
  pose: RanchPose;
  facing: 1 | -1;
  walked: number;
  seed: number;
  /** Seconds since it left; counts up once it is gone. */
  leaving: number | null;
  tag: HTMLDivElement | null;
  tagText: string;
  /** Looks happy until then (performance.now()). */
  happyUntil: number;
  /** Seconds left of the little jump a rub gives. */
  bounce: number;
  /** Seconds until the next heart of a happy animal. */
  nextHeart: number;
}

interface Petting {
  animalId: string;
  wished: boolean;
  strokes: number;
  rubs: RubCounter;
  endsAt: number;
}

interface Doing {
  kind: 'harvest' | 'care' | 'pet';
  animalId: string;
  care?: 'wash' | 'pet';
  endsAt: number;
}

interface Floater {
  mesh: THREE.Mesh;
  age: number;
  life: number;
  size: number;
  vx: number;
  vy: number;
  sway: number;
}

const keyOf = (d: RanchDeed | null) => (d ? ('animalId' in d ? `${d.kind}/${d.animalId}` : 'feed' in d ? `${d.kind}/${d.feed}` : d.kind) : '');
/** A pat, wished for or not: the rubbing game rather than a bar. */
const isPat = (h: Pick<RanchHold, 'act' | 'care'>) => ranchHoldMs(h) === RANCH_PET_HOLD_MS;
const secs = (ms: number) => Math.max(0, Math.ceil(ms / 1000));
const dist = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

export class RanchController {
  private readonly o: RanchControllerOptions;
  private readonly frames = new RanchFrames();
  private readonly marks = new RanchMarks();
  private readonly markMat: THREE.MeshBasicMaterial;
  private readonly coatMats = new Map<RanchSpeciesId, THREE.MeshBasicMaterial>();
  private readonly babyMats = new Map<RanchSpeciesId, THREE.MeshBasicMaterial>();
  private readonly sackMats = new Map<RanchFeedId, THREE.MeshBasicMaterial>();
  private readonly ringGeo = new THREE.RingGeometry(0.86, 1, 40);
  private readonly ringMat: THREE.MeshBasicMaterial;
  private readonly ring: THREE.Mesh;
  private readonly animals = new Map<string, AnimalView>();
  private readonly sackMeshes = new Map<string, THREE.Mesh>();
  private readonly floaters: Floater[] = [];
  private readonly holdEls = new Map<string, HTMLDivElement>();
  private readonly signs = new Map<RanchFeedId | 'storage', HTMLDivElement>();
  private readonly unlisten: () => void;

  private self = { x: 0, z: 0 };
  private time = 0;
  private sinceStep = STEP_MS;
  private sinceHud = HUD_MS;
  private world: RanchWorld;
  private deed: RanchDeed | null = null;
  /** What was clicked: done as soon as it is in reach. */
  private wanted: RanchDeed | null = null;
  private wantedAt = { x: 0, z: 0 };
  private sinceWalk = 0;
  private doing: Doing | null = null;
  private petting: Petting | null = null;
  /** An answer of the server is on its way. */
  private busy = false;
  private gatherAt = -Infinity;
  private recent: { id: number; text: string; until: number } | null = null;
  private toastId = 0;
  private hudJson = '';
  private disposed = false;

  constructor(opts: RanchControllerOptions) {
    this.o = opts;
    this.world = opts.host.mirror.world();
    const picture = (map: THREE.Texture | null) => new THREE.MeshBasicMaterial({ map, color: map ? 0xffffff : 0xd8c6a8, alphaTest: 0.35, side: THREE.DoubleSide });
    for (const s of RANCH_SPECIES_IDS) {
      this.coatMats.set(s, picture(opts.sheets[s]));
      this.babyMats.set(s, picture(opts.babySheets[s]));
    }
    for (const f of RANCH_FEED_IDS) this.sackMats.set(f, picture(opts.sacks[f]));
    // Marks are read like signs: always in full colour and never hidden behind a neighbour.
    this.markMat = new THREE.MeshBasicMaterial({ map: this.marks.texture, transparent: true, alphaTest: 0.05, depthTest: false, depthWrite: false, fog: false, side: THREE.DoubleSide, forceSinglePass: true });
    this.ringGeo.rotateX(-Math.PI / 2);
    this.ringMat = new THREE.MeshBasicMaterial({ color: 0xfff2a8, transparent: true, opacity: 0.85, depthWrite: false });
    this.ring = new THREE.Mesh(this.ringGeo, this.ringMat);
    this.ring.visible = false;
    opts.scene.add(this.ring);
    opts.unlit(this.markMat);
    opts.unlit(this.ringMat);
    opts.onNewMaterial();
    this.unlisten = opts.host.mirror.listen((m) => this.onMessage(m));
    window.addEventListener('blur', this.onAway);
    document.addEventListener('visibilitychange', this.onAway);
  }

  /** Leaving the window ends a pat: nobody can rub what they do not see. */
  private readonly onAway = () => {
    if (this.petting && (document.visibilityState === 'hidden' || !document.hasFocus())) this.cancel();
  };

  // ───────────── What the ranch tells ─────────────

  private onMessage(m: RanchMessage) {
    if (m.type === 'ranch_anchor' && m.gathered) {
      for (const id of Object.keys(m.anchors)) this.burst(id, 'spark', 3);
    } else if (m.type === 'ranch_refused') {
      if (m.what === 'gather') this.gatherAt = -Infinity;
      if (m.what === 'hold') this.endDoing();
      this.toast(m.message);
    } else if (m.type === 'ranch_hold' && m.hold.by !== this.o.host.selfId && m.hold.until > this.o.host.mirror.now() && this.doing?.animalId === m.hold.animalId) {
      // Somebody came with a wish or a harvest and took over the animal.
      if (this.petting) this.toast('다른 분이 이 동물을 돌보러 왔어요.');
      this.endDoing();
    } else if (m.type === 'ranch_change') {
      // Cared for by anybody: it looks happy on every page.
      const before = new Map(this.world.animals.map((a) => [a.id, a]));
      for (const a of m.animals) {
        const was = before.get(a.id);
        if (was && was.harvests === a.harvests && ranchCare(a) > ranchCare(was)) this.cheer(a.id);
      }
    }
  }

  private cheer(id: string) {
    const v = this.animals.get(id);
    if (!v) return;
    v.happyUntil = performance.now() + RANCH_HAPPY_EFFECT_MS;
    v.nextHeart = 0;
  }

  // ───────────── Input ─────────────

  /** Z, or the button on the screen. */
  trigger() {
    if (this.doing || this.busy || !this.deed || !this.inReach(this.deed)) return;
    this.wanted = null;
    this.perform(this.deed);
  }

  /** The gather button. */
  gather() {
    if (!this.o.host.mayAct()) return;
    if (!inRanchPen(RANCH_AREA, this.self)) return this.toast('울타리 안에서만 부를 수 있어요.');
    if (!this.world.animals.some((a) => this.isMine(a))) return this.toast('부를 동물이 없어요.');
    if (this.o.host.mirror.now() - this.gatherAt < RANCH_GATHER_COOLDOWN_MS) return;
    this.gatherAt = this.o.host.mirror.now();
    audioManager.playMagic();
    this.o.host.backend.ask({ type: 'ranch_gather' });
  }

  dropSack() {
    this.o.host.backend.ask({ type: 'ranch_sack', feed: null });
  }

  takeSack(feed: RanchFeedId) {
    this.wanted = null;
    this.perform({ kind: 'sack', feed });
  }

  /** Walks to something and does it on arrival. */
  want(deed: RanchDeed) {
    this.stopDoing();
    if (this.inReach(deed)) {
      this.wanted = null;
      this.perform(deed);
      return;
    }
    this.wanted = deed;
    this.walkThere();
  }

  /** The player moves on: whatever was started or walked to is dropped. */
  cancel() {
    this.wanted = null;
    this.stopDoing();
  }

  private stopDoing() {
    if (!this.doing) return;
    this.endDoing();
    this.o.host.backend.ask({ type: 'ranch_hold', animalId: null });
  }

  /** Whatever was being done is over; a pat gives the camera back. Every way out of a pat ends here. */
  private endDoing() {
    this.doing = null;
    if (!this.petting) return;
    this.petting = null;
    this.o.focusCamera(null);
    this.sinceHud = HUD_MS;
  }

  /** The pointer moved over the screen during a pat. `cssW` is the width of the game. */
  rub(clientX: number, cssW: number) {
    const p = this.petting;
    if (!p) return;
    if (!p.rubs.move(clientX, rubDistance(cssW))) return;
    p.strokes++;
    const v = this.animals.get(p.animalId);
    if (v) {
      v.bounce = BOUNCE_S;
      this.burst(v.id, 'heart', 1, 0.34);
    }
    audioManager.playPetStroke(p.strokes, RANCH_PET_STROKES);
    this.sinceHud = HUD_MS;
    if (p.strokes >= RANCH_PET_STROKES) void this.petted(p);
  }

  /** The finger or button was lifted. */
  liftRub() {
    this.petting?.rubs.lift();
  }

  /** All rubs done: a wish counts as care, a pat for its own sake just lets go. */
  private async petted(p: Petting) {
    const id = p.animalId;
    const name = this.world.animals.find((a) => a.id === id)?.name ?? '';
    this.endDoing();
    if (!p.wished) {
      this.o.host.backend.ask({ type: 'ranch_hold', animalId: null });
      return;
    }
    const done = await this.send(() => this.o.host.backend.act('care', { animalId: id }));
    // Refused: the server keeps nothing for it, so the animal must not stay held.
    if (!done) return this.letGoAfterRefusal();
    this.cheer(id);
    this.burst(id, 'heart', 6);
    audioManager.playHeal();
    this.toast(`${withParticle(name, '을')} 쓰다듬어 줬어요.`);
  }

  /** The animal, trough or sack heap under the pointer. */
  pick(raycaster: THREE.Raycaster): { deed: RanchDeed; distance: number } | null {
    const targets: THREE.Object3D[] = [];
    for (const v of this.animals.values()) if (v.leaving === null) targets.push(v.mesh);
    for (const f of RANCH_FEED_IDS) {
      const [trough, pile] = [this.o.troughs[f]?.mesh, this.o.piles[f]];
      if (trough) targets.push(trough);
      if (pile) targets.push(pile);
    }
    if (this.o.dairy) targets.push(this.o.dairy);
    const hit = raycaster.intersectObjects(targets, false)[0];
    if (!hit) return null;
    if (hit.object === this.o.dairy) return { deed: { kind: 'dairy' }, distance: hit.distance };
    for (const f of RANCH_FEED_IDS) {
      if (hit.object === this.o.troughs[f]?.mesh) return { deed: { kind: 'pour', feed: f }, distance: hit.distance };
      if (hit.object === this.o.piles[f]) return { deed: { kind: 'sack', feed: f }, distance: hit.distance };
    }
    const id = [...this.animals.values()].find((v) => v.mesh === hit.object)?.id;
    const a = this.world.animals.find((o) => o.id === id);
    return a ? { deed: { kind: this.bestFor(a), animalId: a.id }, distance: hit.distance } : null;
  }

  // ───────────── What can be done ─────────────

  private isMine(a: RanchAnimal) {
    return a.ownerId === this.o.host.selfId;
  }

  /** Somebody else is busy with it. A pat for its own sake gives way to anything but another pat. */
  private heldByOther(id: string, act: RanchHold['act'] = 'care'): RanchHold | null {
    const { mirror, selfId } = this.o.host;
    const h = mirror.holds.get(id);
    return h && h.by !== selfId && h.until > mirror.now() && (h.act !== 'pet' || act === 'pet') ? h : null;
  }

  private bestFor(a: RanchAnimal): 'harvest' | 'care' | 'pet' {
    const at = this.o.host.mirror.at();
    return this.isMine(a) && ranchReady(a, at) ? 'harvest' : ranchBubble(a, at) ? 'care' : 'pet';
  }

  private spotOf(deed: RanchDeed): { x: number; z: number } | null {
    if ('animalId' in deed) return this.animals.get(deed.animalId) ?? null;
    if (deed.kind === 'pour') return RANCH_AREA.troughs[deed.feed];
    return deed.kind === 'sack' ? RANCH_AREA.storage : deed.kind === 'dairy' ? RANCH_AREA.dairy : RANCH_AREA.keeper;
  }

  private inReach(deed: RanchDeed): boolean {
    const spot = this.spotOf(deed);
    const reach = 'animalId' in deed ? RANCH_REACH.animal
      : deed.kind === 'pour' ? RANCH_REACH.trough : deed.kind === 'sack' ? RANCH_REACH.storage : deed.kind === 'dairy' ? RANCH_REACH.dairy : RANCH_REACH.keeper;
    return spot !== null && dist(this.self, spot) <= reach;
  }

  private walkThere() {
    const spot = this.wanted && this.spotOf(this.wanted);
    if (!spot) return void (this.wanted = null);
    this.sinceWalk = 0;
    this.wantedAt = { x: spot.x, z: spot.z };
    const kind = this.wanted!.kind;
    if (kind === 'pour') this.o.walkTo(spot.x + Math.sign(this.self.x - spot.x || 1) * 1.2, spot.z + 2.4);
    else if (kind === 'sack') this.o.walkTo(spot.x, spot.z + 1);
    else if (kind === 'keeper') this.o.walkTo(spot.x + 1.2, spot.z + 1);
    else if (kind === 'dairy') this.o.walkTo(spot.x, spot.z + 1.4);
    else this.o.walkTo(spot.x + Math.sign(this.self.x - spot.x || 1) * 1.2, spot.z + 0.2);
  }

  /** Own harvest, then pouring, then wishes, then what stands around, then a pat for its own sake (§3-10). */
  private findDeed(): RanchDeed | null {
    const { mirror, selfId } = this.o.host;
    const at = mirror.at();
    const near = this.world.animals
      .map((a) => ({ a, d: this.animals.has(a.id) ? dist(this.self, this.animals.get(a.id)!) : Infinity }))
      .filter(({ a, d }) => d <= RANCH_REACH.animal && !this.heldByOther(a.id))
      .sort((p, q) => p.d - q.d);
    const ready = near.find(({ a }) => this.isMine(a) && ranchReady(a, at));
    if (ready) return { kind: 'harvest', animalId: ready.a.id };
    const sack = mirror.sacks.get(selfId);
    if (sack && this.inReach({ kind: 'pour', feed: sack.feed })) return { kind: 'pour', feed: sack.feed };
    const wish = near.find(({ a }) => ranchBubble(a, at));
    if (wish) return { kind: 'care', animalId: wish.a.id };
    if (!sack && this.inReach({ kind: 'sack', feed: 'hay' })) return { kind: 'sack', feed: this.neededFeed() };
    if (this.inReach({ kind: 'keeper' })) return { kind: 'keeper' };
    if (this.inReach({ kind: 'dairy' })) return { kind: 'dairy' };
    // A pat needs somebody close by, not just within arm's length, so Z does not change its mind while walking past.
    return near[0] && near[0].d < RANCH_REACH.animal * 0.8 ? { kind: 'pet', animalId: near[0].a.id } : null;
  }

  /** The feed that runs out first; sacks already on their way count as brought. */
  private neededFeed(): RanchFeedId {
    const at = this.o.host.mirror.at();
    const worth = (f: RanchFeedId) => {
      const t = troughOutlook(this.world, f, at);
      if (!t.eaters) return Infinity;
      const brought = this.carried(f) * RANCH_SACK_PORTIONS;
      return t.missing > brought ? (t.shortInMs ?? 0) : 1e6 + (t.food + brought) / t.capacity;
    };
    return worth('veggies') < worth('hay') ? 'veggies' : 'hay';
  }

  private carried(feed: RanchFeedId): number {
    const { mirror } = this.o.host;
    let n = 0;
    for (const s of mirror.sacks.values()) if (s.feed === feed && mirror.now() - s.at < RANCH_CARRY_SHOWN_MS) n++;
    return n;
  }

  private label(deed: RanchDeed | null): string {
    if (!deed) return '';
    if (deed.kind === 'pour') return `${RANCH_FEEDS[deed.feed].name} 붓기`;
    if (deed.kind === 'sack') return `${RANCH_FEEDS[deed.feed].name} 자루 들기`;
    if (deed.kind === 'keeper') return '하루와 이야기하기';
    if (deed.kind === 'dairy') return '치즈·버터 만들기';
    const a = this.world.animals.find((o) => o.id === deed.animalId);
    if (!a) return '';
    if (deed.kind === 'harvest') return `${a.name} ${LIFE_MATERIALS[RANCH_SPECIES[a.species].product].name} 수확`;
    const wash = deed.kind === 'care' && ranchBubble(a, this.o.host.mirror.at())?.kind === 'wash';
    return `${a.name} ${wash ? '씻겨 주기' : '쓰다듬기'}`;
  }

  // ───────────── Doing it ─────────────

  private perform(deed: RanchDeed) {
    const { host } = this.o;
    if (deed.kind === 'keeper' || deed.kind === 'dairy') {
      this.o.halt();
      this.o.face(RANCH_AREA[deed.kind].x);
      if (deed.kind === 'keeper') this.o.openKeeper();
      else host.openDairy();
      return;
    }
    if (this.busy || !host.mayAct()) return;
    if (deed.kind === 'sack') {
      host.backend.ask({ type: 'ranch_sack', feed: deed.feed });
      audioManager.play('harvest');
      return;
    }
    if (deed.kind === 'pour') return void this.pour(deed.feed);
    const a = this.world.animals.find((o) => o.id === deed.animalId);
    const view = this.animals.get(deed.animalId);
    if (!a || !view) return;
    const kind = this.bestFor(a);
    if (this.heldByOther(a.id, kind)) return this.toast('다른 분이 돌보고 있어요.');
    this.o.halt();
    this.o.face(view.x);
    const wish = kind === 'care' ? ranchBubble(a, host.mirror.at())?.kind : undefined;
    const ms = ranchHoldMs({ act: kind, care: wish });
    this.doing = { kind, animalId: a.id, care: wish, endsAt: performance.now() + ms };
    host.backend.ask({ type: 'ranch_hold', animalId: a.id, act: kind });
    if (!isPat({ act: kind, care: wish })) return;
    // The camera comes in between the two, and the screen is rubbed instead of waiting for a bar.
    this.petting = { animalId: a.id, wished: kind === 'care', strokes: 0, rubs: new RubCounter(), endsAt: performance.now() + ms };
    this.o.focusCamera({ x: (this.self.x + view.x) / 2, z: (this.self.z + view.z) / 2, dist: PET_CAMERA_DIST });
    this.sinceHud = HUD_MS;
  }

  private async pour(feed: RanchFeedId) {
    const sack = this.o.host.mirror.sacks.get(this.o.host.selfId);
    if (sack?.feed !== feed) {
      const { name } = RANCH_FEEDS[feed];
      return this.toast(sack ? `이 통에는 ${withParticle(name, '을')} 부어야 해요.` : `창고에서 ${name} 자루를 들고 와 주세요.`);
    }
    if (this.world.food[feed] >= ranchCapacity(this.world, feed) && !ranchEaters(this.world, feed).some((a) => a.fullUntil <= this.o.host.mirror.at())) {
      return this.toast('먹이통이 가득 찼어요.');
    }
    this.o.halt();
    this.o.face(RANCH_AREA.troughs[feed].x);
    const done = await this.send(() => this.o.host.backend.act('feed', { feed }));
    if (!done) return;
    audioManager.play('feed');
    const spot = RANCH_AREA.troughs[feed];
    for (let i = 0; i < 5; i++) this.float('spark', spot.x + (Math.random() - 0.5) * 4, 1.8, spot.z + 0.2, 0.4);
    this.toast(`${RANCH_FEEDS[feed].name} ${done.added ?? 0}인분을 부었어요.${done.left ? ` 자루에 ${done.left}인분 남았어요.` : ''}`);
  }

  private async finish(d: Doing) {
    const { backend } = this.o.host;
    const a = this.world.animals.find((o) => o.id === d.animalId);
    if (!a || d.kind === 'pet') return;
    const done = await this.send(() => backend.act(d.kind as 'care' | 'harvest', { animalId: a.id }));
    if (!done) return this.letGoAfterRefusal();
    if (d.kind === 'care') {
      this.cheer(a.id);
      this.burst(a.id, 'bubble', 6);
      audioManager.playHeal();
      this.toast(`${withParticle(a.name, '을')} 깨끗이 씻겨 줬어요.`);
      return;
    }
    const h = done.harvest;
    if (!h) return;
    this.burst(a.id, a.species, 1);
    this.burst(a.id, 'spark', 4);
    audioManager.playCoin();
    const product = LIFE_MATERIALS[RANCH_SPECIES[a.species].product].name;
    const helped = h.helpers.length ? ` 이웃의 도움으로 +${h.fromCare}개 (${h.helpers.join(', ')})` : h.fromCare ? ` 돌봐 준 덕분에 +${h.fromCare}개` : '';
    this.toast(`${product} ${h.amount}개를 얻었어요.${helped}`);
    if (h.retired) this.o.onNotice(`${withParticle(a.name, '이')} ${RANCH_HARVESTS}번의 수확을 마치고 은퇴했어요. 그동안 고마웠어!`);
  }

  /** A care or harvest the server refused: let the animal go now instead of when the hold runs out. */
  private letGoAfterRefusal() {
    if (this.disposed || this.doing) return;
    this.o.host.backend.ask({ type: 'ranch_hold', animalId: null });
  }

  private async send<T>(run: () => Promise<T>): Promise<T | null> {
    this.busy = true;
    try {
      const r = await run();
      return this.disposed ? null : r;
    } catch (err) {
      if (!this.disposed) this.toast(err instanceof Error && err.message ? err.message : '지금은 할 수 없어요. 잠시 뒤에 다시 해 주세요.');
      return null;
    } finally {
      this.busy = false;
    }
  }

  private toast(text: string) {
    this.recent = { id: ++this.toastId, text, until: performance.now() + TOAST_MS };
    this.sinceHud = HUD_MS;
  }

  // ───────────── Every frame ─────────────

  update(dt: number, self: { x: number; z: number }) {
    this.time += dt;
    this.self = { x: self.x, z: self.z };
    this.sinceStep += dt * 1000;
    this.sinceHud += dt * 1000;
    if (this.sinceStep >= STEP_MS) {
      this.sinceStep %= STEP_MS;
      this.step();
    }
    const glide = Math.min(1, this.sinceStep / STEP_MS);
    for (const v of this.animals.values()) this.show(v, glide, dt);
    this.showSacks();
    this.moveFloaters(dt);
    if (this.wanted) {
      this.sinceWalk += dt;
      if (this.inReach(this.wanted)) {
        const deed = this.wanted;
        this.wanted = null;
        this.perform(deed);
      } else {
        const spot = this.spotOf(this.wanted);
        // It wandered off meanwhile.
        if (!spot) this.wanted = null;
        else if (this.sinceWalk > 0.5 && dist(spot, this.wantedAt) > 0.7) this.walkThere();
      }
    }
    if (this.doing && performance.now() >= this.doing.endsAt) {
      const d = this.doing;
      if (this.petting) {
        this.toast('조금 더 부드럽게 좌우로 쓰다듬어 주세요.');
        this.stopDoing();
      } else {
        this.doing = null;
        void this.finish(d);
      }
    }
    this.showRing();
    if (this.sinceHud >= HUD_MS) {
      this.sinceHud = 0;
      this.showTroughs();
      this.tellHud();
    }
  }

  private step() {
    const { mirror } = this.o.host;
    this.world = mirror.world();
    const at = mirror.at();
    const here = new Set<string>();
    for (const a of this.world.animals) {
      here.add(a.id);
      let v = this.animals.get(a.id);
      const goal = ranchWhere(RANCH_AREA, a, at + (this.world.pausedAt === null ? STEP_MS : 0));
      if (!v) {
        v = this.addAnimal(a, goal);
        this.animals.set(a.id, v);
      }
      const jumped = dist(v, goal) > JUMP_M;
      // At once, so nothing below still measures from where it was.
      if (jumped) [v.x, v.z] = [goal.x, goal.z];
      v.from = { x: v.x, z: v.z };
      v.to = { x: goal.x, z: goal.z };
      v.pose = goal.pose;
      v.facing = goal.facing;
      this.setStage(v, ranchStage(a, at));
      this.setMark(v, this.markOf(a, at));
    }
    for (const v of this.animals.values()) {
      if (here.has(v.id) || v.leaving !== null) continue;
      if (this.doing?.animalId === v.id) this.endDoing();
      v.leaving = 0;
      this.setMark(v, null);
      const why = mirror.gone.get(v.id);
      if (why === 'retired') for (let i = 0; i < 6; i++) this.float(i % 2 ? 'heart' : 'spark', v.x + (Math.random() - 0.5), 0.6, v.z + 0.1, 0.42);
    }
    // Also what had already left by this page's own reckoning.
    mirror.gone.clear();
    const next = this.doing || this.busy ? this.deed : this.findDeed();
    if (keyOf(next) !== keyOf(this.deed)) this.sinceHud = HUD_MS;
    this.deed = next;
  }

  private markOf(a: RanchAnimal, at: number): RanchMark | null {
    const mood = ranchMood(a, at);
    if (mood === 'sick') return 'sick';
    if (this.petting?.animalId === a.id) return null;
    if (this.isMine(a) && ranchReady(a, at)) return a.species;
    if (this.heldByOther(a.id)) return null;
    const wish = ranchBubble(a, at);
    if (wish) return wish.kind;
    return mood === 'hungry' && at - a.fullUntil > 1500 ? `hungry_${RANCH_SPECIES[a.species].feed}` : null;
  }

  // ───────────── Drawing ─────────────

  private addAnimal(a: RanchAnimal, at: { x: number; z: number }): AnimalView {
    const coat = coatOf(a.id);
    const stage = ranchStage(a, this.o.host.mirror.at());
    const mesh = new THREE.Mesh(this.frames.get(a.species, coat, POSE_COLS.stand, stage), this.matFor(a.species, stage));
    mesh.layers.enable(MIRROR_LAYER);
    this.o.scene.add(mesh);
    const sheet = this.sheetFor(a.species, stage);
    const size = animalHeight(a.species, stage);
    const shadow = sheet && this.o.shadows ? this.o.shadows.cast(sheet, size, size, at.x, at.z, this.o.ground(at.x, at.z)) : null;
    const mark = new THREE.Mesh(this.marks.plane('heart'), this.markMat);
    mark.renderOrder = 20;
    mark.visible = false;
    this.o.scene.add(mark);
    return {
      id: a.id, species: a.species, stage, coat, mesh, shadow, mark, markKind: null, x: at.x, z: at.z, from: at, to: at, t: 0, pose: 'stand', facing: 1,
      walked: 0, seed: ranchRoll(a.id, 'look', 0) * 10, leaving: null, tag: null, tagText: '', happyUntil: 0, bounce: 0, nextHeart: 0,
    };
  }

  private matFor(species: RanchSpeciesId, stage: RanchStage) {
    return (stage === 'baby' ? this.babyMats : this.coatMats).get(species)!;
  }

  private sheetFor(species: RanchSpeciesId, stage: RanchStage) {
    return (stage === 'baby' ? this.o.babySheets : this.o.sheets)[species];
  }

  /** Grown a stage: another picture or size, with a little burst of sparks. */
  private setStage(v: AnimalView, stage: RanchStage) {
    if (v.stage === stage) return;
    const was = v.stage;
    v.stage = stage;
    v.mesh.material = this.matFor(v.species, stage);
    const sheet = this.sheetFor(v.species, stage);
    if (v.shadow && sheet && this.o.shadows) v.shadow.material = this.o.shadows.material(sheet);
    // Older ones only ever grow; anything else was a correction from the server.
    if ((was === 'baby' && stage !== 'baby') || (was === 'teen' && stage === 'adult')) this.burst(v.id, 'spark', 5);
  }

  private removeAnimal(v: AnimalView) {
    this.o.scene.remove(v.mesh, v.mark);
    if (v.shadow) this.o.scene.remove(v.shadow);
    v.tag?.remove();
    this.animals.delete(v.id);
  }

  private setMark(v: AnimalView, mark: RanchMark | null) {
    if (v.markKind === mark) return;
    v.markKind = mark;
    v.mark.visible = mark !== null;
    if (mark) v.mark.geometry = this.marks.plane(mark);
  }

  private show(v: AnimalView, glide: number, dt: number) {
    const def = spriteDefFor(v.species, v.stage);
    const scale = ranchStageScale(v.stage);
    if (v.leaving !== null) {
      v.leaving += dt;
      if (v.leaving >= FADE_S) return this.removeAnimal(v);
    } else {
      const x = v.from.x + (v.to.x - v.from.x) * glide;
      const z = v.from.z + (v.to.z - v.from.z) * glide;
      v.walked += Math.hypot(x - v.x, z - v.z);
      v.x = x;
      v.z = z;
    }
    const petted = this.petting?.animalId === v.id;
    // Glad for a while after its wish came true: hearts go on while it walks, the smiling picture shows whenever it stops.
    const glad = v.happyUntil > performance.now() && v.pose !== 'sick';
    const happy = petted || (glad && v.pose !== 'walk');
    let col: number = POSE_COLS.stand;
    if (happy) col = POSE_COLS.happy;
    else if (v.pose === 'walk') col = POSE_COLS.walk + (Math.floor((v.walked / (def.stride * scale)) * 4) % 4);
    else if (v.pose === 'sick') col = POSE_COLS.lying;
    // Bites, with a look around now and then.
    else if (v.pose === 'eat' || v.pose === 'graze') col = (this.time * 0.35 + v.seed) % 1 < (v.pose === 'eat' ? 0.85 : 0.7) ? POSE_COLS.down : POSE_COLS.stand;
    const geo = this.frames.get(v.species, v.coat, col, v.stage);
    v.mesh.geometry = geo;
    const left = v.leaving === null ? 1 : 1 - v.leaving / FADE_S;
    const chew = col === POSE_COLS.down ? 1 - Math.max(0, Math.sin(this.time * 7 + v.seed)) * 0.025 : 1;
    // A soft squash and stretch for every rub.
    v.bounce = Math.max(0, v.bounce - dt);
    const hop = v.bounce > 0 ? Math.sin((1 - v.bounce / BOUNCE_S) * Math.PI) : 0;
    const [w, h] = [def.w * def.dot * scale * left * v.facing * (1 - hop * 0.05), def.h * def.dot * scale * left * chew * (1 + hop * 0.08)];
    if (glad && !petted && v.leaving === null && (v.nextHeart -= dt) <= 0) {
      v.nextHeart = HAPPY_HEART_S;
      this.burst(v.id, 'heart', 1, 0.26);
      // A little skip in its step with every heart.
      if (v.pose === 'walk') v.bounce = BOUNCE_S;
    }
    const ground = this.o.ground(v.x, v.z);
    v.mesh.position.set(v.x, ground.y, v.z);
    v.mesh.scale.set(w, h, 1);
    if (v.shadow && this.o.shadows) {
      v.shadow.geometry = geo;
      this.o.shadows.place(v.shadow, w, h, v.x, v.z, ground);
    }
    if (v.mark.visible) {
      const swing = v.markKind === 'sick' ? Math.abs(Math.sin(this.time * 5)) * 0.1 : Math.sin(this.time * 2.4 + v.seed) * 0.04;
      v.mark.position.set(v.x + v.facing * animalWidth(v.species, v.stage) * 0.22, ground.y + animalHeight(v.species, v.stage) * (v.pose === 'sick' ? 0.72 : 1) + 0.06 + swing, v.z + 0.05);
      v.mark.scale.set(MARK_M, MARK_M, 1);
    }
  }

  private showSacks() {
    const { sacks } = this.o.host.mirror;
    for (const [id, mesh] of this.sackMeshes) {
      if (sacks.has(id)) continue;
      this.o.scene.remove(mesh);
      this.sackMeshes.delete(id);
    }
    for (const [id, sack] of sacks) {
      let mesh = this.sackMeshes.get(id);
      if (!mesh) {
        mesh = new THREE.Mesh(this.o.unitPlane, this.sackMats.get(sack.feed)!);
        mesh.layers.enable(MIRROR_LAYER);
        this.o.scene.add(mesh);
        this.sackMeshes.set(id, mesh);
      }
      mesh.material = this.sackMats.get(sack.feed)!;
      const who = this.o.person(id);
      mesh.visible = who !== null;
      if (!who) continue;
      // On the shoulder at the back, just behind the head.
      mesh.position.set(who.x - who.facing * 0.34, who.groundY + who.height * 0.56, who.z + 0.03);
      mesh.scale.set(0.72 * who.facing, 0.94, 1);
    }
  }

  private showTroughs() {
    for (const f of RANCH_FEED_IDS) {
      const t = this.o.troughs[f];
      if (!t) continue;
      const share = this.world.food[f] / ranchCapacity(this.world, f);
      const level = share <= 0 ? 'empty' : share <= 0.5 ? 'half' : 'full';
      const picture = t.pictures[level] ?? t.pictures.empty;
      if (!picture || t.material.map === picture) continue;
      t.material.map = picture;
      // The heap makes the picture taller, not wider.
      const img = picture.image as { width: number; height: number };
      t.mesh.scale.y = Math.abs(t.mesh.scale.x) * (img.height / img.width);
    }
  }

  private showRing() {
    const deed = this.wanted ?? this.deed;
    const v = deed && 'animalId' in deed ? this.animals.get(deed.animalId) : undefined;
    this.ring.visible = Boolean(v && v.leaving === null);
    if (!v) return;
    const r = animalWidth(v.species, v.stage) * 0.5 * (1 + Math.sin(this.time * 4) * 0.03);
    this.ring.position.set(v.x, this.o.ground(v.x, v.z).y + 0.035, v.z);
    this.ring.scale.set(r, 1, r * 0.55);
  }

  // ── Little things that fly up ──

  private burst(id: string, mark: RanchMark, count: number, size?: number) {
    const v = this.animals.get(id);
    if (!v) return;
    const h = animalHeight(v.species, v.stage);
    const spread = Math.min(1.2, animalWidth(v.species, v.stage));
    for (let i = 0; i < count; i++) this.float(mark, v.to.x + (Math.random() - 0.5) * (count > 1 || size ? spread : 0), h * (0.5 + Math.random() * 0.4), v.to.z + 0.12, size ?? (count > 1 ? 0.36 : 0.8));
  }

  private float(mark: RanchMark, x: number, up: number, z: number, size: number) {
    if (this.floaters.length > 40) return;
    const mesh = new THREE.Mesh(this.marks.plane(mark), this.markMat);
    mesh.renderOrder = 21;
    mesh.position.set(x, this.o.ground(x, z).y + up, z);
    mesh.scale.setScalar(0.001);
    this.o.scene.add(mesh);
    this.floaters.push({ mesh, age: -Math.random() * 0.25, life: 0.9 + Math.random() * 0.5, size, vx: (Math.random() - 0.5) * 0.5, vy: 0.8 + Math.random() * 0.5, sway: Math.random() * 6 });
  }

  private moveFloaters(dt: number) {
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.age += dt;
      if (f.age < 0) continue;
      if (f.age >= f.life) {
        this.o.scene.remove(f.mesh);
        this.floaters.splice(i, 1);
        continue;
      }
      const t = f.age / f.life;
      f.mesh.position.x += (f.vx + Math.sin(f.age * 5 + f.sway) * 0.2) * dt;
      f.mesh.position.y += f.vy * (1 - t * 0.6) * dt;
      f.mesh.scale.setScalar(f.size * Math.min(1, t * 6) * (t > 0.7 ? (1 - t) / 0.3 : 1) + 0.001);
    }
  }

  // ───────────── Text ─────────────

  projectOverlay(project: ProjectFn, cssW: number, cssH: number) {
    const place = (el: HTMLElement, p: { sx: number; sy: number; depth: number } | null, lift: string) => {
      el.style.visibility = p ? 'visible' : 'hidden';
      if (!p) return;
      el.style.transform = `translate3d(${p.sx.toFixed(1)}px, ${p.sy.toFixed(1)}px, 0) translate(-50%, ${lift})`;
      el.style.zIndex = String(Math.round((1 - p.depth) * 1000));
    };
    const chosen = this.wanted ?? this.deed;
    const close = [...this.animals.values()].map((v) => dist(v, this.self)).filter((d) => d < NAME_NEAR_M).sort((p, q) => p - q);
    const nearest = close[Math.min(NAMES_NEAR, close.length) - 1] ?? -1;
    for (const a of this.world.animals) {
      const v = this.animals.get(a.id);
      if (!v) continue;
      const mine = this.isMine(a);
      const named = v.leaving === null && (mine || (chosen !== null && 'animalId' in chosen && chosen.animalId === a.id) || dist(v, this.self) <= nearest);
      if (!named) {
        if (v.tag) v.tag.style.visibility = 'hidden';
        continue;
      }
      if (!v.tag) {
        v.tag = document.createElement('div');
        v.tag.className = 'rn-tag';
        this.o.overlayEl.appendChild(v.tag);
      }
      const text = mine ? a.name : `${a.name} · ${a.ownerName}`;
      if (text !== v.tagText) {
        v.tagText = text;
        v.tag.textContent = text;
        v.tag.classList.toggle('is-mine', mine);
      }
      place(v.tag, project(v.x, this.o.ground(v.x, v.z).y - 0.04, v.z, cssW, cssH), '2px');
    }
    this.projectHolds(project, cssW, cssH, place);
    for (const key of ['veggies', 'hay', 'storage'] as const) {
      const el = this.sign(key);
      const spot = key === 'storage' ? { x: RANCH_AREA.storage.x, z: RANCH_AREA.storage.z - 0.4 } : RANCH_AREA.troughs[key];
      place(el, project(spot.x, this.o.ground(spot.x, spot.z).y + (key === 'storage' ? 1.85 : 3.1), spot.z, cssW, cssH), '-100%');
    }
  }

  private projectHolds(project: ProjectFn, cssW: number, cssH: number, place: (el: HTMLElement, p: ReturnType<ProjectFn>, lift: string) => void) {
    const { mirror, selfId } = this.o.host;
    const now = mirror.now();
    const shown = new Set<string>();
    for (const [id, h] of mirror.holds) {
      const v = this.animals.get(id);
      if (h.until <= now) {
        mirror.holds.delete(id);
        continue;
      }
      // A pat has no bar: the one rubbing sees their hearts, everybody else the happy animal.
      if (!v || isPat(h) || (h.by === selfId && this.doing?.animalId !== id)) continue;
      shown.add(id);
      let el = this.holdEls.get(id);
      if (!el) {
        el = document.createElement('div');
        el.className = 'rn-hold';
        el.appendChild(document.createElement('i'));
        this.o.overlayEl.appendChild(el);
        this.holdEls.set(id, el);
      }
      const ms = ranchHoldMs(h);
      (el.firstChild as HTMLElement).style.transform = `scaleX(${Math.min(1, Math.max(0, 1 - (h.until - now) / ms)).toFixed(3)})`;
      place(el, project(v.x, this.o.ground(v.x, v.z).y + animalHeight(v.species, v.stage) + (v.mark.visible ? MARK_M + 0.12 : 0.15), v.z, cssW, cssH), '-100%');
    }
    for (const [id, el] of this.holdEls) {
      if (shown.has(id)) continue;
      el.remove();
      this.holdEls.delete(id);
    }
  }

  private sign(key: RanchFeedId | 'storage'): HTMLDivElement {
    let el = this.signs.get(key);
    if (!el) {
      el = document.createElement('div');
      el.className = 'rn-sign';
      this.o.overlayEl.appendChild(el);
      this.signs.set(key, el);
    }
    return el;
  }

  private setSign(key: RanchFeedId | 'storage', title: string, lines: string[], level = 'ok') {
    const el = this.sign(key);
    const text = [title, ...lines].join('\n');
    if (el.dataset.text === text && el.dataset.level === level) return;
    el.dataset.text = text;
    el.dataset.level = level;
    const b = document.createElement('b');
    b.textContent = title;
    el.replaceChildren(b, ...lines.map((l) => {
      const s = document.createElement('span');
      s.textContent = l;
      return s;
    }));
  }

  private tellHud() {
    const { mirror, selfId, onHudChange } = this.o.host;
    const at = mirror.at();
    const troughs = RANCH_FEED_IDS.map((feed) => {
      const t = troughOutlook(this.world, feed, at);
      return { feed, food: t.food, capacity: t.capacity, level: t.level, shortInSec: t.shortInMs === null ? null : secs(t.shortInMs), missing: t.missing, carried: this.carried(feed) };
    });
    for (const t of troughs) {
      const { name } = RANCH_FEEDS[t.feed];
      const lines = [];
      if (t.level === 'starving') lines.push(`${t.missing}마리가 굶고 있어요`);
      else if (t.shortInSec !== null) lines.push(`${clockText(t.shortInSec)} 뒤 ${t.missing}인분 부족`);
      if (t.carried) lines.push(`운반 중 ${t.carried}자루`);
      this.setSign(t.feed, `${name} ${t.food}/${t.capacity}`, lines, t.level);
    }
    const onTheWay = troughs.filter((t) => t.carried).map((t) => `${RANCH_FEEDS[t.feed].name} ${t.carried}자루 운반 중`);
    this.setSign('storage', '먹이 창고', onTheWay);

    const mine = this.world.animals.filter((a) => this.isMine(a)).map((a) => {
      const mood = ranchMood(a, at);
      const ready = ranchReady(a, at);
      const state: RanchMineState = mood === 'sick' ? 'sick' : ready ? 'ready' : mood === 'hungry' ? 'hungry' : (ranchBubble(a, at)?.kind ?? 'growing');
      return { id: a.id, name: a.name, species: a.species, stage: ranchStage(a, at), state, sec: mood === 'full' ? secs(a.need - ranchGrowth(a, at)) : secs(a.fullUntil + RANCH_DEATH_MS - at) };
    });
    const sack = mirror.sacks.get(selfId);
    const about = this.deed && 'animalId' in this.deed ? this.deed.animalId : null;
    const target = this.world.animals.find((a) => a.id === about);
    const now = performance.now();
    if (this.recent && this.recent.until < now) this.recent = null;
    const hud: RanchHudSnapshot = {
      paused: this.world.pausedAt !== null,
      inPen: inRanchPen(RANCH_AREA, this.self),
      gatherWait: secs(RANCH_GATHER_COOLDOWN_MS - (mirror.now() - this.gatherAt)),
      total: this.world.animals.length,
      troughs, mine,
      sack: sack ? { feed: sack.feed, left: sack.left } : null,
      deed: this.deed,
      deedLabel: this.label(this.deed),
      target: target ? { name: target.name, owner: this.isMine(target) ? null : target.ownerName, species: target.species, stage: ranchStage(target, at), harvestsLeft: ranchHarvestsLeft(target), care: ranchCare(target) } : null,
      petting: this.pettingView(now),
      otherSack: this.deed?.kind === 'sack' ? (this.deed.feed === 'hay' ? 'veggies' : 'hay') : null,
      busy: this.busy || this.doing !== null,
      recent: this.recent && { id: this.recent.id, text: this.recent.text },
    };
    const json = JSON.stringify(hud);
    if (json === this.hudJson) return;
    this.hudJson = json;
    onHudChange(hud);
  }

  private pettingView(now: number): RanchPetting | null {
    const p = this.petting;
    const a = p && this.world.animals.find((o) => o.id === p.animalId);
    if (!p || !a) return null;
    return { name: a.name, species: a.species, strokes: Math.min(p.strokes, RANCH_PET_STROKES), need: RANCH_PET_STROKES, wished: p.wished, leftSec: secs(p.endsAt - now) };
  }

  isPetting() {
    return this.petting !== null;
  }

  /** The player's own animals, for the minimap. */
  ownSpots(): { x: number; z: number }[] {
    return this.world.animals.filter((a) => this.isMine(a)).flatMap((a) => this.animals.get(a.id) ?? []);
  }

  dispose() {
    this.disposed = true;
    if (this.petting) this.o.focusCamera(null);
    this.petting = null;
    window.removeEventListener('blur', this.onAway);
    document.removeEventListener('visibilitychange', this.onAway);
    this.unlisten();
    this.o.host.onHudChange(null);
    for (const v of [...this.animals.values()]) this.removeAnimal(v);
    for (const m of this.sackMeshes.values()) this.o.scene.remove(m);
    for (const f of this.floaters) this.o.scene.remove(f.mesh);
    for (const el of [...this.holdEls.values(), ...this.signs.values()]) el.remove();
    this.o.scene.remove(this.ring);
    for (const m of [...this.coatMats.values(), ...this.babyMats.values(), ...this.sackMats.values(), this.markMat, this.ringMat]) m.dispose();
    this.ringGeo.dispose();
    this.frames.dispose();
    this.marks.dispose();
  }
}

export const clockText = (sec: number) => (sec >= 60 ? `${Math.floor(sec / 60)}분 ${sec % 60 ? `${sec % 60}초` : ''}`.trim() : `${sec}초`);

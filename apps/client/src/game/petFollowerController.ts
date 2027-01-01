/**
 * Owned pets that follow their players in every 2.5D field (docs/40-pets.md). Owned by Field25DScene; each frame it
 * hands over where every visible player stands and which pet they keep. Pets are drawn only here, never sent: every
 * screen works out the same little hops from the owner's position.
 *
 * A pet sits until its owner is PET_FOLLOW_TRIGGER_DIST away, waits PET_FOLLOW_DELAY_SEC and then hops after them
 * in parabolic arcs until it is PET_FOLLOW_STOP_DIST behind. Close by it is slower than a walking owner and falls a
 * little behind; the farther it is the faster it goes (petFollowTargetSpeed), easing its speed up and down. It
 * appears at their side after a floor passage or anything else that moved them far at once.
 *
 * While its owner mines or chops (mine and lumber yard only) the pet stands by the node and headbutts it every
 * PET_GATHER_INTERVAL_SEC; the scene turns the impact into a hit. Other players' pets act out the headbutts the
 * server tells about.
 *
 * Temperaments show in what a pet does while it just follows: a cuddly one comes close and hops for joy now and then,
 * a foodie runs to food, a timid one keeps its owner between itself and strangers, and a genius runs ahead to what its
 * owner may gather. Our own pet wears a bubble when it may be stroked.
 *
 * A hungry pet (shared/pets.ts isPetHungry, from `hungryAt`) is drawn with a dark purple shade; a fed one hops for joy.
 */
import * as THREE from 'three';
import {
  PET_FOLLOW_DELAY_SEC, PET_FOLLOW_STOP_DIST, PET_FOLLOW_TRIGGER_DIST, PET_GATHER_FIRST_DELAY_SEC, PET_GATHER_INTERVAL_SEC,
  isPetHungry, petFollowTargetSpeed, stepPetFollowSpeed,
  type ActivePetSnapshot, type EmoteId,
} from '@moratorium/shared';
import { MIRROR_LAYER } from './planarMirror';
import { PetFrames, PetHearts, createHungryPetTexture, petHeight, petWidth } from './petSprites';

type ProjectFn = (x: number, y: number, z: number, cssW: number, cssH: number) => { sx: number; sy: number; depth: number } | null;

/** What both pet controllers need of the scene. */
export interface PetSceneHooks {
  scene: THREE.Scene;
  overlayEl: HTMLElement;
  /** The pet sheet (petSprites.ts); null draws a plain block until it is there. */
  sheet: THREE.Texture | null;
  /** The scene's round ground shadow. */
  shadowGeo: THREE.BufferGeometry;
  shadowMat: THREE.Material;
  /** Lights a new material like the characters of the field (day, night, lamps). */
  light: (mat: THREE.MeshBasicMaterial) => void;
  /** Keeps a material in its own colours, whatever the light. */
  unlit: (mat: THREE.MeshBasicMaterial) => void;
  ground: (x: number, z: number) => number;
  /** Our own pet's headbutt reached the node it helps with. */
  onAssistImpact?: (nodeId: string) => void;
}

/** One player as the scene sees them this frame. */
export interface PetOwner {
  id: string;
  x: number;
  z: number;
  visible: boolean;
  pet: ActivePetSnapshot | null | undefined;
  emote: EmoteId | null;
  self: boolean;
  /** Only for our own player: the node they are gathering right now, which the pet helps with. null otherwise. */
  assist?: { nodeId: string; x: number; z: number; /** Run ahead: they have not swung at it yet. */ ahead?: boolean } | null;
  /** Only our own: it may be stroked now (the bubble), and it is being stroked. */
  strokeReady?: boolean;
  stroking?: boolean;
}

/** Height of one hop (metres) and steady hop cadence (hops per second), independent of movement speed. */
const HOP_HEIGHT = 0.34;
const HOP_RATE = 3.6;
/** Farther than this at once (a floor passage, a correction): the pet appears by the owner. */
const SNAP_DIST = 14;
const HAPPY_SEC = 2.4;
const TAMED_HAPPY_SEC = 3.2;
const HEART_EVERY_SEC = 0.7;
/** Fed: this many quick hops of this height (metres), each this long (seconds), and a smile a little longer. */
const FEED_HOPS = 3;
const FEED_HOP_HEIGHT = 0.4;
const FEED_HOP_SEC = 0.3;
const FEED_HAPPY_SEC = FEED_HOPS * FEED_HOP_SEC + 1.2;
/** A foodie's joy over food goes on longer. */
const FOODIE_HOPS = 6;
/** Temperaments. Cuddly: comes to its owner this often (seconds: shortest, longest)… */
const NUZZLE_EVERY_SEC: readonly [number, number] = [9, 17];
/** …this close (metres). */
const NUZZLE_DIST = 0.62;
/** Foodie: notices another pet eating this close, and stays by it this long. */
const FOOD_NOTICE_M = 6;
const FOOD_WATCH_SEC = 1.8;
/** An antic is given up when the owner is this far off, and goes at this speed (m/s). */
const ANTIC_LEAVE_M = 3.2;
const ANTIC_SPEED = 3.4;
/** Timid: hides from a stranger this close (metres), until they are this far, at this distance from its owner. */
const SCARE_M = 4.5;
const CALM_M = 5.5;
const HIDE_DIST = 0.85;
const HIDE_SPEED = 4;
/** Genius: how fast it runs ahead, and its eager hops there: a few, then a breath. */
const AHEAD_SPEED = 6.5;
const AHEAD_CYCLE_SEC = 2.2;
/** The stroke bubble's size (metres), and the little hop of one rub (seconds). */
const BUBBLE_M = 0.62;
const RUB_HOP_SEC = 0.22;
/** Tint of the hungry look when the shaded sheet could not be made (no picture yet, no canvas). */
const HUNGRY_TINT = 0x8f76b4;
/** Other players' pets are named only this close. */
const TAG_NEAR_M = 6;

/** Gathering help: where the pet stands (metres from the node), and how far round from the owner's side (radians). */
const PERCH_DIST = 1.05;
const PERCH_ANGLE = 0.95;
/** The headbutt: pull back, dash in, hop back to the spot (seconds, metres, radians). */
const WINDUP_SEC = 0.16;
const LUNGE_SEC = 0.11;
const RECOIL_SEC = 0.28;
const WINDUP_BACK = 0.18;
const LUNGE_REACH = 0.52;
const LUNGE_HOP = 0.16;
const LUNGE_TILT = 0.26;
const WINDUP_TILT = 0.12;
const BUMP_HAPPY_SEC = 0.45;
/** Rest between two headbutts, so impacts come every PET_GATHER_INTERVAL_SEC. */
const BUMP_REST_SEC = Math.max(0, PET_GATHER_INTERVAL_SEC - WINDUP_SEC - LUNGE_SEC - RECOIL_SEC);
/** Another player's pet stays by the node this long after the last headbutt the server told about. */
const REMOTE_ASSIST_HOLD_SEC = PET_GATHER_INTERVAL_SEC * 1.6;
/** …and gives up when its owner walked this far from the node. */
const REMOTE_ASSIST_LEAVE_DIST = 4;

type AssistPhase = 'approach' | 'ready' | 'windup' | 'lunge' | 'recoil';

interface Assist {
  nodeId: string;
  nodeX: number;
  nodeZ: number;
  /** Which way round the node the spot lies from the owner (+1 / -1), fixed when the help starts. */
  side: 1 | -1;
  phase: AssistPhase;
  /** Seconds into the phase (the rest counts down instead). */
  t: number;
  /** Rest left before the next headbutt. */
  rest: number;
  /** Another player's pet: it headbutts when told (`pending`), never by its own clock, and never reports. */
  remote: boolean;
  pending: number;
  /** Seconds a remote pet keeps helping without news. */
  hold: number;
  /** Ran ahead of its owner (genius): waits there, hopping, until they swing. The spot stays where it was chosen. */
  ahead: { x: number; z: number } | null;
}

interface Follower {
  ownerId: string;
  pet: ActivePetSnapshot;
  mesh: THREE.Mesh;
  shadow: THREE.Mesh;
  tag: HTMLDivElement;
  tagText: string;
  x: number;
  z: number;
  facing: 1 | -1;
  state: 'idle' | 'waiting' | 'hopping' | 'assisting';
  wait: number;
  /** Hops done in the current run; the arc is |sin(phase·π)|. */
  phase: number;
  /** Current hopping speed (m/s), eased toward petFollowTargetSpeed. */
  speed: number;
  /** Seconds left of looking happy. */
  happy: number;
  nextHeart: number;
  lastEmote: EmoteId | null;
  /** Where the owner stood last frame. */
  ownerAt: { x: number; z: number };
  height: number;
  assist: Assist | null;
  /** Set while a headbutt is drawn: height off the ground (m), squash (0..), lean (radians, + leans back). */
  pose: { lift: number; squash: number; lean: number } | null;
  /** Drawn with the hungry material. */
  hungry: boolean;
  /** Seconds into the joy hops after being fed; null when not celebrating. Only lifts the sprite, never moves it. */
  fed: number | null;
  fedHops: number;
  /** A cuddly pet's visit to its owner, or a foodie's run to food at (x, z) (null: to its owner). */
  antic: { kind: 'nuzzle' | 'food'; at: { x: number; z: number } | null; left: number } | null;
  nextAntic: number;
  /** Hiding from someone (timid). */
  hiding: boolean;
  /** Seconds lived, for trembling and the bubble's sway. */
  clock: number;
  rubbed: number;
  bubble: THREE.Mesh | null;
}

const nuzzleWait = () => NUZZLE_EVERY_SEC[0] + Math.random() * (NUZZLE_EVERY_SEC[1] - NUZZLE_EVERY_SEC[0]);
const easeOut = (t: number) => 1 - (1 - t) * (1 - t);
const easeIn = (t: number) => t * t;
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

export class PetFollowerController {
  private readonly frames = new PetFrames();
  private readonly hearts: PetHearts;
  private readonly material: THREE.MeshBasicMaterial;
  private readonly hungryTexture: THREE.CanvasTexture | null;
  private readonly hungryMaterial: THREE.MeshBasicMaterial;
  private readonly followers = new Map<string, Follower>();
  /** Players seen here without a pet: a pet that shows up by them later was just tamed and smiles. */
  private readonly petless = new Set<string>();
  private self = { x: 0, z: 0 };
  /** Everybody in the field this frame, with or without a pet. */
  private people: ReadonlyArray<{ id: string; x: number; z: number }> = [];
  /** Our own food list is open. */
  private foodShown = false;

  constructor(private readonly o: PetSceneHooks) {
    this.material = new THREE.MeshBasicMaterial({ map: o.sheet, color: o.sheet ? 0xffffff : 0xb46936, alphaTest: 0.35, side: THREE.DoubleSide });
    o.light(this.material);
    this.hungryTexture = o.sheet ? createHungryPetTexture(o.sheet) : null;
    this.hungryMaterial = new THREE.MeshBasicMaterial({
      map: this.hungryTexture ?? o.sheet,
      color: this.hungryTexture ? 0xffffff : o.sheet ? HUNGRY_TINT : 0x5b3a78,
      alphaTest: 0.35,
      side: THREE.DoubleSide,
    });
    o.light(this.hungryMaterial);
    this.hearts = new PetHearts(o.scene, o.unlit);
  }

  /** Every frame: the players there are now, and everybody a timid pet may shy from. Pets of players who left or let their pet go disappear. */
  update(dt: number, owners: readonly PetOwner[], people: ReadonlyArray<{ id: string; x: number; z: number }> = owners) {
    this.people = people;
    const step = Math.min(0.1, Math.max(0, dt));
    const nowMs = Date.now();
    const present = new Set<string>();
    for (const owner of owners) {
      if (owner.self) this.self = { x: owner.x, z: owner.z };
      if (!owner.pet) {
        this.petless.add(owner.id);
        continue;
      }
      present.add(owner.id);
      let f = this.followers.get(owner.id);
      if (f && (f.pet.species !== owner.pet.species || f.pet.color !== owner.pet.color)) {
        this.remove(f);
        f = undefined;
      }
      if (!f) {
        f = this.add(owner, owner.pet);
        if (this.petless.delete(owner.id)) f.happy = TAMED_HAPPY_SEC;
      }
      if (f.pet.temperament !== owner.pet.temperament) {
        // Another pet that looks the same: it does not go on with what the last one was up to.
        f.hiding = false;
        this.endAntic(f);
      }
      f.pet = owner.pet;
      const hungry = isPetHungry(f.pet, nowMs);
      if (hungry !== f.hungry) {
        f.hungry = hungry;
        f.mesh.material = hungry ? this.hungryMaterial : this.material;
      }
      this.follow(f, owner, step);
      this.draw(f, owner.visible, step);
      this.drawBubble(f, owner.visible && owner.strokeReady === true && !owner.stroking);
    }
    for (const f of [...this.followers.values()]) if (!present.has(f.ownerId)) this.remove(f);
    this.hearts.update(step);
  }

  /** A smile and a few hearts, e.g. right after taming. */
  cheer(ownerId: string, sec = TAMED_HAPPY_SEC) {
    const f = this.followers.get(ownerId);
    if (!f) return;
    f.happy = Math.max(f.happy, sec);
    this.hearts.burst(f.x, this.o.ground(f.x, f.z) + f.height * 0.9, f.z, 4, 0.32);
  }

  /**
   * Fed (by its owner, here or on another screen): three quick hops for joy where it stands, a smile and hearts. The
   * hops only lift the sprite, so following and gathering go on undisturbed.
   */
  playFeedCelebration(ownerId: string, stroked = false) {
    const f = this.followers.get(ownerId);
    if (!f) return;
    this.startJoy(f, !stroked && f.pet.temperament === 'foodie' ? FOODIE_HOPS : FEED_HOPS);
    if (stroked) return;
    // Food: every foodie nearby comes to look.
    for (const o of this.followers.values()) {
      if (o === f || o.pet.temperament !== 'foodie' || o.assist || Math.hypot(o.x - f.x, o.z - f.z) > FOOD_NOTICE_M) continue;
      const d = Math.hypot(o.x - f.x, o.z - f.z) || 1;
      o.antic = { kind: 'food', at: { x: f.x + ((o.x - f.x) / d) * 0.8, z: f.z + ((o.z - f.z) / d) * 0.8 }, left: FOOD_WATCH_SEC };
    }
  }

  /** Our own food list opened or closed: a foodie comes running and hops until it closes. */
  setFoodShown(shown: boolean) {
    this.foodShown = shown;
  }

  /** One rub of the stroking game landed on our pet. */
  rubbed(ownerId: string) {
    const f = this.followers.get(ownerId);
    if (!f) return;
    f.rubbed = RUB_HOP_SEC;
    f.happy = Math.max(f.happy, 1.2);
    f.nextHeart = HEART_EVERY_SEC;
    this.hearts.burst(f.x, this.o.ground(f.x, f.z) + f.height * 0.95, f.z, 1, 0.3);
  }

  /** Our own pet or its bubble under the pointer, while it may be stroked; the distance along the ray. */
  pickStrokable(raycaster: THREE.Raycaster): number | null {
    const f = this.followers.get(this.selfIdHint);
    if (!f?.bubble?.visible || !f.mesh.visible) return null;
    return raycaster.intersectObjects([f.bubble, f.mesh], false)[0]?.distance ?? null;
  }

  private startJoy(f: Follower, hops: number) {
    f.fed = 0;
    f.fedHops = hops;
    f.happy = Math.max(f.happy, hops * FEED_HOP_SEC + 1.2);
    f.nextHeart = HEART_EVERY_SEC;
    this.hearts.burst(f.x, this.o.ground(f.x, f.z) + f.height * 0.9, f.z, 4, 0.32);
  }

  /**
   * Another player's pet headbutted node `nodeId` at (nodeX, nodeZ), as the server told: their pet goes to it (if it
   * is not there yet) and acts the headbutt out. Our own pet keeps its own clock and ignores this.
   */
  playRemoteBump(ownerId: string, nodeId: string, nodeX: number, nodeZ: number) {
    const f = this.followers.get(ownerId);
    if (!f || ownerId === this.selfIdHint || !nodeId || !Number.isFinite(nodeX) || !Number.isFinite(nodeZ)) return;
    const a = f.assist;
    if (a && a.remote && a.nodeId === nodeId) {
      a.pending = Math.min(2, a.pending + 1);
      a.hold = REMOTE_ASSIST_HOLD_SEC;
      return;
    }
    this.startAssist(f, { nodeId, x: nodeX, z: nodeZ }, true);
    f.assist!.pending = 1;
  }

  /**
   * The node is gone (it broke): other players' pets helping with it stop at once, a headbutt under way never lands.
   * Our own pet stops through its owner's `assist`, which the scene clears.
   */
  cancelNodeAssist(nodeId: string) {
    for (const f of this.followers.values()) {
      if (f.assist?.remote && f.assist.nodeId === nodeId) this.stopAssist(f);
    }
  }

  private add(owner: PetOwner, pet: ActivePetSnapshot): Follower {
    const height = petHeight(pet.species);
    const mesh = new THREE.Mesh(this.frames.get(pet.species, pet.color, false, true), this.material);
    mesh.layers.enable(MIRROR_LAYER);
    const shadow = new THREE.Mesh(this.o.shadowGeo, this.o.shadowMat);
    shadow.renderOrder = 1;
    this.o.scene.add(mesh, shadow);
    const tag = document.createElement('div');
    tag.className = 'pet-tag';
    this.o.overlayEl.appendChild(tag);
    const side = 0.9;
    const f: Follower = {
      ownerId: owner.id, pet, mesh, shadow, tag, tagText: '',
      x: owner.x - side, z: owner.z + 0.25, facing: 1, state: 'idle', wait: 0, phase: 0, speed: 0, happy: 0, nextHeart: 0,
      lastEmote: owner.emote, ownerAt: { x: owner.x, z: owner.z }, height, assist: null, pose: null, hungry: false, fed: null,
      fedHops: FEED_HOPS, antic: null, nextAntic: nuzzleWait(), hiding: false, clock: 0, rubbed: 0, bubble: null,
    };
    this.followers.set(owner.id, f);
    return f;
  }

  private remove(f: Follower) {
    this.o.scene.remove(f.mesh, f.shadow);
    if (f.bubble) this.o.scene.remove(f.bubble);
    f.tag.remove();
    this.followers.delete(f.ownerId);
  }

  private follow(f: Follower, owner: PetOwner, dt: number) {
    f.ownerAt = { x: owner.x, z: owner.z };
    // A heart or a cheer makes it glad.
    if (owner.emote !== f.lastEmote) {
      f.lastEmote = owner.emote;
      if (owner.emote === 'heart' || owner.emote === 'cheer') f.happy = Math.max(f.happy, HAPPY_SEC);
    }
    const dx = owner.x - f.x;
    const dz = owner.z - f.z;
    const dist = Math.hypot(dx, dz);
    if (dist > SNAP_DIST) {
      this.stopAssist(f);
      f.antic = null;
      f.x = owner.x - PET_FOLLOW_STOP_DIST;
      f.z = owner.z + 0.2;
      f.state = 'idle';
      f.phase = 0;
      f.speed = 0;
      return;
    }
    // Gathering help: our own pet follows what the scene says; another player's keeps going while news comes.
    if (owner.self) {
      const want = owner.assist ?? null;
      if (!want) this.stopAssist(f);
      else if (!f.assist || f.assist.remote || f.assist.nodeId !== want.nodeId) this.startAssist(f, want, false);
      else if (f.assist.ahead && !want.ahead) {
        // They swung: from here on it helps like any pet, from the spot beside them.
        f.assist.ahead = null;
        f.assist.phase = 'approach';
        f.pose = null;
      } else if (!f.assist.ahead && want.ahead) {
        // They stopped at the node: no more headbutts, it waits there for the next swing.
        this.stopAssist(f);
        this.startAssist(f, want, false);
      }
    } else if (f.assist && (!f.assist.remote || (f.assist.hold -= dt) <= 0
      || Math.hypot(owner.x - f.assist.nodeX, owner.z - f.assist.nodeZ) > REMOTE_ASSIST_LEAVE_DIST)) {
      this.stopAssist(f);
    }
    if (f.assist) {
      f.antic = null;
      f.hiding = false;
      this.stepAssist(f, f.assist, owner, dt);
      return;
    }
    if (owner.stroking) {
      f.antic = null;
      f.hiding = false;
    } else if (this.stepTemperament(f, owner, dist, dt)) {
      return;
    }

    // A hop cut short (help stopped mid-approach) lands first, so the pet never hangs in the air.
    if ((f.state === 'idle' || f.state === 'waiting') && f.phase > 0) this.landHop(f, dt);
    if (f.state === 'idle') {
      if (dist > PET_FOLLOW_TRIGGER_DIST) {
        f.state = 'waiting';
        f.wait = PET_FOLLOW_DELAY_SEC;
      } else if (Math.abs(dx) > 0.2) {
        f.facing = dx > 0 ? 1 : -1;
      }
      return;
    }
    if (f.state === 'waiting') {
      f.wait -= dt;
      if (f.wait <= 0) f.state = 'hopping';
      return;
    }
    // Hopping: toward the spot just behind the owner, and always to the end of the current hop.
    const goal = dist > 1e-3 ? { x: owner.x - (dx / dist) * PET_FOLLOW_STOP_DIST, z: owner.z - (dz / dist) * PET_FOLLOW_STOP_DIST } : { x: f.x, z: f.z };
    const left = Math.hypot(goal.x - f.x, goal.z - f.z);
    f.speed = stepPetFollowSpeed(f.speed, petFollowTargetSpeed(dist), dt);
    const there = dist <= PET_FOLLOW_STOP_DIST + 0.05;
    if (!there) {
      const go = Math.min(left, f.speed * dt);
      if (left > 1e-3) {
        f.x += ((goal.x - f.x) / left) * go;
        f.z += ((goal.z - f.z) / left) * go;
        if (Math.abs(goal.x - f.x) > 0.02) f.facing = goal.x > f.x ? 1 : -1;
      }
      f.phase += dt * HOP_RATE;
      return;
    }
    // Arrived: finish the hop in the air, then sit.
    this.finishHop(f, dt);
  }

  /** What a temperament makes of a quiet moment; true when it moved the pet this frame. */
  private stepTemperament(f: Follower, owner: PetOwner, dist: number, dt: number): boolean {
    const kind = f.pet.temperament;
    if (kind === 'timid') return this.stepHiding(f, owner, dt);
    if (kind === 'foodie' && owner.self && this.foodShown && !f.antic && dist <= ANTIC_LEAVE_M) f.antic = { kind: 'food', at: null, left: 0.4 };
    if (kind === 'cuddly' && f.state === 'idle' && !f.antic && (f.nextAntic -= dt) <= 0) f.antic = { kind: 'nuzzle', at: null, left: 0 };
    const a = f.antic;
    if (!a) return false;
    if (dist > (a.at ? FOOD_NOTICE_M : ANTIC_LEAVE_M)) return this.endAntic(f);
    const d = dist || 1;
    const goal = a.at ?? { x: owner.x + ((f.x - owner.x) / d) * NUZZLE_DIST, z: owner.z + ((f.z - owner.z) / d) * NUZZLE_DIST };
    const left = Math.hypot(goal.x - f.x, goal.z - f.z);
    if (left > 0.05) {
      this.hopToward(f, goal, Math.min(left, ANTIC_SPEED * dt), dt);
      return true;
    }
    if (f.state === 'hopping' && !this.finishHop(f, dt)) return true;
    // There: hops of joy, over and over while there is food to look at.
    if (f.fed === null) {
      if (a.kind === 'nuzzle') {
        this.startJoy(f, FEED_HOPS);
        this.hearts.burst(f.x, this.o.ground(f.x, f.z) + f.height * 0.9, f.z, 3, 0.3);
        return this.endAntic(f);
      }
      if ((a.at || !this.foodShown) && a.left <= 0) return this.endAntic(f);
      this.startJoy(f, 2);
    }
    a.left -= dt;
    return true;
  }

  private endAntic(f: Follower): false {
    f.antic = null;
    f.nextAntic = nuzzleWait();
    f.state = 'idle';
    f.speed = 0;
    return false;
  }

  /** One frame of hopping `go` metres toward `goal`. */
  private hopToward(f: Follower, goal: { x: number; z: number }, go: number, dt: number) {
    const left = Math.hypot(goal.x - f.x, goal.z - f.z);
    if (left > 1e-3) {
      if (Math.abs(goal.x - f.x) > 0.02) f.facing = goal.x > f.x ? 1 : -1;
      f.x += ((goal.x - f.x) / left) * go;
      f.z += ((goal.z - f.z) / left) * go;
    }
    f.state = 'hopping';
    f.phase += dt * HOP_RATE;
  }

  /** Timid: keeps its owner between itself and the nearest stranger, going round them, never through. */
  private stepHiding(f: Follower, owner: PetOwner, dt: number): boolean {
    let from: { x: number; z: number } | null = null;
    let near = f.hiding ? CALM_M : SCARE_M;
    for (const p of this.people) {
      if (p.id === owner.id) continue;
      const d = Math.hypot(p.x - owner.x, p.z - owner.z);
      if (d < near) [from, near] = [p, d];
    }
    if (!from) {
      if (f.hiding) {
        f.hiding = false;
        f.state = 'idle';
        f.speed = 0;
      }
      return false;
    }
    f.hiding = true;
    const want = Math.atan2(owner.z - from.z, owner.x - from.x);
    const spot = { x: owner.x + Math.cos(want) * HIDE_DIST, z: owner.z + Math.sin(want) * HIDE_DIST };
    const gap = Math.hypot(spot.x - f.x, spot.z - f.z);
    if (gap < (f.state === 'hopping' ? 0.06 : 0.35)) {
      if (f.phase > 0) this.landHop(f, dt);
      else {
        f.state = 'idle';
        f.facing = from.x > f.x ? 1 : -1;
      }
      return true;
    }
    const dist = Math.hypot(f.x - owner.x, f.z - owner.z);
    f.speed = stepPetFollowSpeed(Math.max(HIDE_SPEED, f.speed), Math.max(HIDE_SPEED, petFollowTargetSpeed(gap + PET_FOLLOW_STOP_DIST)), dt);
    const go = Math.min(gap, f.speed * dt);
    const cur = Math.atan2(f.z - owner.z, f.x - owner.x);
    const turn = Math.atan2(Math.sin(want - cur), Math.cos(want - cur));
    // Close by and on the wrong side: round the owner. Otherwise straight there.
    if (dist > 2.2 || dist < 0.05 || Math.abs(turn) < 0.35) {
      this.hopToward(f, spot, go, dt);
      return true;
    }
    const r = dist + Math.max(-go, Math.min(go, HIDE_DIST - dist));
    const ang = cur + Math.sign(turn) * Math.min(Math.abs(turn), go / Math.max(0.5, r));
    const next = { x: owner.x + Math.cos(ang) * r, z: owner.z + Math.sin(ang) * r };
    this.hopToward(f, next, Math.hypot(next.x - f.x, next.z - f.z), dt);
    return true;
  }

  /** Carries the current hop on to the ground at the steady cadence; true once landed (phase 0). */
  private landHop(f: Follower, dt: number): boolean {
    const next = Math.ceil(f.phase - 1e-6);
    f.phase = Math.min(next, f.phase + dt * HOP_RATE);
    if (f.phase < next - 1e-6) return false;
    f.phase = 0;
    return true;
  }

  /** Lands the current hop; true once it is on the ground and sitting. */
  private finishHop(f: Follower, dt: number): boolean {
    if (!this.landHop(f, dt)) return false;
    f.speed = 0;
    f.state = 'idle';
    return true;
  }

  private startAssist(f: Follower, node: { nodeId: string; x: number; z: number; ahead?: boolean }, remote: boolean) {
    this.stopAssist(f);
    // Stay on the side of the owner the pet already is, so it never hops through them.
    const ox = f.ownerAt.x - node.x;
    const oz = f.ownerAt.z - node.z;
    const cross = ox * (f.z - node.z) - oz * (f.x - node.x);
    f.assist = {
      nodeId: node.nodeId, nodeX: node.x, nodeZ: node.z, side: cross >= 0 ? 1 : -1, phase: 'approach', t: 0,
      rest: PET_GATHER_FIRST_DELAY_SEC, remote, pending: 0, hold: REMOTE_ASSIST_HOLD_SEC,
      ahead: node.ahead ? { ...f.ownerAt } : null,
    };
    f.state = 'assisting';
  }

  /** Drops any help at once (a headbutt under way never lands) and goes back to following. */
  private stopAssist(f: Follower) {
    if (!f.assist) return;
    f.assist = null;
    f.pose = null;
    f.mesh.rotation.z = 0;
    f.state = 'idle';
    f.speed = 0;
  }

  /** The spot by the node: beside the owner, round the node toward the pet's side, PERCH_DIST from its centre. */
  private perchOf(a: Assist, owner: { x: number; z: number }): { x: number; z: number } {
    let ux = owner.x - a.nodeX;
    let uz = owner.z - a.nodeZ;
    const len = Math.hypot(ux, uz);
    if (len < 1e-3) {
      ux = 1;
      uz = 0;
    } else {
      ux /= len;
      uz /= len;
    }
    const ang = PERCH_ANGLE * a.side;
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    return { x: a.nodeX + (ux * c - uz * s) * PERCH_DIST, z: a.nodeZ + (ux * s + uz * c) * PERCH_DIST };
  }

  private stepAssist(f: Follower, a: Assist, owner: PetOwner, dt: number) {
    const perch = this.perchOf(a, a.ahead ?? owner);
    const toNodeX = a.nodeX - perch.x;
    const toNodeZ = a.nodeZ - perch.z;
    const toNodeLen = Math.hypot(toNodeX, toNodeZ) || 1;
    const dirX = toNodeX / toNodeLen;
    const dirZ = toNodeZ / toNodeLen;
    const faceNode = () => {
      if (Math.abs(a.nodeX - f.x) > 0.02) f.facing = a.nodeX > f.x ? 1 : -1;
    };

    if (a.phase === 'approach') {
      f.pose = null;
      const left = Math.hypot(perch.x - f.x, perch.z - f.z);
      if (left > 0.04) {
        f.speed = stepPetFollowSpeed(f.speed, petFollowTargetSpeed(left + PET_FOLLOW_STOP_DIST), dt);
        const go = Math.min(left, Math.max(a.ahead ? AHEAD_SPEED : 0.6, f.speed) * dt);
        f.x += ((perch.x - f.x) / left) * go;
        f.z += ((perch.z - f.z) / left) * go;
        if (Math.abs(perch.x - f.x) > 0.02) f.facing = perch.x > f.x ? 1 : -1;
        f.phase += dt * HOP_RATE;
        return;
      }
      f.x = perch.x;
      f.z = perch.z;
      if (!this.finishHop(f, dt)) return;
      f.state = 'assisting';
      a.phase = 'ready';
      a.t = 0;
      faceNode();
      return;
    }

    // At the spot: the pet keeps to it even if the owner shifts a little.
    const at = (offset: number) => {
      f.x = perch.x + dirX * offset;
      f.z = perch.z + dirZ * offset;
    };
    a.t += dt;
    if (a.phase === 'ready') {
      f.pose = null;
      at(0);
      faceNode();
      if (a.ahead) {
        const k = (a.t % AHEAD_CYCLE_SEC) / FEED_HOP_SEC;
        if (k < FEED_HOPS) f.happy = Math.max(f.happy, 0.2);
        f.pose = { lift: k < FEED_HOPS ? Math.abs(Math.sin(k * Math.PI)) * HOP_HEIGHT : 0, squash: 0, lean: 0 };
        return;
      }
      const go = a.remote ? a.pending > 0 : (a.rest -= dt) <= 0;
      if (!go) return;
      if (a.remote) a.pending--;
      a.phase = 'windup';
      a.t = 0;
      return;
    }
    if (a.phase === 'windup') {
      const k = clamp01(a.t / WINDUP_SEC);
      at(-WINDUP_BACK * easeOut(k));
      f.pose = { lift: 0, squash: 0.16 * k, lean: WINDUP_TILT * k };
      if (a.t < WINDUP_SEC) return;
      a.phase = 'lunge';
      a.t = 0;
      return;
    }
    if (a.phase === 'lunge') {
      const k = clamp01(a.t / LUNGE_SEC);
      at(-WINDUP_BACK + (WINDUP_BACK + LUNGE_REACH) * easeIn(k));
      f.pose = { lift: Math.sin(k * Math.PI) * LUNGE_HOP, squash: -0.05, lean: -LUNGE_TILT * Math.min(1, k * 1.6) };
      if (a.t < LUNGE_SEC) return;
      // Impact.
      f.happy = Math.max(f.happy, BUMP_HAPPY_SEC);
      a.phase = 'recoil';
      a.t = 0;
      if (!a.remote) this.o.onAssistImpact?.(a.nodeId);
      return;
    }
    // Recoil: a little hop back to the spot, straightening up.
    const k = clamp01(a.t / RECOIL_SEC);
    at(LUNGE_REACH * (1 - easeOut(k)));
    f.pose = { lift: Math.sin(k * Math.PI) * HOP_HEIGHT * 0.55, squash: 0, lean: -LUNGE_TILT * (1 - k) };
    if (a.t < RECOIL_SEC) return;
    f.pose = null;
    f.phase = 0;
    a.phase = 'ready';
    a.t = 0;
    a.rest = BUMP_REST_SEC;
  }

  /** Height of the joy hops now (metres), moving their clock on. */
  private feedLift(f: Follower, dt: number): number {
    if (f.fed === null) return 0;
    f.fed += dt;
    const k = f.fed / FEED_HOP_SEC;
    if (k >= f.fedHops) {
      f.fed = null;
      return 0;
    }
    return Math.abs(Math.sin(k * Math.PI)) * FEED_HOP_HEIGHT;
  }

  private draw(f: Follower, visible: boolean, dt: number) {
    f.clock += dt;
    f.rubbed = Math.max(0, f.rubbed - dt);
    const joy = this.feedLift(f, dt) + Math.sin((f.rubbed / RUB_HOP_SEC) * Math.PI) * 0.09;
    f.mesh.visible = visible;
    f.shadow.visible = visible;
    if (!visible) {
      f.tag.style.visibility = 'hidden';
      return;
    }
    f.happy = Math.max(0, f.happy - dt);
    const happy = f.happy > 0;
    if (happy && (f.nextHeart -= dt) <= 0) {
      f.nextHeart = HEART_EVERY_SEC;
      this.hearts.burst(f.x, this.o.ground(f.x, f.z) + f.height * 0.95, f.z, 1, 0.24);
    }
    const moving = f.state === 'hopping' || f.assist?.phase === 'approach';
    f.mesh.geometry = this.frames.get(f.pet.species, f.pet.color, happy, true, moving && Math.abs(Math.sin(f.phase * Math.PI)) > 0.5);
    let liftM: number;
    let squash: number;
    let stretch: number;
    if (f.pose) {
      liftM = f.pose.lift;
      squash = f.pose.squash;
      stretch = 0;
      // + leans back from the node, - into it; the sprite's facing decides which way that is.
      f.mesh.rotation.z = f.pose.lean * f.facing;
    } else {
      const lift = moving || f.phase > 0 ? Math.abs(Math.sin(f.phase * Math.PI)) : 0;
      liftM = lift * HOP_HEIGHT;
      // Squashed on the ground between hops, stretched in the air.
      squash = moving ? (1 - lift) * 0.12 : 0;
      stretch = moving ? lift * 0.06 : 0;
      f.mesh.rotation.z = 0;
    }
    const w = petWidth(f.pet.species) * f.facing * (1 + squash * 0.7);
    const h = f.height * (1 - squash + stretch);
    liftM += joy;
    const y = this.o.ground(f.x, f.z);
    // A hiding pet trembles a little.
    const tremble = f.hiding && f.state === 'idle' ? Math.sin(f.clock * 46) * 0.012 : 0;
    f.mesh.position.set(f.x + tremble, y + liftM, f.z);
    f.mesh.scale.set(w, h, 1);
    const s = petWidth(f.pet.species) * 0.42 * (1 - Math.min(1, liftM / Math.max(HOP_HEIGHT, FEED_HOP_HEIGHT)) * 0.35);
    f.shadow.position.set(f.x, y + 0.015, f.z + 0.02);
    f.shadow.scale.set(s, 1, s * 0.5);
  }

  private drawBubble(f: Follower, shown: boolean) {
    if (!shown) {
      if (f.bubble) f.bubble.visible = false;
      return;
    }
    if (!f.bubble) {
      f.bubble = this.hearts.makeBubble();
      f.bubble.scale.set(BUBBLE_M, BUBBLE_M, 1);
      this.o.scene.add(f.bubble);
    }
    f.bubble.visible = true;
    f.bubble.position.set(f.x + f.facing * petWidth(f.pet.species) * 0.2, f.mesh.position.y + f.height + 0.04 + Math.sin(f.clock * 3) * 0.03, f.z + 0.05);
  }

  projectOverlay(project: ProjectFn, cssW: number, cssH: number) {
    for (const f of this.followers.values()) {
      const mine = f.ownerId === this.selfIdHint;
      const near = Math.hypot(f.x - this.self.x, f.z - this.self.z) <= TAG_NEAR_M;
      const p = f.mesh.visible && (mine || near) ? project(f.x, this.o.ground(f.x, f.z) - 0.04, f.z, cssW, cssH) : null;
      f.tag.style.visibility = p ? 'visible' : 'hidden';
      if (!p) continue;
      const text = `♥ ${f.pet.name}`;
      if (text !== f.tagText) {
        f.tagText = text;
        f.tag.textContent = text;
        f.tag.classList.toggle('is-mine', mine);
      }
      f.tag.style.transform = `translate3d(${p.sx.toFixed(1)}px, ${p.sy.toFixed(1)}px, 0) translate(-50%, 2px)`;
      f.tag.style.zIndex = String(Math.round((1 - p.depth) * 1000));
    }
  }

  /** The player of this page, whose pet is always named. */
  selfIdHint = '';

  /** Where pets stand (y as last drawn, lift above the ground), for the minimap or tests. */
  positions(): Array<{ ownerId: string; x: number; y: number; z: number; lift: number; hopping: boolean; assisting: boolean; hungry: boolean; celebrating: boolean; hiding: boolean; ahead: string | null; bubble: boolean }> {
    return [...this.followers.values()].map((f) => ({
      ownerId: f.ownerId, x: f.x, y: f.mesh.position.y, z: f.z, lift: f.mesh.position.y - this.o.ground(f.x, f.z),
      hopping: f.state === 'hopping' || f.assist?.phase === 'approach', assisting: f.assist !== null,
      hungry: f.hungry && f.mesh.material === this.hungryMaterial, celebrating: f.fed !== null,
      hiding: f.hiding, ahead: f.assist?.ahead ? f.assist.nodeId : null, bubble: f.bubble?.visible === true,
    }));
  }

  dispose() {
    for (const f of [...this.followers.values()]) this.remove(f);
    this.hearts.dispose();
    this.material.dispose();
    this.hungryMaterial.dispose();
    this.hungryTexture?.dispose();
    this.frames.dispose();
  }
}

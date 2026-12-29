/**
 * Owned pets that follow their players in every 2.5D field (docs/40-pets.md). Owned by Field25DScene; each frame it
 * hands over where every visible player stands and which pet they keep. Pets are drawn only here, never sent: every
 * screen works out the same little hops from the owner's position.
 *
 * A pet sits until its owner is PET_FOLLOW_TRIGGER_DIST away, waits PET_FOLLOW_DELAY_SEC and then hops after them
 * in parabolic arcs until it is PET_FOLLOW_STOP_DIST behind. It keeps up with a running owner and appears at their side
 * after a floor passage or anything else that moved them far at once.
 */
import * as THREE from 'three';
import {
  PET_FOLLOW_DELAY_SEC, PET_FOLLOW_STOP_DIST, PET_FOLLOW_TRIGGER_DIST,
  type ActivePetSnapshot, type EmoteId,
} from '@moratorium/shared';
import { MIRROR_LAYER } from './planarMirror';
import { PetFrames, PetHearts, petHeight, petWidth } from './petSprites';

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
}

/** Height of one hop (metres) and the ground it covers. */
const HOP_HEIGHT = 0.34;
const HOP_LENGTH = 0.5;
/** Hopping speed when the owner walks, and how much faster than a running owner it goes. */
const BASE_SPEED = 3.1;
const CATCH_UP = 1.08;
/** Farther than this at once (a floor passage, a correction): the pet appears by the owner. */
const SNAP_DIST = 14;
const HAPPY_SEC = 2.4;
const TAMED_HAPPY_SEC = 3.2;
const HEART_EVERY_SEC = 0.7;
/** Other players' pets are named only this close. */
const TAG_NEAR_M = 6;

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
  state: 'idle' | 'waiting' | 'hopping';
  wait: number;
  /** Hops done in the current run; the arc is |sin(phase·π)|. */
  phase: number;
  /** Seconds left of looking happy. */
  happy: number;
  nextHeart: number;
  lastEmote: EmoteId | null;
  ownerLast: { x: number; z: number };
  ownerSpeed: number;
  height: number;
}

export class PetFollowerController {
  private readonly frames = new PetFrames();
  private readonly hearts: PetHearts;
  private readonly material: THREE.MeshBasicMaterial;
  private readonly followers = new Map<string, Follower>();
  /** Players seen here without a pet: a pet that shows up by them later was just tamed and smiles. */
  private readonly petless = new Set<string>();
  private self = { x: 0, z: 0 };

  constructor(private readonly o: PetSceneHooks) {
    this.material = new THREE.MeshBasicMaterial({ map: o.sheet, color: o.sheet ? 0xffffff : 0xb46936, alphaTest: 0.35, side: THREE.DoubleSide });
    o.light(this.material);
    this.hearts = new PetHearts(o.scene, o.unlit);
  }

  /** Every frame: the players there are now. Pets of players who left or let their pet go disappear. */
  update(dt: number, owners: readonly PetOwner[]) {
    const step = Math.min(0.1, Math.max(0, dt));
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
      f.pet = owner.pet;
      this.follow(f, owner, step);
      this.draw(f, owner.visible, step);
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
      x: owner.x - side, z: owner.z + 0.25, facing: 1, state: 'idle', wait: 0, phase: 0, happy: 0, nextHeart: 0,
      lastEmote: owner.emote, ownerLast: { x: owner.x, z: owner.z }, ownerSpeed: 0, height,
    };
    this.followers.set(owner.id, f);
    return f;
  }

  private remove(f: Follower) {
    this.o.scene.remove(f.mesh, f.shadow);
    f.tag.remove();
    this.followers.delete(f.ownerId);
  }

  private follow(f: Follower, owner: PetOwner, dt: number) {
    // How fast the owner goes, smoothed, so the pet keeps up with a run.
    if (dt > 0) {
      const moved = Math.hypot(owner.x - f.ownerLast.x, owner.z - f.ownerLast.z);
      if (moved < SNAP_DIST) f.ownerSpeed += (moved / dt - f.ownerSpeed) * Math.min(1, dt * 6);
    }
    f.ownerLast = { x: owner.x, z: owner.z };
    // A heart or a cheer makes it glad.
    if (owner.emote !== f.lastEmote) {
      f.lastEmote = owner.emote;
      if (owner.emote === 'heart' || owner.emote === 'cheer') f.happy = Math.max(f.happy, HAPPY_SEC);
    }
    const dx = owner.x - f.x;
    const dz = owner.z - f.z;
    const dist = Math.hypot(dx, dz);
    if (dist > SNAP_DIST) {
      f.x = owner.x - PET_FOLLOW_STOP_DIST;
      f.z = owner.z + 0.2;
      f.state = 'idle';
      f.phase = 0;
      return;
    }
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
    const speed = Math.max(BASE_SPEED, f.ownerSpeed * CATCH_UP);
    const there = dist <= PET_FOLLOW_STOP_DIST + 0.05;
    if (!there) {
      const go = Math.min(left, speed * dt);
      if (left > 1e-3) {
        f.x += ((goal.x - f.x) / left) * go;
        f.z += ((goal.z - f.z) / left) * go;
        if (Math.abs(goal.x - f.x) > 0.02) f.facing = goal.x > f.x ? 1 : -1;
      }
      f.phase += go / HOP_LENGTH;
      return;
    }
    // Arrived: finish the hop in the air, then sit.
    const next = Math.ceil(f.phase - 1e-6);
    f.phase = Math.min(next, f.phase + (speed * dt) / HOP_LENGTH);
    if (f.phase >= next - 1e-6) {
      f.phase = 0;
      f.state = 'idle';
    }
  }

  private draw(f: Follower, visible: boolean, dt: number) {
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
    f.mesh.geometry = this.frames.get(f.pet.species, f.pet.color, happy, true);
    const lift = f.state === 'hopping' || f.phase > 0 ? Math.abs(Math.sin(f.phase * Math.PI)) : 0;
    // Squashed on the ground between hops, stretched in the air.
    const moving = f.state === 'hopping';
    const squash = moving ? (1 - lift) * 0.12 : 0;
    const stretch = moving ? lift * 0.06 : 0;
    const w = petWidth(f.pet.species) * f.facing * (1 + squash * 0.7);
    const h = f.height * (1 - squash + stretch);
    const y = this.o.ground(f.x, f.z);
    f.mesh.position.set(f.x, y + lift * HOP_HEIGHT, f.z);
    f.mesh.scale.set(w, h, 1);
    const s = petWidth(f.pet.species) * 0.42 * (1 - lift * 0.35);
    f.shadow.position.set(f.x, y + 0.015, f.z + 0.02);
    f.shadow.scale.set(s, 1, s * 0.5);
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

  /** Where pets stand, for the minimap or tests. */
  positions(): Array<{ ownerId: string; x: number; z: number; hopping: boolean }> {
    return [...this.followers.values()].map((f) => ({ ownerId: f.ownerId, x: f.x, z: f.z, hopping: f.state === 'hopping' }));
  }

  dispose() {
    for (const f of [...this.followers.values()]) this.remove(f);
    this.hearts.dispose();
    this.material.dispose();
    this.frames.dispose();
  }
}

import type * as THREE from 'three';
import type { RaidHitMeta, SkillCrowdControl } from '@moratorium/shared';
import type { PartyMember } from './priest/party';
import type { SkillVfxEvent } from './skillRuntime';

/** Somewhere other than the practice room to fight in. The scene keeps the classes; the field has the ground, everyone else on it and the camera. */

export interface FieldEnemy {
  id: string;
  label: string;
  /** combat px, like everything in the fight */
  x: number;
  y: number;
  isBoss: boolean;
  bodyRadius: number;
  /** world units */
  height: number;
  picture: THREE.Texture;
  hp: number;
  maxHp: number;
  atk: number;
}

/** The player as the field needs to tell others. */
export interface FieldPlayer {
  x: number;
  y: number;
  facing: 1 | -1;
  /** 0 standing, 1 walking, 2 striking, 3 sliding, 4 leaping */
  anim: number;
  /** how high the feet are, combat px */
  up: number;
  /** 0 to 1 */
  hp: number;
}

/** What the field may ask of the fight going on in it. */
export interface FieldFight {
  readonly camera: THREE.PerspectiveCamera;
  readonly overlay: HTMLElement;
  readonly enemies: ReadonlyArray<{ id: string; x: number; y: number; hp: number; maxHp: number; atk?: number; height: number; isBoss: boolean; mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }>;
  /** Everything under way ends, and these stand here now. */
  begin(enemies: readonly FieldEnemy[]): void;
  /** These come on top of whatever is going on. */
  add(enemy: FieldEnemy): void;
  place(id: string, x: number, y: number): void;
  /** It is over for this one. */
  fall(id: string): void;
  /** An enemy's blow reaches the player. */
  strike(id: string, atk: number): void;
  /** Lets go of everything the player was doing. */
  drop(): void;
  /** The player gets up with this share of their health. */
  raise(hp: number, safe?: boolean): void;
  heal(amount: number): void;
  moveTo(x: number, y: number): void;
  applyCc(id: string, cc: SkillCrowdControl): void;
  canAct(id: string): boolean;
  /** the charm leads this one */
  holds(id: string): boolean;
  /** An effect of someone else's. `allowDim: false`: it never darkens the stage (the field does that itself). */
  show(ev: SkillVfxEvent, opts?: { allowDim?: boolean }): void;
  cancel(tag: string): void;
  sync(tag: string, x: number, y: number, groundY: number, vx: number, groundVy: number): void;
  /** so that a glowing floor shines on them */
  stands(body: THREE.Mesh, material: THREE.MeshBasicMaterial): void;
  /** the picture of an ultimate someone else used */
  cutIn(seat: number, name: string, skillName: string, color: string): void;
  /** the stage goes dark for an ultimate close by; `key` (the caster): its cut-in and its effect darken it once */
  dimUltimate?(durationSec: number, key?: string): void;
  text(at: { x: number; y: number }, up: number, text: string, color: string, size: number): void;
  shake(sec: number): void;
  project(x: number, y: number, z: number): { x: number; y: number; visible: boolean };
}

export interface CombatField {
  readonly scene: THREE.Scene;
  readonly arenaW: number;
  /** how deep the floor is for effects that stop at the wall of a room */
  readonly laneDepth: number;
  readonly fov: number;
  /** trying it out: nobody is weaker here than in the practice room */
  readonly trial: boolean;
  /** the player only watches */
  readonly locked: boolean;
  /** the player lies on the ground */
  readonly down: boolean;
  attach(fight: FieldFight): void;
  /** where one can stand at this x */
  road(x: number): { left: number; right: number; top: number; bottom: number };
  /** height of the ground at a world x */
  heightAt(worldX: number): number;
  step(dt: number, player: FieldPlayer): void;
  playerDown(): void;
  aimCamera(camera: THREE.PerspectiveCamera, dt: number, snap: boolean): void;
  /** the last word on how the player is drawn this frame */
  dress(body: THREE.Mesh, material: THREE.MeshBasicMaterial): void;
  /** the same for an enemy; `frozen` while a hitstop holds it, so its own motion waits too */
  pose(id: string, body: THREE.Mesh, material: THREE.MeshBasicMaterial, frozen?: boolean): void;
  /** the shadow of someone standing here, `height` tall */
  shade(body: THREE.Mesh, picture: THREE.Texture, height: number): void;
  unshade(body: THREE.Mesh): void;
  /** after the picture was drawn: whatever hangs over it */
  hang(): void;
  dispose(): void;

  // ---------- what the player did ----------
  /** the others a heal can reach */
  readonly mates: readonly PartyMember[];
  /** `meta`: how the blow landed, for the enemy's push, stun and fall */
  dealt(id: string, damage: number, meta?: RaidHitMeta): void;
  controlled(id: string, cc: SkillCrowdControl): void;
  moved(id: string, x: number, y: number): void;
  showed(ev: SkillVfxEvent): void;
  canceled(tag: string): void;
  /** a shot that does not simply fly straight on */
  steered(tag: string, x: number, y: number, groundY: number, vx: number, groundVy: number): void;
  ultimate(skillId: string): void;
}

import type * as THREE from 'three';

/** Somewhere other than the practice room to fight in. The scene keeps the classes; the field has the ground, who stands on it and the camera. */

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
  maxHp: number;
  atk: number;
}

/** What the field may ask of the fight going on in it. */
export interface FieldFight {
  readonly camera: THREE.Camera;
  readonly enemies: ReadonlyArray<{ id: string; hp: number; maxHp: number; mesh: THREE.Mesh }>;
  /** Everything under way ends, and these stand here now. */
  begin(enemies: readonly FieldEnemy[], player?: { x: number; y: number }): void;
  /** These come on top of whatever is going on. */
  add(enemies: readonly FieldEnemy[]): void;
  retune(id: string, maxHp: number, atk: number): void;
}

export interface CombatField {
  readonly scene: THREE.Scene;
  readonly arenaW: number;
  /** how deep the floor is for effects that stop at the wall of a room */
  readonly laneDepth: number;
  readonly fov: number;
  /** the player only watches */
  readonly locked: boolean;
  attach(fight: FieldFight): void;
  /** where one can stand at this x */
  road(x: number): { left: number; right: number; top: number; bottom: number };
  /** height of the ground at a world x */
  heightAt(worldX: number): number;
  step(dt: number, player: { x: number; y: number }): void;
  playerDown(): void;
  aimCamera(camera: THREE.PerspectiveCamera, dt: number, snap: boolean): void;
  /** the last word on how the player is drawn this frame */
  dress(body: THREE.Mesh, material: THREE.MeshBasicMaterial): void;
  /** the shadow of someone standing here, `height` tall */
  shade(body: THREE.Mesh, picture: THREE.Texture, height: number): void;
  unshade(body: THREE.Mesh): void;
  dispose(): void;
}

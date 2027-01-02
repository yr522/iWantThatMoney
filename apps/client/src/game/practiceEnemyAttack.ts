import * as THREE from 'three';
import type { EnemyTelegraphView } from './practiceEnemyMotion';

/**
 * Practice room: the nearest enemy strikes at the player every few seconds, so guards and dodges can be tried out.
 * A red circle fills up on the floor where the blow will fall and lands when it is full.
 */

const REST_SEC = 1.6;
const WINDUP_SEC = 0.95;
/** The circle turns bright this long before the blow. */
const WARN_SEC = 0.2;
const RADIUS = 78;
const REACH = 330;
const CALM = 0xd8343f;
const WARN = 0xffb0a0;
/** 「움직이는 적」: one circle per enemy winding up, at most this many at once. */
const TELEGRAPH_POOL = 4;
const BOSS_CALM = 0xb0245f;

export interface AttackingEnemy {
  id: string;
  x: number;
  y: number;
}

interface FloorPlace {
  toWorld(x: number, groundY: number, elev?: number): THREE.Vector3;
  worldScale: number;
  /** floor distance counts depth this much more than width */
  zStretch: number;
}

export class PracticeEnemyAttack {
  enabled = false;
  private rest = REST_SEC;
  private windup = 0;
  private attackerId: string | null = null;
  private at = { x: 0, y: 0 };
  private readonly fill: THREE.Mesh<THREE.CircleGeometry, THREE.MeshBasicMaterial>;
  private readonly rim: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  /**
   * 「움직이는 적」: unit circles scaled to each enemy's blow, geometry shared across the pool. Made on the first circle
   * that has to be drawn, so a place without moving enemies (the raid field) never builds them.
   */
  private unitFill: THREE.CircleGeometry | null = null;
  private unitRim: THREE.RingGeometry | null = null;
  private readonly pool: Array<{ fill: THREE.Mesh<THREE.CircleGeometry, THREE.MeshBasicMaterial>; rim: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial> }> = [];

  constructor(private readonly scene: THREE.Scene, private readonly floor: FloorPlace) {
    const r = RADIUS * floor.worldScale;
    this.fill = this.makeFlat(new THREE.CircleGeometry(r, 40).rotateX(-Math.PI / 2), 0.34);
    this.rim = this.makeFlat(new THREE.RingGeometry(r - 0.06, r, 48).rotateX(-Math.PI / 2), 0.95);
  }

  private ensurePool() {
    if (this.pool.length > 0) return;
    const unitFill = (this.unitFill = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2));
    const unitRim = (this.unitRim = new THREE.RingGeometry(0.93, 1, 48).rotateX(-Math.PI / 2));
    for (let i = 0; i < TELEGRAPH_POOL; i++) this.pool.push({ fill: this.makeFlat(unitFill, 0.34), rim: this.makeFlat(unitRim, 0.95) });
  }

  private makeFlat<G extends THREE.BufferGeometry>(geo: G, opacity: number): THREE.Mesh<G, THREE.MeshBasicMaterial> {
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: CALM, transparent: true, opacity, depthWrite: false }));
    mesh.visible = false;
    mesh.userData.noVfxDepth = true;
    this.scene.add(mesh);
    return mesh;
  }

  /** The moving enemies' circles this frame: the rim at full size, the fill growing to it. Unused ones hide. */
  setTelegraphs(views: readonly EnemyTelegraphView[]) {
    if (views.length > 0) this.ensurePool();
    for (let i = 0; i < this.pool.length; i++) {
      const { fill, rim } = this.pool[i];
      const v = views[i];
      if (!v) {
        fill.visible = rim.visible = false;
        continue;
      }
      const r = v.radius * this.floor.worldScale;
      const grown = r * Math.max(0.001, v.progress);
      const at = this.floor.toWorld(v.x, v.y, 0.04);
      const color = v.warn ? WARN : v.isBoss ? BOSS_CALM : CALM;
      fill.position.copy(at);
      rim.position.copy(at);
      fill.scale.set(grown, 1, grown);
      rim.scale.set(r, 1, r);
      fill.material.color.setHex(color);
      rim.material.color.setHex(color);
      fill.visible = rim.visible = true;
    }
  }

  clearTelegraphs() {
    for (const { fill, rim } of this.pool) fill.visible = rim.visible = false;
  }

  dispose() {
    for (const m of [this.fill, this.rim, ...this.pool.flatMap((p) => [p.fill, p.rim])]) {
      m.removeFromParent();
      m.material.dispose();
    }
    this.fill.geometry.dispose();
    this.rim.geometry.dispose();
    this.unitFill?.dispose();
    this.unitRim?.dispose();
    this.pool.length = 0;
    this.unitFill = this.unitRim = null;
  }

  /** The enemy winding up now, if any. */
  get attacker(): string | null {
    return this.windup > 0 ? this.attackerId : null;
  }

  toggle() {
    this.enabled = !this.enabled;
    this.stop();
  }

  stop() {
    this.windup = 0;
    this.rest = REST_SEC;
    this.attackerId = null;
    this.fill.visible = false;
    this.rim.visible = false;
  }

  /** Returns the enemy whose blow lands this frame and whether the player stands in it. */
  update(dt: number, enemies: readonly AttackingEnemy[], player: { x: number; y: number }, canAct: (id: string) => boolean): { id: string; hit: boolean } | null {
    if (!this.enabled) return null;
    if (this.windup <= 0) {
      this.rest -= dt;
      if (this.rest <= 0) this.begin(enemies, player, canAct);
      return null;
    }
    const id = this.attackerId!;
    if (!canAct(id)) {
      this.stop();
      return null;
    }
    this.windup -= dt;
    if (this.windup <= 0) {
      this.stop();
      return { id, hit: this.distance(player) <= RADIUS };
    }
    this.fill.scale.setScalar(1 - this.windup / WINDUP_SEC);
    const warn = this.windup <= WARN_SEC;
    this.fill.material.color.setHex(warn ? WARN : CALM);
    this.rim.material.color.setHex(warn ? WARN : CALM);
    return null;
  }

  private begin(enemies: readonly AttackingEnemy[], player: { x: number; y: number }, canAct: (id: string) => boolean) {
    this.at = { x: player.x, y: player.y };
    let nearest: AttackingEnemy | null = null;
    for (const e of enemies) {
      if (canAct(e.id) && this.distance(e) <= REACH && (!nearest || this.distance(e) < this.distance(nearest))) nearest = e;
    }
    if (!nearest) {
      this.rest = 0.3;
      return;
    }
    this.attackerId = nearest.id;
    this.windup = WINDUP_SEC;
    for (const m of [this.fill, this.rim]) {
      m.position.copy(this.floor.toWorld(this.at.x, this.at.y, 0.04));
      m.visible = true;
    }
    this.fill.scale.setScalar(0.001);
  }

  private distance(p: { x: number; y: number }): number {
    return Math.hypot(p.x - this.at.x, (p.y - this.at.y) * this.floor.zStretch);
  }
}

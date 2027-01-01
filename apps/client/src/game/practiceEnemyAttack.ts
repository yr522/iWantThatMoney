import * as THREE from 'three';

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

  constructor(scene: THREE.Scene, private readonly floor: FloorPlace) {
    const r = RADIUS * floor.worldScale;
    const make = <G extends THREE.BufferGeometry>(geo: G, opacity: number) => {
      geo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: CALM, transparent: true, opacity, depthWrite: false }));
      mesh.visible = false;
      mesh.userData.noVfxDepth = true;
      scene.add(mesh);
      return mesh;
    };
    this.fill = make(new THREE.CircleGeometry(r, 40), 0.34);
    this.rim = make(new THREE.RingGeometry(r - 0.06, r, 48), 0.95);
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

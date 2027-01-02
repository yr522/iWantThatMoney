import * as THREE from 'three';
import { GROUND_DEPTH_RATIO, type GroundAim } from '@moratorium/shared';
import type { SkillVfxEvent } from '../skillRuntime';
import { ARCHER_CHARM, ArcherCharm, CHARM, type CharmEnemy, type CharmHeart, type CharmWorld } from './archerCharm';

/** 궁수 Q in the practice room: the charmed walk, lean into their blows and go home after, and the heart has a health bar. */

export interface CharmBody extends CharmEnemy {
  homeX: number;
  homeY: number;
  mesh: THREE.Mesh;
}

interface Room {
  overlay: HTMLElement;
  bodies: readonly CharmBody[];
  canAct(id: string): boolean;
  pace(id: string): number;
  /** puts an enemy down here, its shadow too */
  place(id: string, x: number, y: number): void;
  toWorld(x: number, y: number, up: number): THREE.Vector3;
  castVfx(ev: SkillVfxEvent): void;
  text(at: { x: number; y: number }, up: number, text: string, color: string, size: number): void;
  sound(what: 'draw' | 'shoot' | 'land' | 'blow'): void;
  shake(sec: number): void;
  /** what one of its blows costs the heart */
  blowDamage(id: string): number;
  /** whoever was led away goes home by themselves */
  sendsHome: boolean;
}

const WALK_HOME_SPEED = 95;
const SHOT_HEIGHT = 54;
const MUZZLE = 30;
/** the health bar hangs this high, in world units */
const BAR_UP = 2.55;
const LEAN = { far: 0.42, tilt: 0.3 };
const COLOR = 0xff5a7a;

export class PracticeCharm {
  private readonly kit = new ArcherCharm();
  private readonly world: CharmWorld;
  /** led away from where they stood */
  private readonly strayed = new Set<string>();
  /** the lean of each body into its blow (radians); the scene adds it into the pose, so the charm never sets the turn */
  private readonly leans = new Map<string, number>();
  private token = { dropped: false };
  private readonly bar: HTMLDivElement;
  private readonly fill: HTMLDivElement;
  private readonly count: HTMLDivElement;

  constructor(private readonly room: Room) {
    this.bar = document.createElement('div');
    this.bar.style.cssText = 'position:absolute;transform:translate(-50%,-100%);display:none;text-align:center;white-space:nowrap;';
    this.count = document.createElement('div');
    this.count.style.cssText = 'font-size:11px;font-weight:800;color:#FFD3DC;text-shadow:0 1px 3px #000,0 0 2px #3A0614;';
    const track = document.createElement('div');
    track.style.cssText = 'width:84px;height:7px;margin:2px auto 0;background:#2A0A14;border:1px solid #0B0A10;border-radius:3px;overflow:hidden;';
    this.fill = document.createElement('div');
    this.fill.style.cssText = 'width:100%;height:100%;background:#FF5A7A;transition:width .18s ease-out;';
    track.appendChild(this.fill);
    this.bar.append(this.count, track);
    room.overlay.appendChild(this.bar);

    this.world = {
      enemies: () => room.bodies,
      canAct: (id) => room.canAct(id),
      pace: (id) => room.pace(id),
      moveTo: (id, x, y) => {
        this.strayed.add(id);
        room.place(id, x, y);
      },
      damageOf: (id) => room.blowDamage(id),
      charmed: (e) => room.text(e, 2.6, '매혹 ♥', '#FF9DB2', 15),
      loosed: (from, aim, flightSec) => this.loose(from, aim, flightSec),
      landed: (heart) => this.land(heart),
      struck: (heart, _by, damage) => {
        room.text(heart, 2.1, `-${damage}`, '#FFC2CF', 14);
        room.sound('blow');
      },
      ended: (heart) => {
        if (heart.end === 'broken') {
          room.text(heart, 2.2, '하트 파괴', '#FFC2CF', 15);
          room.shake(0.16);
        }
      },
    };
  }

  get drawing(): boolean {
    return this.kit.drawing;
  }

  holds(id: string): boolean {
    return this.kit.holds(id);
  }

  /** How far this body leans into its blow this frame (radians about z); 0 when it is not lunging. */
  leanOf(id: string): number {
    return this.leans.get(id) ?? 0;
  }

  cast(from: { x: number; y: number }, to: { x: number; y: number }, aim: GroundAim, playerMaxHp: number) {
    this.token = { dropped: false };
    const { token } = this;
    this.kit.cast(from, to, playerMaxHp);
    this.room.sound('draw');
    this.room.castVfx({
      kind: 'cast',
      vfxId: 'archer_charm',
      ...from,
      facing: aim.x < 0 ? -1 : 1,
      aim,
      hitbox: { shape: 'box', rangeX: ARCHER_CHARM.range, minX: 0, halfZ: 20 },
      hits: 1,
      intervalSec: 0,
      color: COLOR,
      stillHeld: () => !token.dropped,
    });
  }

  letGo(): boolean {
    this.token.dropped = true;
    return this.kit.letGo();
  }

  step(dt: number) {
    this.kit.step(dt, this.world);
    if (this.room.sendsHome) for (const id of this.strayed) if (!this.holds(id)) this.walkHome(id, dt);
    for (const body of this.room.bodies) this.lean(body);
    const { heart } = this.kit;
    if (heart) {
      this.count.textContent = `♥ ${heart.hp.toLocaleString()}`;
      this.fill.style.width = `${(heart.hp / heart.maxHp) * 100}%`;
    }
  }

  /** Hangs the health bar over the heart. */
  hang(onScreen: (x: number, y: number, z: number) => { x: number; y: number; visible: boolean }) {
    const { heart } = this.kit;
    const at = heart && this.room.toWorld(heart.x, heart.y, BAR_UP);
    const spot = at && onScreen(at.x, at.y, at.z);
    this.bar.style.display = spot?.visible ? 'block' : 'none';
    if (!spot) return;
    this.bar.style.left = `${spot.x}px`;
    this.bar.style.top = `${spot.y}px`;
  }

  clear() {
    this.letGo();
    this.kit.clear();
    this.strayed.clear();
    // a body caught mid-lunge stands back where it is
    for (const body of this.room.bodies) if (this.leans.has(body.id)) body.mesh.position.copy(this.room.toWorld(body.x, body.y, 0));
    this.leans.clear();
  }

  private loose(from: { x: number; y: number }, aim: GroundAim, flightSec: number) {
    const x = from.x + aim.x * MUZZLE;
    const y = from.y + (aim.y * MUZZLE) / GROUND_DEPTH_RATIO;
    this.room.sound('shoot');
    this.room.castVfx({
      kind: 'projectile',
      vfxId: 'archer_charm',
      x,
      y: y - SHOT_HEIGHT,
      groundY: y,
      vx: Math.max(1, CHARM.speed * flightSec - MUZZLE) / flightSec,
      life: flightSec,
      facing: aim.x < 0 ? -1 : 1,
      aim,
    });
  }

  private land(heart: CharmHeart) {
    this.room.sound('land');
    this.room.castVfx({
      kind: 'zone',
      vfxId: 'archer_charm',
      x: heart.x,
      y: heart.y,
      radius: CHARM.radius,
      radiusZ: CHARM.radius / GROUND_DEPTH_RATIO,
      sec: CHARM.sec,
      decoy: () => heart,
    });
  }

  private walkHome(id: string, dt: number) {
    const body = this.room.bodies.find((b) => b.id === id);
    if (!body || !this.room.canAct(id)) return;
    const dx = body.homeX - body.x;
    const dy = body.homeY - body.y;
    const far = Math.hypot(dx, dy * GROUND_DEPTH_RATIO);
    const part = Math.min(1, (WALK_HOME_SPEED * this.room.pace(id) * dt) / Math.max(1e-3, far));
    this.room.place(id, body.x + dx * part, body.y + dy * part);
    if (part === 1) this.strayed.delete(id);
  }

  private lean(body: CharmBody) {
    const { heart } = this.kit;
    const lunge = heart?.holds(body.id) ? heart.lunge(body.id) : 0;
    if (lunge === 0 && !this.leans.has(body.id)) return;
    const at = this.room.toWorld(body.x, body.y, 0);
    if (heart && lunge !== 0) {
      const way = this.room.toWorld(heart.x, heart.y, 0).sub(at).normalize();
      this.leans.set(body.id, -way.x * lunge * LEAN.tilt);
      at.addScaledVector(way, lunge * LEAN.far);
    } else this.leans.delete(body.id);
    body.mesh.position.copy(at);
  }
}

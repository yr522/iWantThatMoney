import * as THREE from 'three';
import type { PartyMember } from './party';

/** 성직자 practice room only: hurt party dummies, and the priest's own health, so that heals have someone to go to. */

const HEIGHT = 1.95;
/** once full, they stay so for this long and then are hurt again */
const WELL_SEC = 3;
const FRIENDS = [
  { id: 'party_1', label: '파티원 1', x: 282, y: 376, hurt: 0.62 },
  { id: 'party_2', label: '파티원 2', x: 470, y: 376, hurt: 0.38 },
  { id: 'party_3', label: '파티원 3', x: 392, y: 484, hurt: 0.74 },
] as const;
const PRIEST_HURT = 0.5;

interface Room {
  scene: THREE.Scene;
  overlay: HTMLElement;
  /** the priest's name tag; the health bar goes under it */
  tag: HTMLElement;
  shadows: boolean;
  drawBody(): HTMLCanvasElement;
  toWorld(x: number, y: number, up: number): THREE.Vector3;
  /** so that a glowing floor shines on them */
  stands(body: THREE.Mesh, material: THREE.MeshBasicMaterial): void;
  priest(): { x: number; y: number };
  healed(at: { x: number; y: number }, amount: number): void;
}

interface Member extends PartyMember {
  hp: number;
  readonly hurt: number;
  well: number;
  readonly fill: HTMLDivElement;
  readonly tag?: { el: HTMLDivElement; x: number; z: number };
}

function healthBar(): { track: HTMLDivElement; fill: HTMLDivElement } {
  const track = document.createElement('div');
  track.style.cssText = 'width:52px;height:6px;margin:2px auto 0;background:#181622;border:1px solid #0B0A10;border-radius:2px;overflow:hidden;';
  const fill = document.createElement('div');
  fill.style.cssText = 'width:100%;height:100%;background:#4ADE80;transition:width .25s ease-out;';
  track.appendChild(fill);
  return { track, fill };
}

export class PracticeParty {
  /** the priest first */
  readonly members: readonly PartyMember[];
  private readonly all: Member[] = [];
  private readonly texture: THREE.CanvasTexture;

  constructor(private readonly room: Room, priestMaxHp: number) {
    this.texture = new THREE.CanvasTexture(room.drawBody());
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.minFilter = this.texture.magFilter = THREE.NearestFilter;

    const own = healthBar();
    room.tag.appendChild(own.track);
    this.join('priest', priestMaxHp, PRIEST_HURT, own.fill, () => room.priest());
    for (const friend of FRIENDS) this.stand(friend, priestMaxHp);
    this.members = this.all;
    this.reset();
  }

  private join(id: string, maxHp: number, hurt: number, fill: HTMLDivElement, at: () => { x: number; y: number }, tag?: Member['tag']) {
    const member: Member = {
      id,
      maxHp,
      hurt,
      hp: maxHp,
      well: 0,
      fill,
      tag,
      at,
      heal: (amount) => {
        member.hp = Math.min(maxHp, member.hp + amount);
        this.room.healed(at(), amount);
      },
    };
    this.all.push(member);
  }

  private stand({ id, label, x, y, hurt }: (typeof FRIENDS)[number], maxHp: number) {
    const { scene, overlay, shadows, toWorld } = this.room;
    const pos = toWorld(x, y, 0);
    const look = new THREE.MeshBasicMaterial({ map: this.texture, transparent: true, alphaTest: 0.1, depthWrite: true, side: THREE.DoubleSide });
    const body = new THREE.Mesh(new THREE.PlaneGeometry((HEIGHT * 64) / 96, HEIGHT).translate(0, HEIGHT / 2, 0), look);
    body.position.copy(pos);
    this.room.stands(body, look);
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.55, 18), new THREE.MeshBasicMaterial({ color: 0x05050a, transparent: true, opacity: 0.48 }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.set(1, 0.55, 1);
    shadow.position.set(pos.x, 0.02, pos.z);
    shadow.visible = shadows;
    shadow.userData.noVfxDepth = true;
    scene.add(body, shadow);

    const el = document.createElement('div');
    el.style.cssText = 'position:absolute;transform:translate(-50%,-100%);white-space:nowrap;text-align:center;';
    const name = document.createElement('div');
    name.textContent = label;
    name.style.cssText = 'font-size:10px;font-weight:700;color:#BBF7D0;text-shadow:0 1px 3px #000,0 0 2px #15101F;';
    const { track, fill } = healthBar();
    el.append(name, track);
    overlay.appendChild(el);
    this.join(id, maxHp, hurt, fill, () => ({ x, y }), { el, x: pos.x, z: pos.z });
  }

  /** An enemy's blow, or a heal from elsewhere, on the priest. */
  changePriest(by: number) {
    const priest = this.all[0];
    priest.hp = Math.max(1, Math.min(priest.maxHp, priest.hp + by));
  }

  update(dt: number) {
    for (const m of this.all) {
      m.well = m.hp >= m.maxHp ? m.well + dt : 0;
      if (m.well >= WELL_SEC) this.hurt(m);
      m.fill.style.width = `${(m.hp / m.maxHp) * 100}%`;
    }
  }

  private hurt(m: Member) {
    m.hp = Math.round(m.maxHp * m.hurt);
    m.well = 0;
  }

  reset() {
    for (const m of this.all) this.hurt(m);
  }

  place(project: (x: number, y: number, z: number) => { x: number; y: number; visible: boolean }) {
    for (const { tag } of this.all) {
      if (!tag) continue;
      const p = project(tag.x, HEIGHT + 0.12, tag.z);
      tag.el.style.display = p.visible ? 'block' : 'none';
      tag.el.style.left = `${p.x}px`;
      tag.el.style.top = `${p.y}px`;
    }
  }
}

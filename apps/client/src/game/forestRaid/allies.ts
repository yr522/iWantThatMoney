import * as T from 'three';
import { raidDepth, raidMetres, type PlazaPlayerSnapshot, type RaidSeat, type StarterClassId } from '@moratorium/shared';
import { bakeAvatarCanvas } from '../avatarRenderer';
import type { FieldFight } from '../combatField';
import type { PartyMember } from '../priest/party';
import type { SkillVfxEvent } from '../skillRuntime';
import { ultimateDimDuration } from '../vfx/stageDim';
import { VfxIn } from './vfxWire';

/** The others of the party on the trail: their bodies, names and effects, and what a heal finds of them. */

const HEIGHT = 2.25;
const LEAN = 0.95;
const COLORS: Record<StarterClassId, string> = { knight: '#9CC4FF', mage: '#D8B4FE', archer: '#FF9DB2', healer: '#FDE68A' };

interface Ground {
  heightAt(worldX: number): number;
  shade(body: T.Mesh, picture: T.Texture, height: number): void;
  unshade(body: T.Mesh): void;
  healed(seat: number, amount: number): void;
  /** where the player here stands */
  self(): { x: number; y: number };
  /** this one's ultimate began to play here: the field decides whether it darkens the stage */
  ultimate(ally: Ally, durationSec: number): void;
}

export class Ally implements PartyMember {
  readonly id: string;
  /** a share of their own health is all that is known, and all a heal needs */
  readonly maxHp = 1000;
  state: RaidSeat['state'] = 'loading';
  seen: RaidSeat | null = null;
  x = 0;
  y = 0;
  private up = 0;
  private time = Math.random() * 4;
  readonly vfx: VfxIn;
  private readonly body: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>;
  private readonly pictures: Record<'idle' | 'walk' | 'attack', T.CanvasTexture[]>;
  private readonly tag = document.createElement('div');
  private readonly fill = document.createElement('div');

  constructor(readonly seat: number, readonly info: PlazaPlayerSnapshot, private readonly fight: FieldFight, scene: T.Scene, private readonly ground: Ground, others: () => readonly Ally[]) {
    this.id = `seat${seat}`;
    const bake = (state: 'idle' | 'walk' | 'attack', frames: number) =>
      Array.from({ length: frames }, (_, i) => {
        const tex = new T.CanvasTexture(bakeAvatarCanvas(info.appearance, state, i));
        tex.colorSpace = T.SRGBColorSpace;
        tex.minFilter = tex.magFilter = T.NearestFilter;
        return tex;
      });
    this.pictures = { idle: bake('idle', 2), walk: bake('walk', 4), attack: bake('attack', 2) };
    this.body = new T.Mesh(
      new T.PlaneGeometry((HEIGHT * 64) / 96, HEIGHT).translate(0, HEIGHT / 2, 0),
      new T.MeshBasicMaterial({ map: this.pictures.idle[0], transparent: true, alphaTest: 0.1, side: T.DoubleSide }),
    );
    this.body.visible = false;
    scene.add(this.body);
    fight.stands(this.body, this.body.material);

    this.tag.style.cssText = `position:absolute;transform:translate(-50%,-100%);display:none;text-align:center;white-space:nowrap;font-size:11px;font-weight:700;color:${COLORS[info.classId]};text-shadow:0 1px 3px #000,0 0 2px #15101F;`;
    const name = document.createElement('div');
    name.textContent = info.nickname;
    const track = document.createElement('div');
    track.style.cssText = 'width:54px;height:6px;margin:2px auto 0;background:#181622;border:1px solid #0B0A10;border-radius:2px;overflow:hidden;';
    this.fill.style.cssText = 'width:100%;height:100%;background:#4ADE80;transition:width .2s ease-out;';
    track.append(this.fill);
    this.tag.append(name, track);
    fight.overlay.append(this.tag);

    // the stage is darkened by the field, where the cut-in of the same ultimate is also heard
    const shower = {
      show: (ev: SkillVfxEvent) => {
        fight.show(ev, { allowDim: false });
        const sec = ultimateDimDuration(ev);
        if (sec > 0) ground.ultimate(this, sec);
      },
      cancel: (tag: string) => fight.cancel(tag),
      sync: (tag: string, x: number, y: number, groundY: number, vx: number, groundVy: number) => fight.sync(tag, x, y, groundY, vx, groundVy),
    };
    this.vfx = new VfxIn(seat, shower, () => this.at(), (x, y) => {
      const all = [() => ground.self(), ...others().map((o) => () => o.at())];
      const far = (who: () => { x: number; y: number }) => Math.hypot(who().x - x, who().y - y);
      return all.reduce((a, b) => (far(b) < far(a) ? b : a));
    });
  }

  get hp(): number {
    return this.state === 'fighting' ? (this.seen?.hp ?? 0) * this.maxHp : 0;
  }

  at() {
    return { x: this.x, y: this.y };
  }

  heal(amount: number) {
    this.ground.healed(this.seat, amount);
    this.fight.text(this, 2.5, `+${amount}`, '#86EFAC', 14);
  }

  hear(seat: RaidSeat) {
    const far = Math.hypot(seat.x - this.x, seat.y - this.y) > 420;
    if (this.state === 'loading' || far) [this.x, this.y] = [seat.x, seat.y];
    this.seen = seat;
    this.state = seat.state;
  }

  step(dt: number, follow: number) {
    const { seen, body } = this;
    this.vfx.step(dt);
    body.visible = seen !== null && this.state !== 'loading';
    if (!seen || !body.visible) return;
    const part = 1 - Math.exp(-dt * follow);
    this.x += (seen.x - this.x) * part;
    this.y += (seen.y - this.y) * part;
    this.up += (seen.up - this.up) * part;
    this.time += dt * (seen.anim === 1 ? 9 : 3);
    const down = this.state === 'down';
    const frame = Math.floor(this.time);
    const kind = down ? 'idle' : seen.anim === 1 ? 'walk' : seen.anim === 2 ? 'attack' : 'idle';
    body.material.map = this.pictures[kind][frame % this.pictures[kind].length];
    const x = raidMetres(this.x);
    body.position.set(x, this.ground.heightAt(x) + this.up / 45 + (down ? 0.25 : 0), raidDepth(this.y));
    body.scale.x = seen.face;
    const lean = down ? 1.45 * seen.face : seen.anim === 3 ? LEAN * seen.face : seen.anim === 4 ? -0.3 * seen.face : 0;
    body.rotation.z += (lean - body.rotation.z) * Math.min(1, dt * 20);
    body.material.opacity = this.state === 'away' ? 0.45 : 1;
    body.material.color.setScalar(down ? 0.6 : 1);
    this.fill.style.width = `${Math.round(seen.hp * 100)}%`;
    this.ground.shade(body, body.material.map, HEIGHT);
  }

  hang() {
    const { x, y, z } = this.body.position;
    const at = this.fight.project(x, y + (this.state === 'down' ? 1.1 : 2.38), z);
    const shown = this.body.visible && at.visible;
    this.tag.style.display = shown ? 'block' : 'none';
    if (!shown) return;
    this.tag.style.left = `${at.x}px`;
    this.tag.style.top = `${at.y}px`;
  }

  dispose() {
    this.ground.unshade(this.body);
    this.body.removeFromParent();
    this.body.geometry.dispose();
    this.body.material.dispose();
    for (const tex of Object.values(this.pictures).flat()) tex.dispose();
    this.tag.remove();
  }
}

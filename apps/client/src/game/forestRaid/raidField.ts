import * as T from 'three';
import { ARENA_W, DUNGEON_ZONES, ROAD_BOTTOM_Y, ROAD_TOP_Y } from '@moratorium/shared';
import type { CombatField, FieldEnemy, FieldFight } from '../combatField';
import { FieldShadows } from '../fieldShadows';
import { stages, centre, width, elevation, smooth, statScale, type Kind } from './layout';
import { woods, plane, picture, glow } from './woods';

/** The forest trail as somewhere to fight: who stands where, when the way opens, the boss's entrance and exit, and the camera. */

export type Phase = 'walk' | 'clear' | 'arrival' | 'fight' | 'departure' | 'exit' | 'done';

const data = DUNGEON_ZONES.zone1_forest;
const { sin, cos, PI } = Math;
const clamp = T.MathUtils.clamp;
const PX = 45; // combat px in a metre
const DEPTH_PX = PX / 1.35;
const ORIGIN_X = ARENA_W / 2;
const ORIGIN_Z = (ROAD_TOP_Y + ROAD_BOTTOM_Y) / 2;
const px = (x: number, z: number) => ({ x: ORIGIN_X + x * PX, y: ORIGIN_Z + z * DEPTH_PX });
const metres = (x: number) => (x - ORIGIN_X) / PX;

const LOOK: Record<Kind, { label: string; height: number; bodyRadius: number }> = {
  slime: { label: '초원 슬라임', height: 1.36, bodyRadius: 16 },
  goblin: { label: '도토리 고블린', height: 2.04, bodyRadius: 18 },
  chief: { label: '도토리 고블린 대장', height: 2.84, bodyRadius: 28 },
  boar: { label: data.bossTitle, height: 4.4, bodyRadius: 50 },
};
const BOSS_X = 97;
const BOSS_ID = 'e3_0';

export function enemyStats(kind: Kind, party: number) {
  const s = statScale(party);
  const boss = kind === 'boar';
  const w = kind === 'chief' ? 1.8 : kind === 'slime' ? 0.9 : 1.1;
  return {
    hp: Math.round((boss ? data.bossBaseHp : data.mobBaseHp * w) * s.hp),
    atk: Math.round((boss ? data.bossBaseAtk : data.mobBaseAtk * w) * s.atk),
    def: Math.round((boss ? 80 : 25 * w) * s.def),
  };
}

export class RaidField implements CombatField {
  readonly arenaW = ORIGIN_X + 112 * PX;
  readonly laneDepth = 900; // no wall behind the trail
  readonly fov = 39;
  index = 0;
  phase: Phase = 'walk';
  party = 1;
  private fight!: FieldFight;
  private time = 0;
  private elapsed = 0;
  private focus = 4;
  private player = { x: 0, z: 0 };
  private readonly shadows: FieldShadows;
  private readonly cast = new Map<T.Mesh, T.Mesh>();
  private readonly boss: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>;
  private readonly flash: T.Sprite;
  private readonly ring: T.Mesh<T.RingGeometry, T.MeshBasicMaterial>;
  private readonly sparks: T.InstancedMesh;
  private readonly gate = new T.Group();
  private readonly aura: T.Sprite;
  private readonly matrix = new T.Matrix4();

  static async load(onChange: () => void): Promise<RaidField> {
    const scene = new T.Scene();
    const [air, slime, goblin, boar] = await Promise.all([
      woods(scene),
      picture(data.mobs[0].spriteUrl!),
      picture(data.mobs[1].spriteUrl!),
      picture(data.boss.spriteUrl!),
    ]);
    air(0, 36); // puts the falls and the foam in place; out of sight they are not moved
    // glows, dust and mist hide no effect behind them
    scene.traverse((o) => {
      const see = o instanceof T.Mesh && (Array.isArray(o.material) ? o.material : [o.material]).some((m: T.Material) => m.transparent);
      if (see || o instanceof T.Sprite || o instanceof T.Points) o.userData.noVfxDepth = true;
    });
    return new RaidField(scene, air, { slime, goblin, chief: goblin, boar }, onChange);
  }

  private constructor(
    readonly scene: T.Scene,
    private readonly air: (time: number, focus: number) => void,
    private readonly pictures: Record<Kind, T.Texture>,
    private readonly onChange: () => void,
  ) {
    this.shadows = new FieldShadows(scene, plane);
    this.shadows.setStrength(0.73);
    const add = <O extends T.Object3D>(o: O, x: number, y: number, z: number) => {
      o.position.set(x, y, z);
      o.userData.noVfxDepth = true;
      scene.add(o);
      return o;
    };
    const soft = glow();
    const light = (color: string) => new T.Sprite(new T.SpriteMaterial({ map: soft, color, depthWrite: false, blending: T.AdditiveBlending }));
    this.boss = add(
      new T.Mesh(plane, new T.MeshBasicMaterial({ map: pictures.boar, transparent: true, side: T.DoubleSide, forceSinglePass: true, alphaTest: 0.15 })),
      BOSS_X, 0, 0,
    );
    this.boss.renderOrder = 2;
    this.flash = add(light('#fff2ae'), BOSS_X, 6, 1);
    this.ring = add(
      new T.Mesh(new T.RingGeometry(0.94, 1, 72), new T.MeshBasicMaterial({ color: 0xffdf9b, transparent: true, side: T.DoubleSide, depthWrite: false })),
      BOSS_X, 4.98, 0,
    );
    this.ring.rotation.x = -PI / 2;
    this.sparks = add(new T.InstancedMesh(new T.OctahedronGeometry(0.065), new T.MeshBasicMaterial({ color: '#ffef9a' }), 128), 0, 0, 0);
    this.sparks.frustumCulled = false;
    for (const r of [1.6, 1.75]) this.gate.add(new T.Mesh(new T.TorusGeometry(r, 0.026, 6, 80), new T.MeshBasicMaterial({ color: '#fffab8' })));
    this.aura = light('#94ffe5');
    this.gate.add(this.aura);
    add(this.gate, 104, 6.8, 0);
  }

  get locked() {
    return this.phase === 'arrival' || this.phase === 'departure' || this.phase === 'done';
  }

  attach(fight: FieldFight) {
    this.fight = fight;
    this.jump(0);
  }

  /** Starts this part over, with everyone back in place. */
  jump(index: number) {
    this.index = index;
    const { start } = stages[index];
    this.focus = start + 4;
    this.player = { x: start, z: centre(start) };
    this.fight.begin(index === 3 ? [] : this.spawns(index), px(start, centre(start)));
    this.set(index === 3 ? 'arrival' : 'walk');
  }

  skipFilm() {
    if (this.phase === 'arrival') this.startBossFight();
    else if (this.phase === 'departure') this.set('exit');
  }

  setParty(count: number) {
    this.party = count;
    for (const { id } of this.fight.enemies) {
      const [stage, n] = id.slice(1).split('_').map(Number);
      const s = enemyStats(stages[stage].spawns[n][0], count);
      this.fight.retune(id, s.hp, s.atk);
    }
    this.onChange();
  }

  get bossLeft(): number {
    const b = this.fight.enemies.find((e) => e.id === BOSS_ID);
    return b ? b.hp / b.maxHp : 0;
  }

  /** The enemy under this point of the screen (-1 to 1 both ways). */
  enemyAt(at: T.Vector2) {
    const ray = new T.Raycaster();
    ray.setFromCamera(at, this.fight.camera);
    const hit = ray.intersectObjects(this.fight.enemies.map((e) => e.mesh))[0];
    const enemy = this.fight.enemies.find((e) => e.mesh === hit?.object);
    if (!enemy) return null;
    const [stage, n] = enemy.id.slice(1).split('_').map(Number);
    const kind = stages[stage].spawns[n][0];
    return { label: LOOK[kind].label, left: enemy.hp, ...enemyStats(kind, this.party) };
  }

  private spawns(index: number): FieldEnemy[] {
    return stages[index].spawns.map(([kind, x, z], n) => {
      const { hp, atk } = enemyStats(kind, this.party);
      return { id: `e${index}_${n}`, ...LOOK[kind], ...px(x, centre(x) + z), isBoss: kind === 'boar', picture: this.pictures[kind], maxHp: hp, atk };
    });
  }

  private set(next: Phase) {
    this.phase = next;
    this.elapsed = 0;
    this.onChange();
  }

  private startBossFight() {
    this.fight.add(this.spawns(3));
    this.set('fight');
  }

  road(x: number) {
    const stage = stages[this.index];
    const from = stage.start - 1;
    const to = this.phase === 'clear' ? stages[this.index + 1].start : stage.end;
    const at = clamp(metres(x), from, to);
    return { left: px(from, 0).x, right: px(to, 0).x, top: px(0, centre(at) - width(at)).y, bottom: px(0, centre(at) + width(at)).y };
  }

  heightAt(x: number) {
    return elevation(x) + 0.03 + 0.07 * smooth((x - 86) / 2); // over the paving of the clearing
  }

  playerDown() {
    this.jump(this.index);
  }

  step(dt: number, at: { x: number; y: number }) {
    this.time += dt;
    this.elapsed += dt;
    const x = metres(at.x);
    const z = (at.y - ORIGIN_Z) / DEPTH_PX;
    this.player = { x, z };
    const left = this.fight.enemies.length;
    if (this.phase === 'walk' && left === 0) {
      this.set('clear');
      if (this.index < 2) this.fight.add(this.spawns(this.index + 1)); // seen from afar
    } else if (this.phase === 'clear' && x >= stages[this.index + 1].start - 0.05) {
      this.index++;
      this.set(this.index === 3 ? 'arrival' : 'walk');
    } else if (this.phase === 'arrival' && this.elapsed >= 3.8) this.startBossFight();
    else if (this.phase === 'fight' && left === 0) this.set('departure');
    else if (this.phase === 'departure' && this.elapsed >= 3.6) this.set('exit');
    else if (this.phase === 'exit' && x >= 103 && Math.abs(z) < 2) this.set('done');
    this.showBossFilm();
    this.air(this.time, this.focus);
  }

  private showBossFilm() {
    const { elapsed, time, boss, gate, ring, flash, sparks } = this;
    const entering = this.phase === 'arrival';
    const leaving = this.phase === 'departure';
    const done = this.phase === 'done' ? smooth(elapsed / 1.1) : 0;
    const jumpT = smooth((elapsed - 0.32) / 1.26);
    const vanish = leaving ? smooth((elapsed - 0.65) / 1.3) : 0;
    const slam = this.slam;
    boss.visible = (entering || leaving) && vanish < 1;
    if (boss.visible) {
      const { height } = LOOK.boar;
      const s = height * (1 + 0.018 * sin(time * 2) - 0.12 * Math.exp(-Math.abs(slam) * 9));
      const image = this.pictures.boar.image as { width: number; height: number };
      boss.scale.set((s * image.width) / image.height, s, 1);
      const x = BOSS_X + (entering ? 12 * (1 - jumpT) : 0);
      boss.position.set(x, this.heightAt(x) + (entering ? sin(PI * jumpT) * 2.25 : vanish * 0.9), 0);
      boss.material.opacity = 1 - vanish;
      boss.material.color.setScalar(1 + vanish * 4);
      this.shade(boss, this.pictures.boar, 1);
    } else this.unshade(boss);

    this.aura.scale.set(4.8 + 5 * sin(PI * done), 5.8 + 4 * sin(PI * done), 1);
    const open = leaving ? smooth((elapsed - 1.9) / 1.2) : this.phase === 'done' ? 1 - smooth((elapsed - 0.9) / 0.7) : this.phase === 'exit' ? 1 : 0;
    gate.visible = open > 0;
    if (open > 0) gate.scale.setScalar(open * (1 + 0.03 * sin(time * 3)));

    ring.visible = flash.visible = sparks.visible = slam >= 0 && slam < 2.5;
    if (!sparks.visible) return;
    ring.scale.setScalar(Math.max(0.001, 6 * smooth(slam / 0.9)));
    ring.material.opacity = 1 - smooth(slam / 0.9);
    flash.scale.setScalar(leaving ? 9 : 6);
    flash.material.opacity = 1 - smooth(slam / (leaving ? 1.2 : 0.46));
    for (let i = 0; i < sparks.count; i++) {
      const a = i * 2.4;
      const p = clamp((slam - (i % 8) * 0.035) / (leaving ? 2.1 : 1.1), 0, 1);
      const r = leaving ? 2 + p * 2 : 1 + 5 * p;
      const y = leaving ? 8 * p : sin(PI * p) * (0.38 + (i % 4) * 0.28);
      const size = sin(PI * p) * (0.35 + (i % 3) * 0.18);
      sparks.setMatrixAt(i, this.matrix.makeScale(size, size * 1.6, size).setPosition(BOSS_X + r * cos(a), 5 + y, r * sin(a)));
    }
    sparks.instanceMatrix.needsUpdate = true;
  }

  /** seconds since the boss landed, or since it began to fade */
  private get slam(): number {
    return this.phase === 'arrival' ? this.elapsed - 1.58 : this.phase === 'departure' ? this.elapsed - 1 : 10;
  }

  aimCamera(camera: T.PerspectiveCamera, dt: number, snap: boolean) {
    const { elapsed, slam } = this;
    const zoom =
      this.phase === 'arrival'
        ? smooth(elapsed / 0.98) * (1 - smooth((elapsed - 2.9) / 0.9))
        : this.phase === 'departure'
          ? smooth(elapsed / 0.7) * (1 - smooth((elapsed - 2.15) / 1.45))
          : 0;
    const arena = this.index === 3;
    const { x } = this.player;
    const look = arena ? clamp(93, x - 6, x + 7.8) : x + 4.7; // the player stays in the picture at either end
    this.focus += (look - this.focus) * (snap ? 1 : 1 - Math.exp(-dt * 5));
    const cx = this.focus + (BOSS_X - this.focus) * zoom;
    const cy = elevation(cx) + 1.15 + zoom * 0.62;
    const cz = centre(cx);
    const distance = ((arena ? 21 : 17) - zoom * 10) * Math.max(1, 1.36 / camera.aspect);
    const shake = slam > 0 && slam < 0.55 ? 0.28 * sin(slam * 44) * Math.exp(-6 * slam) : 0;
    camera.position.set(cx - zoom * 2, cy + distance * (0.48 - zoom * 0.32) + shake, cz + distance * 0.88);
    camera.lookAt(cx, cy + shake * 0.5, cz);
  }

  dress(body: T.Mesh, material: T.MeshBasicMaterial) {
    const gone = this.phase === 'done' ? smooth(this.elapsed / 1.1) : 0;
    body.visible = gone < 1;
    body.scale.y = 1 - gone * 0.8;
    if (gone === 0) return;
    body.scale.x *= 1 - gone * 0.8;
    body.position.x += (104 - body.position.x) * gone;
    body.position.z *= 1 - gone;
    body.position.y += gone * 1.15;
    material.opacity = 1 - gone;
  }

  shade(body: T.Mesh, pic: T.Texture, height: number) {
    let shadow = this.cast.get(body);
    const { x, z } = body.position;
    const ground = { y: this.heightAt(x), slopeX: (elevation(x + 0.1) - elevation(x - 0.1)) * 5, slopeZ: 0 };
    if (!shadow) {
      shadow = this.shadows.cast(pic, 1, 1, x, z, ground);
      shadow.userData.noVfxDepth = true;
      this.cast.set(body, shadow);
    }
    const image = pic.image as { width: number; height: number };
    shadow.visible = body.visible;
    shadow.material = this.shadows.material(pic);
    this.shadows.place(shadow, ((height * image.width) / image.height) * body.scale.x * (body === this.boss ? image.height / image.width : 1), height * body.scale.y, x, z, ground);
  }

  unshade(body: T.Mesh) {
    this.cast.get(body)?.removeFromParent();
    this.cast.delete(body);
  }

  dispose() {
    this.shadows.dispose();
  }
}

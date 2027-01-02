import type { StarterClassId } from '@moratorium/shared';
import * as THREE from 'three';
import type { AvatarAppearance, ClassSkillDef, DungeonZoneDef, WorldEnemy } from '@moratorium/shared';
import { ROAD_BOTTOM_Y, ROAD_TOP_Y, telegraphSec } from '@moratorium/shared';
import type { Fighter, HuntEngine, HuntView, LootShow, Mate, Projectile } from '../../hunt/huntEngine';
import { audioManager } from '../audioManager';
import { bakeAvatarCanvas } from '../avatarRenderer';
import { CLASS_IMPACT, classifyHitTier, CombatCameraRig } from '../combatFeel';
import { FieldShadows } from '../fieldShadows';
import { FAST_FRAME_MS, graphicsPreset } from '../graphicsQuality';
import { HuntControls, type DungeonHudSnapshot, type HuntScene, type LootNotification } from '../huntScene';
import { FighterKits } from '../fighterKits';
import { warmUpClass } from '../vfx/warmUpClass';
import { pictureUrl } from '../pictures';
import { castSkill, SkillRuntime, type CrowdControlSink, type SkillHost, type SkillVfxEvent } from '../skillRuntime';
import { ShaderKeeper } from '../shaderKeeper';
import { SolarisVfx3D } from '../vfx/SolarisVfx3D';
import { HuntFx } from './huntFx';
import { HuntOverlay } from './huntOverlay';
import { MIRROR_LAYER } from './roadMirror';
import { RoadScenery } from './roadScenery';
import { DEPTH, ORIGIN_X, ORIGIN_Y, PX, toX, toZ } from './space';
import { markFrame } from '../frameRate';

/** After a pause of the page, movement goes on from here instead of jumping. */
const MAX_FRAME_SEC = 0.1;
const HUD_EMIT_SEC = 0.08;

const PERSON_H = 2.35;
const PERSON_W = PERSON_H * (64 / 96);
/** Zone data gives enemies in px of the flat road, where people were drawn larger. */
const ENEMY_PX = 1 / 50;
/** Enemy pictures have their feet a little above the lower edge. */
const ENEMY_SINK = 0.04;
/** A body off the ground casts a smaller shadow, by metres of lift. */
const LIFT_SHADE = 0.35;
/** People and enemies keep their own colours next to a lamp, and never vanish in the dark. */
const FIGHTER_LIGHT = { cap: 1.08, glow: 0.78 };

/** Camera: metres from the road, height, downward tilt, and how wide a stretch of road it shows. */
const WIDE = { dist: 13.6, height: 4.3, tilt: 8.8, fov: 39, width: 0 };
const UPRIGHT = { dist: 17, height: 5.6, tilt: 10, fov: 39, width: 10.5 };

type Pose = 'idle' | 'walk' | 'attack';

interface Person {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  shadow: THREE.Mesh | null;
  pictures: Record<string, THREE.Texture>;
  animTimer: number;
}

interface EnemyView {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  /** None until the picture has arrived. */
  shadow: THREE.Mesh | null;
  picture: string;
  name: string;
  height: number;
  aspect: number;
  hurtFlash: number;
  squash: number;
  walk: number;
  lastX: number;
  lastY: number;
}

interface LootDrop extends LootShow { id: string; z: number; vx: number; vz: number; age: number }

/**
 * Shows a hunt on an endless 3D road and passes on what the player presses. The hunt itself goes on without it
 * (hunt/huntEngine.ts). What stands along the road is in stages.ts, how it is laid out in roadside.ts.
 */
/** The part of three.js's own programs used here; its types leave it out. */
interface Program { isReady(): boolean; getUniforms(): unknown }

export class HuntRoadScene implements HuntView, HuntScene {
  private readonly zone: DungeonZoneDef;
  private readonly preset = graphicsPreset();
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(WIDE.fov, 1, 0.3, 340);
  private readonly unitPlane = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  private readonly shadows = new FieldShadows(this.scene, this.unitPlane);
  private readonly scenery: RoadScenery;
  private readonly fx: HuntFx;
  private readonly shaders: ShaderKeeper;
  private readonly overlay = new HuntOverlay(this.camera);
  private readonly vfx: SolarisVfx3D;
  private readonly controls: HuntControls;
  readonly backdropReady: Promise<void>;

  private readonly own: Person;
  private readonly allies = new Map<Fighter, Person>();
  private readonly mates = new Map<Mate, Person>();
  /** What companions and other players do, to look at. */
  private readonly kits: FighterKits;
  private readonly enemies = new Map<string, EnemyView>();
  private readonly enemyPictures = new Map<string, THREE.Texture>();
  private readonly unseen = new THREE.DataTexture(new Uint8Array(4), 1, 1);
  private readonly shots = new Map<Projectile, THREE.Mesh>();
  private loots: LootDrop[] = [];
  private lootSeq = 0;
  private recentLoot: LootNotification | null = null;
  private recentLootTimer = 0;

  private shownScrollX: number;
  private shownFightSec: number;
  /** Shakes and pushes on real time: the hunt's own hit-stop already holds the fight, the camera keeps moving. */
  private readonly cameraRig = new CombatCameraRig();
  /** `hit` plays the player's own impact by its weight, so the engine's plain hit sound stays quiet */
  readonly soundsOwnHits = true;
  /** the camera's own fov, before a blow narrows it for a moment */
  private baseFov = WIDE.fov;
  private view = WIDE;
  private focusX: number;
  private time = 0;
  private lastFrame = 0;
  private started = false;
  /** A new size empties the canvas: the next picture may not be skipped. */
  private wiped = false;
  private hudTimer = 0;
  private frame = 0;
  private uiHidden = false;
  private destroyed = false;
  private failed = false;

  /** Behind another tab nothing is drawn, so nothing to draw may pile up. */
  private readonly onVisibility = () => this.engine.setView(document.hidden ? null : this);
  private readonly onContextLost = (e: Event) => {
    e.preventDefault();
    this.fail('context lost');
  };

  constructor(
    private readonly hostEl: HTMLElement,
    private readonly engine: HuntEngine,
    private readonly self: { nickname: string; appearance: AvatarAppearance },
    private readonly o: { onHud: (snap: DungeonHudSnapshot) => void; /** 3D cannot go on; called once. */ onFailure: (why: unknown) => void },
  ) {
    this.zone = engine.zone;
    this.shownScrollX = engine.world.scrollX;
    this.shownFightSec = engine.fightSec;
    this.renderer = new THREE.WebGLRenderer({
      // On dense screens the pixel art's own steps are far larger than what this would smooth.
      antialias: this.pixelRatio() < 1.5,
      stencil: this.preset.shadows,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none;';
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
    hostEl.innerHTML = '';
    hostEl.append(this.renderer.domElement, this.overlay.canvas);

    this.shaders = new ShaderKeeper(this.renderer);
    this.fx = new HuntFx(this.scene, this.shaders);
    this.vfx = new SolarisVfx3D(this.renderer, this.shaders, { worldScale: PX, originX: ORIGIN_X, originZ: ORIGIN_Y, zStretch: DEPTH, laneDepth: ROAD_BOTTOM_Y - ROAD_TOP_Y });
    this.scenery = new RoadScenery(this.scene, this.unitPlane, this.shadows, this.zone.id, this.preset, (z) => this.reach(z), this.renderer);
    // Beside the road: nothing there hides a skill.
    this.scenery.group.userData.noVfxDepth = true;
    this.focusX = this.wantedFocus();
    this.own = this.createPerson(self.appearance, 0);
    this.kits = new FighterKits(engine, (f) => ({
      ring: (x, y, r, c) => this.ring(x, y, r, c),
      spark: (x, y, c, n) => this.spark(x, y, c, n),
      crescent: (x, y, r, i, o) => this.crescent(x, y, r, i, o, f.facing),
      afterimage: () => this.afterimage(f.x, f.y),
      text: (x, y, s, c) => this.text(x, y, s, c),
      // Someone else's hits must not shake this screen.
      shake: () => {},
      // companions and other players use their ultimates all the time: only the player's own darken the road
      castVfx: (ev) => this.castVfx(ev, { allowDim: false }),
      cancelVfx: (tag) => this.cancelVfx(tag),
    }));
    this.controls = new HuntControls(engine);
    this.scene.matrixWorldAutoUpdate = false; // once a frame is enough for all passes, see draw()
    this.backdropReady = Promise.all([this.scenery.ready, this.loadEnemyPictures()]).then(() => this.warmUp());
  }

  private pixelRatio(): number {
    return Math.min(window.devicePixelRatio || 1, this.preset.maxPixelRatio);
  }

  private fail(why: unknown) {
    if (this.destroyed || this.failed) return;
    this.failed = true;
    cancelAnimationFrame(this.frame);
    this.o.onFailure(why);
  }

  /** Has the shaders built while the loading screen still shows. */
  private async warmUp() {
    // On a slow line the fight is on screen already; it builds them as it goes.
    if (this.destroyed || this.failed || this.started) return;
    this.fit();
    this.placeCamera(0);
    this.scenery.update(0, this.shownScrollX * PX, { x: this.focusX, y: 0, z: 0 }, this.camera);
    this.fx.beginMarks();
    const fx = this.fx.rehearse();
    const materials = [...this.renderer.compile(this.scene, this.camera), ...this.vfx.prepare()];
    for (const classId of new Set([this.engine.classId, ...this.engine.companions.map((c) => c.preset.classId), ...this.engine.mates.map((m) => m.member.classId)])) warmUpClass(this.vfx, classId, { x: ORIGIN_X, y: ORIGIN_Y });
    fx.done();
    // Not `compileAsync`: that one trips over materials gone in the meantime, as when the player leaves while this loads.
    const programs = () => materials.flatMap((m) => [...((this.renderer.properties.get(m) as { programs?: Map<string, Program> }).programs?.values() ?? [])]);
    const gone = () => this.destroyed || this.failed || this.started;
    while (!gone() && programs().some((p) => !p.isReady())) await new Promise((r) => setTimeout(r, 10));
    if (gone()) return;
    // The first use of a shader waits for the graphics card, and so does that of a picture.
    for (const p of programs()) p.getUniforms();
    for (const m of materials) if (m instanceof THREE.MeshBasicMaterial && m.map) this.renderer.initTexture(m.map);
    for (const tex of this.enemyPictures.values()) this.renderer.initTexture(tex);
  }

  private fit() {
    this.resize(this.hostEl.clientWidth || window.innerWidth, this.hostEl.clientHeight || window.innerHeight);
  }

  init() {
    this.started = true;
    audioManager.warmCombat();
    this.fit();
    document.addEventListener('visibilitychange', this.onVisibility);
    this.onVisibility();
    this.emitHud();
    this.lastFrame = performance.now();
    this.frame = requestAnimationFrame(this.loop);
  }

  private async loadEnemyPictures() {
    const loader = new THREE.TextureLoader();
    const sources = new Set([this.zone.boss, ...this.zone.mobs].map((m) => m.spriteUrl));
    await Promise.all([...sources].map(async (src) => {
      try {
        const tex = await loader.loadAsync(pictureUrl(src));
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.magFilter = THREE.NearestFilter;
        tex.anisotropy = 4;
        if (this.destroyed) tex.dispose();
        else this.enemyPictures.set(src, tex);
      } catch {
        if (!this.destroyed) this.enemyPictures.set(src, blobTexture());
      }
    }));
  }

  // ---------- camera ----------

  resize(width: number, height: number) {
    if (this.destroyed) return;
    const w = Math.max(1, Math.round(width));
    const h = Math.max(1, Math.round(height));
    const ratio = this.pixelRatio();
    this.view = w < h ? UPRIGHT : WIDE;
    this.camera.aspect = w / h;
    // Upright phones: wide enough for the player and what they fight, however tall that makes the view.
    const forWidth = this.view.width ? (Math.atan(this.view.width / 2 / this.view.dist / this.camera.aspect) * 360) / Math.PI : 0;
    this.baseFov = Math.min(68, Math.max(this.view.fov, forWidth));
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h, false);
    this.wiped = true;
    this.vfx.setViewport(w, h);
    this.overlay.resize(w, h, Math.min(window.devicePixelRatio || 1, 2));
    // The tall view of an upright phone would show where the close-up plants are cut off.
    this.scenery.reshape(this.view === WIDE, w * ratio, h * ratio);
  }

  /** Half the width seen at depth z. */
  private reach(z: number): number {
    const away = Math.max(1, this.view.dist - z);
    // the camera's own fov: a blow's brief narrowing must not move the road's edges
    return away * Math.tan((this.baseFov * Math.PI) / 360) * this.camera.aspect * 1.08;
  }

  /** A little ahead of the player, where the enemies come from. */
  private wantedFocus(): number {
    const upright = this.view === UPRIGHT;
    return toX(Math.max(upright ? 200 : 430, Math.min(upright ? 900 : 690, this.engine.x + (upright ? 75 : 120))));
  }

  private placeCamera(dt: number) {
    this.focusX += (this.wantedFocus() - this.focusX) * (1 - Math.exp(-dt * 3.2));
    // Wherever the player walks by hand, they stay in sight.
    const x = toX(this.engine.x);
    const room = Math.max(1, this.reach(toZ(this.engine.y)) / 1.08 - 1.4);
    this.focusX = Math.max(x - room, Math.min(x + room, this.focusX));
    this.camera.position.set(this.focusX, this.view.height, this.view.dist);
    this.camera.rotation.set((-this.view.tilt * Math.PI) / 180, 0, 0);
    this.cameraRig.sample(dt);
    this.cameraRig.applyToCamera(this.camera, this.baseFov, 'euler');
    this.camera.updateMatrixWorld();
  }

  // ---------- people ----------

  /** An upright picture on the road, lit like the land around it. */
  private addFighter(map: THREE.Texture, alphaTest: number) {
    const mat = this.scenery.light.patch(new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest, side: THREE.DoubleSide, forceSinglePass: true }), { ...FIGHTER_LIGHT, rim: this.preset.rim });
    const mesh = new THREE.Mesh(this.unitPlane, mat);
    mesh.renderOrder = 3;
    mesh.layers.enable(MIRROR_LAYER);
    this.scene.add(mesh);
    return { mesh, mat };
  }

  private createPerson(appearance: AvatarAppearance, seat: number): Person {
    const pictures: Record<string, THREE.Texture> = {};
    const poses: [Pose, number][] = [['idle', 2], ['walk', 4], ['attack', 2]];
    for (const [pose, frames] of poses) {
      for (let f = 0; f < frames; f++) {
        const tex = new THREE.CanvasTexture(bakeAvatarCanvas(appearance, pose, f));
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        tex.generateMipmaps = false;
        pictures[`${pose}_${f}`] = tex;
      }
    }
    const { mesh, mat } = this.addFighter(pictures.idle_0, 0.1);
    const shadow = this.preset.shadows ? this.shadows.cast(pictures.idle_0, 1, 1, 0, 0, FLAT) : null;
    if (shadow) shadow.userData.noVfxDepth = true;
    return { mesh, mat, shadow, pictures, animTimer: seat * 1.3 };
  }

  private removePerson(p: Person) {
    p.mesh.removeFromParent();
    p.shadow?.removeFromParent();
    p.mat.dispose();
    for (const tex of Object.values(p.pictures)) {
      this.shadows.release(tex);
      tex.dispose();
    }
  }

  private drawPerson(p: Person, f: Fighter, dt: number, moving: boolean, paces: number, alpha: number) {
    p.animTimer += dt * (moving ? paces : 3);
    const frame = Math.floor(p.animTimer);
    const picture = p.pictures[f.attackAnim > 0 ? `attack_${frame % 2}` : moving ? `walk_${frame % 4}` : `idle_${frame % 2}`];
    const [x, z, w] = [toX(f.x), toZ(f.y), PERSON_W * f.facing];
    p.mat.map = picture;
    p.mat.opacity = alpha;
    p.mesh.position.set(x, -PERSON_H * 0.03 + (f.height ?? 0) * PX, z);
    p.mesh.scale.set(w, PERSON_H, 1);
    if (p.shadow) {
      p.shadow.material = this.shadows.material(picture);
      this.shadows.place(p.shadow, w, PERSON_H, x, z, FLAT);
    }
  }

  private drawPeople(dt: number) {
    const { engine, own } = this;
    const standing = engine.reviveIn === null;
    this.drawPerson(own, engine, dt, standing && (engine.moving || engine.roadMoves), 10, engine.invulnTimer > 0 || !standing ? 0.55 : 1);

    for (const [ally, p] of this.allies) {
      if (engine.companions.some((c) => c === ally)) continue;
      this.removePerson(p);
      this.allies.delete(ally);
    }
    for (const ally of engine.companions) {
      let p = this.allies.get(ally);
      if (!p) this.allies.set(ally, (p = this.createPerson(ally.preset.appearance, ally.preset.slot)));
      this.drawPerson(p, ally, dt, ally.moving, 9.5, 1);
    }
    for (const [mate, p] of this.mates) {
      if (engine.mates.includes(mate)) continue;
      this.removePerson(p);
      this.mates.delete(mate);
    }
    for (const mate of engine.mates) {
      let p = this.mates.get(mate);
      if (!p) this.mates.set(mate, (p = this.createPerson(mate.member.appearance, mate.member.seat)));
      this.drawPerson(p, mate, dt, mate.moving, 9.5, mate.state === 'fighting' ? 1 : 0.5);
    }
    this.kits.tick(dt);
  }

  // ---------- enemies ----------

  private createEnemy(en: WorldEnemy): EnemyView {
    const def = en.isBoss ? this.zone.boss : this.zone.mobs[en.mob];
    const { mesh, mat } = this.addFighter(this.unseen, 0.2);
    return { mesh, mat, shadow: null, picture: def.spriteUrl, name: def.name, height: def.heightPx * ENEMY_PX, aspect: 1, hurtFlash: 0, squash: 0, walk: Math.random() * 6, lastX: en.x, lastY: en.y };
  }

  /** Puts on the picture as soon as it is there: a slow one may arrive during the fight. */
  private dressEnemy(v: EnemyView) {
    const map = this.enemyPictures.get(v.picture);
    if (!map) return;
    const image = map.image as { width: number; height: number };
    v.mat.map = map;
    v.aspect = image.width / image.height;
    if (this.preset.shadows) {
      v.shadow = this.shadows.cast(map, 1, 1, 0, 0, FLAT);
      v.shadow.userData.noVfxDepth = true;
    }
  }

  private drawEnemies(dt: number, roadShift: number) {
    const { enemies } = this.engine.world;
    for (const [id, v] of this.enemies) {
      if (enemies.some((e) => e.id === id)) continue;
      v.mesh.removeFromParent();
      v.shadow?.removeFromParent();
      v.mat.dispose();
      this.enemies.delete(id);
    }
    for (const en of enemies) {
      let v = this.enemies.get(en.id);
      if (!v) this.enemies.set(en.id, (v = this.createEnemy(en)));
      if (!v.shadow) this.dressEnemy(v);
      const pace = dt > 0 ? Math.hypot(en.x - v.lastX + roadShift, en.y - v.lastY) / dt : 0;
      v.lastX = en.x;
      v.lastY = en.y;
      v.hurtFlash = Math.max(0, v.hurtFlash - dt);
      v.squash = Math.max(0, v.squash - dt);
      // knocked down or reeling toward it: no walk cycle, the lean says it all
      const lean = (en.fall ?? 0) + (en.reel ?? 0);
      const walking = pace > 12 && !en.frozen && lean === 0 && en.lift === 0;
      v.walk += dt * (walking ? 9 : 2.6);
      // One picture each: small hops on the way and a slow breath while standing bring it to life.
      const hop = walking ? Math.abs(Math.sin(v.walk)) * 0.09 * v.height : 0;
      const breath = en.frozen ? 0 : Math.sin(v.walk) * (walking ? 0.03 : 0.018);
      const hit = v.squash / 0.16;
      const h = v.height * (1 + breath - hit * 0.13);
      const w = v.height * v.aspect * (1 - breath + hit * 0.14);
      const [x, z] = [toX(en.x), toZ(en.y)];
      v.mesh.position.set(x, en.lift * PX + hop - h * ENEMY_SINK, z);
      v.mesh.scale.set(w, h, 1);
      v.mesh.rotation.z = (walking ? Math.sin(v.walk) * 0.04 : 0) + lean;
      v.mat.color.setHex(v.hurtFlash > 0 ? 0xffa8a0 : en.frozen ? 0xa5f3fc : 0xffffff);
      // off the ground: a smaller shadow
      const shade = 1 / (1 + en.lift * PX * LIFT_SHADE);
      if (v.shadow) this.shadows.place(v.shadow, w * shade, h * shade, x, z, FLAT);
      if (en.telegraph) this.fx.telegraph(en.telegraph, Math.max(0.02, Math.min(1, 1 - en.telegraph.left / telegraphSec(en))));
    }
  }

  // ---------- what the hunt shows (HuntView) ----------

  /** Effects come with a height already taken off their depth: whoever stands nearest tells how high they are. */
  private lift(x: number, y: number): { x: number; y: number; z: number } {
    let ground = Math.max(ROAD_TOP_Y, Math.min(ROAD_BOTTOM_Y, y + 40));
    let best = 170;
    for (const f of [this.engine, ...this.engine.companions, ...this.engine.mates, ...this.engine.world.enemies]) {
      const off = Math.abs(f.x - x) + (f.y < y - 4 ? 400 : (f.y - y) * 0.15);
      if (off < best) {
        best = off;
        ground = f.y;
      }
    }
    return { x: toX(x), y: Math.max(0.1, (ground - y) * PX * 0.72), z: toZ(ground) };
  }

  castVfx(ev: SkillVfxEvent, opts?: { allowDim?: boolean }): boolean {
    if (ev.kind === 'cast' && ev.vfxId === 'priest_cross') {
      // it falls from above whoever it strikes
      const en = this.engine.world.enemies.find((e) => Math.abs(e.x - ev.x) < 20 && Math.abs(e.y - ev.y) < 20);
      const view = en && this.enemies.get(en.id);
      if (view) return this.vfx.cast({ ...ev, targetHeight: view.height / PX }, 0, opts);
    }
    return this.vfx.cast(ev, 0, opts);
  }

  cancelVfx(tag: string) {
    this.vfx.cancel(tag);
  }

  syncVfx(tag: string, x: number, y: number, groundY: number, vx: number, groundVy: number) {
    this.vfx.syncProjectile(tag, x, y, groundY, vx, groundVy);
  }

  hit(en: WorldEnemy, dmg: number, isCrit: boolean, isOwn: boolean, heavy = false) {
    const v = this.enemies.get(en.id);
    if (v) {
      v.hurtFlash = 0.14;
      v.squash = 0.16;
    }
    const height = v?.height ?? 1.6;
    const [x, z] = [toX(en.x), toZ(en.y)];
    const dirX = x - toX(this.engine.x);
    this.fx.spark(x, height * 0.5, z + 0.15, isCrit ? 0xfacc15 : 0xffffff, isOwn ? (isCrit ? 12 : 7) : 4);
    this.overlay.damage(x, height * 0.82, z, dmg, { crit: isCrit, own: isOwn, id: en.id, dirX });
    // Only the player's own blows move this camera and sound their impact here.
    if (!isOwn) return;
    const tier = classifyHitTier({ heavy, isCrit });
    this.cameraRig.addImpact(tier, dirX, z - toZ(this.engine.y));
    audioManager.playCombatImpact(tier, { crit: isCrit, style: CLASS_IMPACT[this.engine.classId].style });
  }

  shake(sec: number) {
    this.cameraRig.addLegacyShake(sec);
  }

  allySkill(ally: Fighter, classId: StarterClassId, skill: ClassSkillDef) {
    this.kits.skill(ally, classId, skill);
  }

  allyBasic(ally: Fighter, classId: StarterClassId) {
    this.kits.basic(ally, classId);
  }

  loot(loot: LootShow) {
    this.loots.push({ ...loot, id: `loot_${++this.lootSeq}`, z: 18, vx: (Math.random() - 0.5) * 140, vz: 210 + Math.random() * 90, age: 0 });
  }

  ring(x: number, y: number, radius: number, color: number) {
    const p = this.lift(x, y);
    this.fx.ring(p.x, p.y, p.z, radius, color);
  }

  spark(x: number, y: number, color: number, count: number) {
    const p = this.lift(x, y);
    this.fx.spark(p.x, p.y, p.z, color, count);
  }

  crescent(x: number, y: number, radius: number, inner: number, outer: number, facing: 1 | -1) {
    const p = this.lift(x, y);
    this.fx.crescent(p.x, p.y, p.z, radius, inner, outer, facing);
  }

  afterimage(x: number, y: number) {
    const who = [this.engine as Fighter, ...this.engine.mates].find((f) => f.x === x && f.y === y);
    const p = (who && who !== this.engine && this.mates.get(who as Mate)) || this.own;
    this.fx.afterimage(p.mat.map!, this.unitPlane, toX(x), toZ(y), p.mesh.scale.x, PERSON_H);
  }

  text(x: number, y: number, text: string, color: string) {
    const p = this.lift(x, y);
    this.overlay.say(p.x, p.y, p.z, text, color);
  }

  // ---------- controls ----------

  setInputLocked(locked: boolean) {
    this.controls.setLocked(locked);
  }

  setVirtualMove(dx: number, dy: number) {
    this.controls.setVirtualMove(dx, dy);
  }

  setCombatUiHidden(hidden: boolean) {
    this.uiHidden = hidden;
  }

  refreshHud() {
    this.emitHud();
  }

  private emitHud() {
    this.o.onHud({ ...this.engine.snapshot(), recentLoot: this.recentLoot });
  }

  // ---------- drawing ----------

  private readonly loop = (now: number) => {
    if (this.destroyed || this.failed) return;
    this.frame = requestAnimationFrame(this.loop);
    if (!this.preset.everyFrame && !this.wiped && now - this.lastFrame < FAST_FRAME_MS) return;
    this.wiped = false;
    const { engine } = this;
    const real = Math.max(0, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    this.time += Math.min(MAX_FRAME_SEC, real);
    this.controls.steer();
    engine.advance(performance.now());
    // Animation follows the fight: it freezes in a hit-stop and runs twice as fast at double speed.
    const dt = Math.min(MAX_FRAME_SEC, Math.max(0, engine.fightSec - this.shownFightSec));
    this.shownFightSec = engine.fightSec;
    if (this.recentLootTimer > 0 && (this.recentLootTimer -= real) <= 0) this.recentLoot = null;
    try {
      this.draw(dt, Math.min(MAX_FRAME_SEC, real));
      markFrame();
    } catch (err) {
      this.fail(err);
      return;
    }
    this.hudTimer += real;
    if (this.hudTimer < HUD_EMIT_SEC) return;
    this.hudTimer = 0;
    this.emitHud();
  };

  private draw(dt: number, real: number) {
    const { engine, fx } = this;
    const shift = this.moveRoad();
    fx.beginMarks();
    this.drawPeople(dt);
    this.drawEnemies(dt, shift);
    fx.zones(engine.skillRt.zones);
    for (const f of [...this.engine.companions, ...this.engine.mates]) fx.zones(this.kits.runtimeOf(f)?.zones ?? []);
    fx.endMarks();
    this.drawShots();
    fx.update(dt);
    this.placeCamera(real);
    this.scenery.update(this.time, this.shownScrollX * PX, { x: this.focusX, y: 0, z: toZ(engine.y) }, this.camera);
    // the veil of an ultimate does not wait out a hit-stop, but keeps up with double speed like its effect
    this.vfx.update(dt, Math.max(dt, real));
    this.scene.updateMatrixWorld();
    this.scenery.drawMirror(this.scene, this.camera);
    this.renderer.render(this.scene, this.camera);
    this.vfx.render(this.camera, this.scene);
    // numbers rise on real time, so they stay fluid through the hunt's hit-stop
    this.drawOverlay(dt, real);
  }

  /** Everything lying on the road moves with it. */
  private moveRoad(): number {
    const { scrollX } = this.engine.world;
    const shift = scrollX - this.shownScrollX;
    if (shift === 0) return 0;
    this.shownScrollX = scrollX;
    for (const l of this.loots) l.x -= shift;
    this.kits.shiftX(-shift);
    this.fx.shift(-shift * PX);
    this.overlay.shift(-shift * PX);
    this.vfx.shiftX(-shift);
    return shift;
  }

  private drawShots() {
    const { projectiles } = this.engine;
    for (const [p, mesh] of this.shots) {
      if (projectiles.includes(p)) continue;
      this.fx.dropShot(mesh);
      this.shots.delete(p);
    }
    for (const p of projectiles) {
      // Skills with effects of their own draw the shot themselves.
      if (p.vfxId) continue;
      let mesh = this.shots.get(p);
      if (!mesh) this.shots.set(p, (mesh = this.fx.shot(p.color)));
      const ground = p.groundY ?? Math.max(ROAD_TOP_Y, Math.min(ROAD_BOTTOM_Y, p.y + 46));
      mesh.position.set(toX(p.x), Math.max(0.3, (ground - p.y) * PX), toZ(ground));
      (mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, p.life / p.maxLife);
    }
  }

  private drawOverlay(dt: number, real: number) {
    const { engine, overlay } = this;
    overlay.begin();
    this.moveLoot(dt);
    if (!this.uiHidden) {
      for (const en of engine.world.enemies) {
        const v = this.enemies.get(en.id);
        // lying, the body is low: the bar hangs over it, not where its head was
        if (v) overlay.enemy(toX(en.x), toZ(en.y), Math.max(0.75, v.height * Math.abs(Math.cos(en.fall ?? 0))) + en.lift * PX, v.name, en.hp / en.maxHp, en.isBoss, engine.primaryMarkOf(en.id) ?? null);
      }
      for (const ally of engine.companions) overlay.person(toX(ally.x), toZ(ally.y), PERSON_H, ally.hp / Math.max(1, ally.maxHp), null, `${ally.preset.slot + 1}P ${ally.preset.nickname}`);
      for (const mate of engine.mates) {
        const state = mate.state === 'down' ? '쓰러짐' : mate.state === 'away' ? '자리 비움' : '';
        overlay.person(toX(mate.x), toZ(mate.y), PERSON_H, mate.hp, null, `${mate.member.seat + 1}P ${mate.member.nickname}`, state);
      }
      // Among real players everyone's place is told.
      const tag = engine.mates.length ? `${engine.seat + 1}P ${this.self.nickname}` : null;
      overlay.person(toX(engine.x), toZ(engine.y), PERSON_H, engine.hp / Math.max(1, engine.maxHp), engine.mp / Math.max(1, engine.maxMp), tag);
    }
    overlay.drawTexts(real, this.uiHidden);
  }

  /** Bounces on the ground, then flies to the player, who already owns it. */
  private moveLoot(dt: number) {
    if (this.loots.length === 0) return;
    this.loots = this.loots.filter((l) => {
      l.age += dt;
      if (l.z > 0 || l.vz > 0) {
        l.x += l.vx * dt;
        l.z += l.vz * dt;
        l.vz -= 680 * dt;
        if (l.z <= 0) {
          l.z = 0;
          l.vz = Math.abs(l.vz) > 90 ? Math.abs(l.vz) * 0.38 : 0;
          l.vx *= 0.45;
        }
      }
      if (l.age > 0.65) {
        const dx = this.engine.x - l.x;
        const dy = this.engine.y - l.y;
        const dist = Math.hypot(dx, dy);
        const step = Math.min(1, (520 * dt) / Math.max(1, dist));
        l.x += dx * step;
        l.y += dy * step;
        l.z += (40 - l.z) * Math.min(1, dt * 6);
        if (dist < 34) {
          this.recentLoot = { id: l.id, name: l.name, rarity: l.rarity, iconColor: l.color };
          this.recentLootTimer = 2.4;
          audioManager.playCoin();
          return false;
        }
      }
      this.overlay.loot(toX(l.x), l.z * PX, toZ(l.y), l.name, l.color, !this.uiHidden);
      return true;
    });
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    cancelAnimationFrame(this.frame);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.controls.dispose();
    this.engine.setView(null);
    for (const p of [this.own, ...this.allies.values(), ...this.mates.values()]) this.removePerson(p);
    for (const v of this.enemies.values()) v.mat.dispose();
    for (const tex of [this.unseen, ...this.enemyPictures.values()]) tex.dispose();
    for (const mesh of this.shots.values()) this.fx.dropShot(mesh);
    this.fx.dispose();
    this.vfx.dispose();
    this.shaders.dispose();
    this.scenery.dispose();
    this.shadows.dispose();
    this.unitPlane.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
    this.overlay.canvas.remove();
  }
}

/** Stands in for an enemy whose picture could not be fetched. */
function blobTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 24;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#2b2436';
  ctx.fillRect(4, 6, 16, 18);
  ctx.fillRect(6, 4, 12, 20);
  ctx.fillStyle = '#7a5fa0';
  ctx.fillRect(6, 7, 12, 15);
  ctx.fillStyle = '#fffdf8';
  ctx.fillRect(8, 11, 3, 4);
  ctx.fillRect(14, 11, 3, 4);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  return tex;
}

/** The road itself is level. */
const FLAT = { y: 0, slopeX: 0, slopeZ: 0 };

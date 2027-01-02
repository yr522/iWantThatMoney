import * as T from 'three';
import {
  ARENA_W, DUNGEON_ZONES, KNOCKDOWN_REEL_LEAN, RAID_ARENA_W, RAID_BODY, RAID_BOSS_STAGE, RAID_SEND_MS, floorDistance, inRaidShape, raidDepth, raidEnemyStats, raidMetres, raidPx,
  type PlazaPlayerSnapshot, type RaidAct, type RaidAttack, type RaidFoe, type RaidHitMeta, type RaidKind, type RaidPhase, type RaidPose, type RaidResult, type RaidSeat,
  type RaidState, type SkillCrowdControl,
} from '@moratorium/shared';
import { audioManager } from '../audioManager';
import type { CombatField, FieldEnemy, FieldFight, FieldPlayer } from '../combatField';
import { FieldShadows } from '../fieldShadows';
import type { PartyMember } from '../priest/party';
import { practiceSlotSkills } from '../remakeSkills';
import type { SkillVfxEvent } from '../skillRuntime';
import { isWithinUltimateDimRange, ultimateDimDurationBySkillId } from '../vfx/stageDim';
import { Ally } from './allies';
import { stages, centre, width, elevation, smooth } from './layout';
import type { RaidLink } from './raidLink';
import { Telegraphs } from './telegraphs';
import { VfxOut } from './vfxWire';
import { FOG, woods, plane, picture, glow } from './woods';

/**
 * The forest trail as somewhere to fight: draws what the run says (RaidLink) and tells it what the player does. Who stands
 * where, what they strike with and when the way opens is decided there, in the shared package.
 */

const data = DUNGEON_ZONES.zone1_forest;
const { sin, cos, PI } = Math;
const clamp = T.MathUtils.clamp;

const LOOK: Record<RaidKind, { label: string; height: number }> = {
  slime: { label: '초원 슬라임', height: 1.36 },
  goblin: { label: '도토리 고블린', height: 2.04 },
  chief: { label: '도토리 고블린 대장', height: 2.84 },
  boar: { label: data.bossTitle, height: 4.4 },
};
/** Where the boss lands, metres along the trail. */
const BOSS_X = 97;
/** How long an enemy the player just pushed stays where they pushed it, whatever older news says. */
const OWN_MOVE_SEC = 0.3;
const HEARTBEAT_SEC = 0.8;
const MAX_FX = 14;
const MAX_HITS = 60;
/** Whoever is this near hears an enemy's blow broken, or its body hit the ground. */
const HEAR_PX = 620;
/** A body off the ground casts a smaller shadow, by world units of lift. */
const LIFT_SHADE = 0.35;
/** A blow of these shakes the ground for whoever is near. */
const HEAVY: Partial<Record<RaidAttack['look'], number>> = { slam: 0.16, stomp: 0.3, charge: 0.2, rain: 0.1, wave: 0.14 };

export interface RaidMate {
  seat: number;
  info: PlazaPlayerSnapshot;
}

/** What the windows over the picture show. */
export interface RaidView {
  index: number;
  phase: RaidPhase;
  elapsed: number;
  started: boolean;
  sec: number;
  size: number;
  tries: number;
  /** how many already wait for the boss */
  gathered: number;
  wipeIn: number;
  foes: number;
  boss: { left: number; hp: number; maxHp: number; enraged: boolean } | null;
  down: boolean;
  seats: RaidSeat[];
  result: RaidResult | null;
  /** walked through the gate at the end */
  gone: boolean;
}

interface Options {
  link: RaidLink;
  mates: readonly RaidMate[];
  trial?: boolean;
  onChange?: () => void;
}

interface Known {
  foe: RaidFoe;
  /** until then it is where this player put it */
  mine: number;
  /** the pose last heard, to tell when it changes */
  seen: RaidPose;
  /** lift and lean as drawn: following what is told, and held with the body in a hitstop */
  lift: number;
  fall: number;
  shownLift: number;
  shownFall: number;
}

const freshAct = (): Pick<RaidAct, 'hits' | 'ccs' | 'moves' | 'holds' | 'heals' | 'cut'> => ({ hits: [], ccs: [], moves: [], holds: [], heals: [], cut: undefined });

export class RaidField implements CombatField {
  readonly arenaW = RAID_ARENA_W;
  readonly laneDepth = 900; // no wall behind the trail
  readonly fov = 39;
  readonly trial: boolean;
  down = false;
  private readonly link: RaidLink;
  private readonly onChange: () => void;
  private state: RaidState | null = null;
  private result: RaidResult | null = null;
  private allies: Ally[] = [];
  private fight!: FieldFight;
  private readonly marks: Telegraphs;
  private readonly known = new Map<string, Known>();
  private time = 0;
  private elapsed = 0;
  private focus = 4;
  private gone = -1;
  private me: FieldPlayer = { ...raidPx(0, 0), facing: 1, anim: 0, up: 0, hp: 1 };
  private life = 0;
  private placed = false;
  // what the player did and the run has not heard yet, or not answered yet
  private act = freshAct();
  private readonly fxOut = new VfxOut();
  private seq = 0;
  private waited = 0;
  private lastStep = 0;
  private lastTold = '';
  private unanswered: Array<{ seq: number; id: string; damage: number }> = [];

  private readonly shadows: FieldShadows;
  private readonly cast = new Map<T.Mesh, T.Mesh>();
  /** how high each body is off the ground this frame, for its shadow */
  private readonly lifted = new WeakMap<T.Mesh, number>();
  private readonly boss: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>;
  private bossAt = { x: BOSS_X, z: 0, face: -1 };
  private readonly flash: T.Sprite;
  private readonly ring: T.Mesh<T.RingGeometry, T.MeshBasicMaterial>;
  private readonly sparks: T.InstancedMesh;
  private readonly gate = new T.Group();
  private readonly aura: T.Sprite;
  private readonly matrix = new T.Matrix4();

  static async load(options: Options): Promise<RaidField> {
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
    return new RaidField(scene, air, { slime, goblin, chief: goblin, boar }, options);
  }

  private constructor(
    readonly scene: T.Scene,
    private readonly air: (time: number, focus: number) => void,
    private readonly pictures: Record<RaidKind, T.Texture>,
    private readonly options: Options,
  ) {
    this.link = options.link;
    this.onChange = options.onChange ?? (() => {});
    this.trial = options.trial ?? false;
    this.marks = new Telegraphs(scene, (x) => this.heightAt(x));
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

  // ---------- what the run says ----------

  get view(): RaidView {
    const { state } = this;
    const boss = this.known.get(String(RAID_BOSS_STAGE * 10))?.foe;
    const shown = boss && this.fight.enemies.find((e) => e.id === String(boss.id));
    return {
      index: this.index, phase: this.phase, elapsed: this.elapsed, started: state?.started ?? false, sec: state?.sec ?? 0,
      size: state?.size ?? 1, tries: state?.tries ?? 0, gathered: state?.gathered ?? 0, wipeIn: state?.wipeIn ?? 0, foes: this.known.size,
      boss: boss && shown ? { left: shown.hp / shown.maxHp, hp: shown.hp, maxHp: shown.maxHp, enraged: boss.enraged } : null,
      down: this.down, seats: state?.seats ?? [], result: this.result, gone: this.gone >= 0,
    };
  }

  private get index(): number {
    return this.state?.index ?? 0;
  }

  private get phase(): RaidPhase {
    return this.state?.phase ?? 'walk';
  }

  get locked() {
    return !this.state?.started || this.down || this.phase === 'arrival' || this.phase === 'departure' || this.gone >= 0;
  }

  /** The enemy under this point of the screen (-1 to 1 both ways). */
  enemyAt(at: T.Vector2) {
    const ray = new T.Raycaster();
    ray.setFromCamera(at, this.fight.camera);
    const hit = ray.intersectObjects(this.fight.enemies.map((e) => e.mesh))[0];
    const enemy = this.fight.enemies.find((e) => e.mesh === hit?.object);
    const foe = enemy && this.known.get(enemy.id)?.foe;
    return enemy && foe ? { label: LOOK[foe.kind].label, left: enemy.hp, ...raidEnemyStats(foe.kind, this.state?.size ?? 1) } : null;
  }

  /** The run told its end outside of the usual messages, as after a reload. */
  finish(result: RaidResult) {
    this.result ??= result;
    this.onChange();
  }

  /** Someone left for good. */
  drop(characterId: string) {
    const ally = this.allies.find((a) => a.info.id === characterId);
    ally?.dispose();
    this.allies = this.allies.filter((a) => a !== ally);
  }

  skipFilm() {
    this.link.skipFilm?.();
  }

  attach(fight: FieldFight) {
    this.fight = fight;
    const ground = {
      heightAt: (x: number) => this.heightAt(x),
      shade: (body: T.Mesh, pic: T.Texture, height: number) => this.shade(body, pic, height),
      unshade: (body: T.Mesh) => this.unshade(body),
      healed: (seat: number, amount: number) => void this.act.heals.push({ seat, amount: Math.round(amount) }),
      self: () => ({ x: this.me.x, y: this.me.y }),
      ultimate: (ally: Ally, sec: number) => this.dimFor(ally, sec),
    };
    this.allies = this.options.mates.map(({ seat, info }) => new Ally(seat, info, fight, this.scene, ground, () => this.allies));
    fight.begin([]);
    this.go(this.startOf(0));
    this.hearAll(0);
  }

  /** Side by side at the beginning of a part. */
  private startOf(index: number) {
    const { start } = stages[index];
    const seats = this.state?.seats.map((s) => s.seat) ?? [this.link.seat];
    const place = seats.indexOf(this.link.seat) - (seats.length - 1) / 2;
    return raidPx(start, centre(start) + place * 1.1);
  }

  private go({ x, y }: { x: number; y: number }) {
    this.me = { ...this.me, x, y };
    this.fight.moveTo(x, y);
  }

  private hearAll(dt: number) {
    for (const state of this.link.take(dt)) this.hear(state);
  }

  private hear(s: RaidState) {
    const before = this.state;
    this.state = s;
    const own = s.seats.find((p) => p.seat === this.link.seat);
    const restarted = before !== null && s.tries !== before.tries;
    if (s.full || restarted) this.marks.clear();
    if (own) this.unanswered = this.unanswered.filter((u) => u.seq > own.seq);

    if (restarted) {
      this.known.clear();
      this.unanswered = [];
      this.act = freshAct();
      this.fxOut.clear();
      for (const a of this.allies) a.vfx.clear();
      this.down = false;
      this.gone = -1;
      this.result = null;
      this.life = own?.life ?? 0;
      this.fight.begin([]);
      this.go(this.startOf(s.index));
      this.snapCamera(stages[s.index].start);
    } else if (!this.placed && own) {
      // a page that comes back stands where it stood
      this.placed = true;
      const at = own.state === 'loading' ? this.startOf(s.index) : own;
      this.go(at);
      this.life = own.life;
      if (own.state !== 'loading') {
        this.fight.raise(Math.max(0.01, own.hp), false);
        if (own.wait > 0) this.lieDown();
      }
      this.snapCamera(raidMetres(at.x));
    } else if (own && own.life !== this.life) {
      this.life = own.life;
      this.down = false;
      this.fight.raise(own.hp);
    }

    if (!before || before.phase !== s.phase || before.index !== s.index) this.enter(s);
    else if (Math.abs(this.elapsed - s.elapsed) > 0.35) this.elapsed = s.elapsed;

    const here = new Set<string>();
    for (const foe of s.foes) {
      const id = String(foe.id);
      here.add(id);
      const known = this.known.get(id);
      if (known) {
        known.foe = foe;
        // it hit the ground
        if (foe.pose === 'down' && known.seen !== 'down' && this.near(foe)) audioManager.playThud(0.45);
        known.seen = foe.pose;
      } else {
        const lift = foe.lift ?? 0;
        const fall = foe.fall ?? 0;
        this.known.set(id, { foe, mine: 0, seen: foe.pose, lift, fall, shownLift: lift, shownFall: fall });
        this.fight.add(this.enemyOf(foe));
      }
    }
    for (const id of this.known.keys()) if (!here.has(id)) this.lose(id);
    for (const ally of [...this.allies]) {
      const seat = s.seats.find((p) => p.seat === ally.seat);
      if (seat) ally.hear(seat);
      else this.drop(ally.info.id); // also whoever left while this page was still loading
    }
    for (const e of s.events) {
      const ally = 'seat' in e ? this.allies.find((a) => a.seat === e.seat) : undefined;
      if (e.type === 'tell') this.marks.tell(e.attack, this.handOf(e.attack.by));
      else if (e.type === 'off') this.marks.off(e.by);
      else if (e.type === 'cancel') this.broken(String(e.by));
      else if (e.type === 'enraged') this.rage(String(e.id));
      else if (e.type === 'heal') {
        if (e.to === this.link.seat) this.fight.heal(e.amount);
        else if (ally) {
          const to = this.allies.find((a) => a.seat === e.to);
          if (to) this.fight.text(to, 2.5, `+${e.amount}`, '#86EFAC', 14);
        }
      } else if (!ally) continue;
      else if (e.type === 'cc') this.fight.applyCc(String(e.id), e.cc);
      else if (e.type === 'fx') ally.vfx.hear(e.fx);
      else if (e.type === 'cut') {
        const skill = practiceSlotSkills(ally.info.classId).find((it) => it?.id === e.skillId && it.slotType === 'ultimate');
        if (skill) {
          this.fight.cutIn(ally.seat, ally.info.nickname, skill.name, skill.color);
          // whichever of the cut-in and the effect comes first darkens the stage; the other finds it done
          this.dimFor(ally, ultimateDimDurationBySkillId(skill.id));
        }
      }
    }
    if (s.result) this.result = s.result;
  }

  /** An ally's ultimate darkens this screen when the ally stands close: by where they stand, not where it lands. */
  private dimFor(ally: Ally, sec: number) {
    if (sec > 0 && isWithinUltimateDimRange(ally.x, ally.y, this.me.x, this.me.y)) this.fight.dimUltimate?.(sec, `seat${ally.seat}`);
  }

  private enter(s: RaidState) {
    this.elapsed = s.elapsed;
    if (s.phase === 'arrival') {
      this.bossAt = { x: BOSS_X, z: 0, face: -1 };
      this.marks.clear();
      this.fight.drop();
      if (raidMetres(this.me.x) < stages[s.index].start - 1) {
        const at = this.startOf(s.index);
        this.go(at);
      }
    } else if (s.phase === 'departure') {
      this.marks.clear();
      this.fight.drop();
    }
    this.onChange();
  }

  private enemyOf(foe: RaidFoe): FieldEnemy {
    return {
      id: String(foe.id), ...LOOK[foe.kind], x: foe.x, y: foe.y, isBoss: foe.kind === 'boar', bodyRadius: RAID_BODY[foe.kind],
      picture: this.pictures[foe.kind], hp: foe.hp, maxHp: foe.maxHp, atk: raidEnemyStats(foe.kind, this.state?.size ?? 1).atk,
    };
  }

  private lose(id: string) {
    const known = this.known.get(id);
    if (known?.foe.kind === 'boar') this.bossAt = { x: raidMetres(known.foe.x), z: raidDepth(known.foe.y), face: known.foe.face };
    this.known.delete(id);
    this.marks.off(Number(id));
    this.fight.fall(id);
  }

  private handOf(by: number): T.Vector3 | null {
    const e = this.fight.enemies.find((it) => it.id === String(by));
    return e ? e.mesh.position.clone().add(new T.Vector3(0, e.height * 0.7, 0)) : null;
  }

  /** Close enough to hear what happens to it. */
  private near(at: { x: number; y: number }): boolean {
    return floorDistance(at, this.me) < HEAR_PX;
  }

  /** A blow broke what this enemy was winding up. */
  private broken(id: string) {
    const e = this.fight.enemies.find((it) => it.id === id);
    if (!e) return;
    this.fight.text(e, e.height + 0.7, '공격 취소!', '#FDE68A', 17);
    if (this.near(e)) audioManager.playThud(0.85);
  }

  private rage(id: string) {
    const e = this.fight.enemies.find((it) => it.id === id);
    if (!e) return;
    this.fight.text(e, e.height + 0.4, '분노!', '#FF7A5A', 24);
    this.fight.shake(0.5);
    audioManager.playThud(1);
  }

  // ---------- what the player did ----------

  get mates(): readonly PartyMember[] {
    return this.allies;
  }

  dealt(id: string, damage: number, meta?: RaidHitMeta) {
    this.act.hits.push({ id: Number(id), damage, ...(meta && { meta }) });
    this.unanswered.push({ seq: this.seq + 1, id, damage });
  }

  controlled(id: string, cc: SkillCrowdControl) {
    this.act.ccs.push({ id: Number(id), cc });
  }

  moved(id: string, x: number, y: number) {
    const known = this.known.get(id);
    if (known) known.mine = this.time + OWN_MOVE_SEC;
    const row = { id: Number(id), x, y };
    const at = this.act.moves.findIndex((m) => m.id === row.id);
    if (at < 0) this.act.moves.push(row);
    else this.act.moves[at] = row;
  }

  showed(ev: SkillVfxEvent) {
    if (this.allies.length) this.fxOut.add(ev);
  }

  canceled(tag: string) {
    if (this.allies.length) this.fxOut.cancel(tag);
  }

  steered(tag: string, x: number, y: number, groundY: number, vx: number, groundVy: number) {
    if (this.allies.length) this.fxOut.steer(tag, x, y, groundY, vx, groundVy);
  }

  ultimate(skillId: string) {
    this.act.cut = skillId;
  }

  playerDown() {
    if (!this.down && this.state?.started) this.lieDown();
  }

  private lieDown() {
    this.down = true;
    this.fight.drop();
    this.onChange();
  }

  private tell(dt: number) {
    const { me, act, link } = this;
    this.waited += dt;
    if (this.waited < link.pace) return;
    const pose = [Math.round(me.x), Math.round(me.y), me.facing, me.anim, Math.round(me.up), Math.ceil(me.hp * 100), this.down, this.life].join();
    const fx = this.fxOut.take(MAX_FX, this.waited);
    const news = pose !== this.lastTold || fx.length > 0 || act.cut || act.hits.length + act.ccs.length + act.moves.length + act.holds.length + act.heals.length > 0;
    if (!news && this.waited < HEARTBEAT_SEC) return;
    const hits = act.hits.slice(0, MAX_HITS);
    const sent = link.send({ ...act, hits, seq: this.seq + 1, x: me.x, y: me.y, face: me.facing, anim: me.anim, up: me.up, hp: this.down ? 0 : me.hp, down: this.down, life: this.life, fx });
    this.waited = 0;
    if (!sent) {
      // nobody hears it: what was done stays done only as far as it can still be told
      act.hits.splice(0, Math.max(0, act.hits.length - MAX_HITS));
      return;
    }
    this.seq += 1;
    this.lastTold = pose;
    const rest = act.hits.slice(MAX_HITS);
    this.act = { ...freshAct(), hits: rest };
  }

  // ---------- every picture ----------

  step(dt: number, player: FieldPlayer) {
    const now = performance.now();
    // the server's run goes on while this page is in the background
    const unseen = this.link.pace > 0 && this.lastStep ? (now - this.lastStep) / 1000 - dt : 0;
    this.lastStep = now;
    if (unseen > 0.3) this.marks.skip(unseen);
    this.time += dt;
    this.elapsed += dt;
    this.me = player;
    this.act.holds = [];
    this.hearAll(dt);
    this.land(dt);
    this.moveEnemies(dt);
    for (const a of this.allies) a.step(dt, this.link.follow);
    if (this.gone >= 0) this.gone += dt;
    else if (this.phase === 'exit' && raidMetres(player.x) >= 103 && Math.abs(raidDepth(player.y)) < 2) {
      this.gone = 0;
      this.onChange();
    }
    this.tell(dt);
    this.showBossFilm();
    this.air(this.time, this.focus);
  }

  private land(dt: number) {
    for (const attack of this.marks.step(dt)) {
      const id = String(attack.by);
      const striker = this.fight.enemies.find((e) => e.id === id);
      if (!striker || striker.hp <= 0) continue;
      // the one this player just stunned does not finish its blow
      if (!striker.isBoss && !this.fight.canAct(id)) continue;
      const near = floorDistance(attack.shape, this.me) < 620;
      const heavy = HEAVY[attack.look];
      if (heavy && near) {
        this.fight.shake(heavy);
        audioManager.playThud(attack.look === 'stomp' || attack.look === 'charge' ? 0.9 : 0.5);
      }
      if (!this.down && !this.locked && inRaidShape(attack.shape, this.me)) this.fight.strike(id, attack.atk);
    }
  }

  private moveEnemies(dt: number) {
    const part = 1 - Math.exp(-dt * this.link.follow);
    for (const e of this.fight.enemies) {
      const known = this.known.get(e.id);
      if (!known) continue;
      const { foe } = known;
      known.lift += ((foe.lift ?? 0) - known.lift) * part;
      known.fall += ((foe.fall ?? 0) - known.fall) * part;
      e.maxHp = foe.maxHp;
      e.hp = Math.max(0, foe.hp - this.unanswered.reduce((n, u) => n + (u.id === e.id ? u.damage : 0), 0));
      if (this.fight.holds(e.id)) {
        known.mine = this.time + OWN_MOVE_SEC;
        this.act.holds.push(foe.id);
      } else {
        const near = known.mine <= this.time ? part : 0;
        this.fight.place(e.id, e.x + (foe.x - e.x) * near, e.y + (foe.y - e.y) * near);
      }
    }
  }

  pose(id: string, body: T.Mesh, material: T.MeshBasicMaterial, frozen = false) {
    const known = this.known.get(id);
    if (!known) return;
    const { foe } = known;
    const held = this.fight.holds(id);
    const { face } = foe;
    const t = this.time * (foe.kind === 'slime' ? 7 : foe.kind === 'boar' ? 6 : 10) + foe.id;
    body.scale.x *= -face; // the pictures look to the left
    // knocked up, lying or getting up: as high and as far over as the run says; a hitstop holds it where it is
    if (!frozen) {
      known.shownLift = known.lift;
      known.shownFall = known.fall;
    }
    const lift = Math.max(0, known.shownLift);
    body.position.y = this.heightAt(body.position.x) + lift;
    this.lifted.set(body, lift);
    let lean = 0;
    // in a hitstop the bob, lean and stretch wait where they are, like the rest of the body
    if (!frozen) {
      const big = foe.kind === 'boar' ? 0.5 : 1;
      if (held) lean = 0;
      // off balance, away from the blow (signed like the fall); a run that does not tell the way leans it back from its facing
      else if (foe.pose === 'reel') lean = (foe.reel || face * KNOCKDOWN_REEL_LEAN) * big;
      else if (foe.pose === 'walk') {
        body.position.y += Math.abs(sin(t)) * (foe.kind === 'slime' ? 0.34 : 0.13);
        lean = sin(t) * 0.05 * big;
      } else if (foe.pose === 'wind') {
        lean = face * 0.13 * big;
        body.scale.y *= 0.94 + 0.03 * sin(this.time * 24);
      } else if (foe.pose === 'dash') lean = -face * 0.2 * big;
      else if (foe.pose === 'roar') {
        body.scale.y *= 1.05 + 0.03 * sin(this.time * 30);
        body.position.x += sin(this.time * 46) * 0.06;
      }
      body.rotation.z += (lean + known.shownFall - body.rotation.z) * 0.25;
    }
    // struck, it is brighter than any of this
    if (material.color.r > 2) return;
    const hot = foe.pose === 'wind' ? 0.3 + 0.2 * sin(this.time * 20) : 0;
    const angry = foe.enraged ? 0.22 + 0.06 * sin(this.time * 4) : 0;
    material.color.setRGB(1 + hot + angry, 1 - angry * 0.7, 1 - angry * 0.9);
  }

  road(x: number) {
    const stage = stages[this.index];
    // those still on their way are not pushed on, and nobody goes back
    const from = Math.min(stage.start - 1, Math.max(0, raidMetres(this.me.x)));
    const to = this.phase === 'clear' ? stages[this.index + 1].start : stage.end;
    const at = clamp(raidMetres(x), from, to);
    return { left: raidPx(from, 0).x, right: raidPx(to, 0).x, top: raidPx(0, centre(at) - width(at)).y, bottom: raidPx(0, centre(at) + width(at)).y };
  }

  heightAt(x: number) {
    return elevation(x) + 0.03 + 0.07 * smooth((x - 86) / 2); // over the paving of the clearing
  }

  private showBossFilm() {
    const { elapsed, time, boss, gate, ring, flash, sparks } = this;
    const entering = this.phase === 'arrival';
    const leaving = this.phase === 'departure';
    const done = this.gone >= 0 ? smooth(this.gone / 1.1) : 0;
    const spot = this.bossAt;
    const jumpT = smooth((elapsed - 0.32) / 1.26);
    const vanish = leaving ? smooth((elapsed - 0.65) / 1.3) : 0;
    const slam = this.slam;
    boss.visible = (entering || leaving) && vanish < 1;
    if (boss.visible) {
      const { height } = LOOK.boar;
      const s = height * (1 + 0.018 * sin(time * 2) - 0.12 * Math.exp(-Math.abs(slam) * 9));
      const image = this.pictures.boar.image as { width: number; height: number };
      boss.scale.set((-spot.face * s * image.width) / image.height, s, 1);
      const x = spot.x + (entering ? 12 * (1 - jumpT) : 0);
      boss.position.set(x, this.heightAt(x) + (entering ? sin(PI * jumpT) * 2.25 : vanish * 0.9), spot.z);
      boss.material.opacity = 1 - vanish;
      boss.material.color.setScalar(1 + vanish * 4);
      this.shade(boss, this.pictures.boar, 1);
    } else this.unshade(boss);

    this.aura.scale.set(4.8 + 5 * sin(PI * done), 5.8 + 4 * sin(PI * done), 1);
    const open = leaving ? smooth((elapsed - 1.9) / 1.2) : this.gone >= 0 ? 1 - smooth((this.gone - 0.9) / 0.7) : this.phase === 'exit' ? 1 : 0;
    gate.visible = open > 0;
    if (open > 0) gate.scale.setScalar(open * (1 + 0.03 * sin(time * 3)));

    ring.visible = flash.visible = sparks.visible = slam >= 0 && slam < 2.5;
    if (!sparks.visible) return;
    flash.position.set(spot.x, 6, spot.z + 1);
    ring.position.set(spot.x, 4.98, spot.z);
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
      sparks.setMatrixAt(i, this.matrix.makeScale(size, size * 1.6, size).setPosition(spot.x + r * cos(a), 5 + y, spot.z + r * sin(a)));
    }
    sparks.instanceMatrix.needsUpdate = true;
  }

  /** seconds since the boss landed, or since it began to fade */
  private get slam(): number {
    return this.phase === 'arrival' ? this.elapsed - 1.58 : this.phase === 'departure' ? this.elapsed - 1 : 10;
  }

  private snapCamera(x: number) {
    this.focus = x + 4;
  }

  aimCamera(camera: T.PerspectiveCamera, dt: number, snap: boolean) {
    const { elapsed, slam } = this;
    const zoom =
      this.phase === 'arrival'
        ? smooth(elapsed / 0.98) * (1 - smooth((elapsed - 2.9) / 0.9))
        : this.phase === 'departure'
          ? smooth(elapsed / 0.7) * (1 - smooth((elapsed - 2.15) / 1.45))
          : 0;
    const arena = this.index === RAID_BOSS_STAGE;
    const x = raidMetres(this.me.x);
    // an upright phone: farther away, but not so far that everybody gets tiny
    const back = clamp(1.36 / camera.aspect, 1, 2.1);
    const half = (arena ? 21 : 17) * back * Math.tan((this.fov * Math.PI) / 360) * camera.aspect;
    // the player stays in the picture at either end
    const look = arena ? clamp(93, x - Math.min(6, half * 0.55), x + Math.min(7.8, half * 0.65)) : x + Math.min(4.7, half * 0.44);
    this.focus += (look - this.focus) * (snap ? 1 : 1 - Math.exp(-dt * 5));
    const cx = this.focus + (this.bossAt.x - this.focus) * zoom;
    const cy = elevation(cx) + 1.15 + zoom * 0.62;
    const cz = centre(cx) * (1 - zoom) + this.bossAt.z * zoom;
    const near = (arena ? 21 : 17) - zoom * 10;
    const distance = near * back;
    const fog = this.scene.fog as T.Fog;
    fog.near = FOG[0] + distance - near;
    fog.far = FOG[1] + distance - near;
    const shake = slam > 0 && slam < 0.55 ? 0.28 * sin(slam * 44) * Math.exp(-6 * slam) : 0;
    camera.position.set(cx - zoom * 2, cy + distance * (0.48 - zoom * 0.32) + shake, cz + distance * 0.88);
    camera.lookAt(cx, cy + shake * 0.5, cz);
  }

  dress(body: T.Mesh, material: T.MeshBasicMaterial) {
    const gone = this.gone >= 0 ? smooth(this.gone / 1.1) : 0;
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
    const shrink = 1 / (1 + (this.lifted.get(body) ?? 0) * LIFT_SHADE);
    this.shadows.place(shadow, ((height * image.width) / image.height) * body.scale.x * (body === this.boss ? image.height / image.width : 1) * shrink, height * body.scale.y * shrink, x, z, ground);
  }

  unshade(body: T.Mesh) {
    this.cast.get(body)?.removeFromParent();
    this.cast.delete(body);
  }

  hang() {
    for (const a of this.allies) a.hang();
  }

  dispose() {
    for (const a of this.allies) a.dispose();
    this.marks.clear();
    this.shadows.dispose();
  }
}

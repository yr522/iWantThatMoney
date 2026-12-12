import * as PIXI from 'pixi.js';

/** 하트 감정표현: 캐릭터 뒤에서 핫핑크 하트 선이 연달아 커지며 흐려진다. */

const HOT_PINK = 0xff1f8f;
/** 다음 하트가 나오기까지의 간격(초) */
const SPAWN_INTERVAL = 0.2;
/** 하트 하나가 커지며 사라지는 시간(초) */
const RING_LIFE = 1.2;
/** 감정표현 한 번에 나오는 하트 수 */
const RING_COUNT = 3;
const SIZE = 0.7;
const START_SCALE = 0.3 * SIZE;
const END_SCALE = 2.5 * SIZE;

/** 작은 하트: 캐릭터 앞, 중심 살짝 아래에서 좌우로 흔들리며 올라온다. */
const MINI_PINKS = [0xff6fb5, 0xff8fc7, 0xffb3d9];
const MINI_COUNT = 10;
const MINI_INTERVAL = 0.18;
const MINI_LIFE = 1.5;
const MINI_RISE = 85;

interface Mini {
  gfx: PIXI.Graphics;
  age: number;
  x: number;
  y: number;
  size: number;
  phase: number;
}

/** 원점 중심, 폭 약 100px의 하트 외곽선 */
function traceHeart(g: PIXI.GraphicsContext): PIXI.GraphicsContext {
  return g
    .moveTo(0, 40)
    .bezierCurveTo(-16, 27, -50, 6, -50, -18)
    .bezierCurveTo(-50, -34, -38, -43, -25, -43)
    .bezierCurveTo(-13, -43, -4, -35, 0, -25)
    .bezierCurveTo(4, -35, 13, -43, 25, -43)
    .bezierCurveTo(38, -43, 50, -34, 50, -18)
    .bezierCurveTo(50, 6, 16, 27, 0, 40)
    .closePath();
}

export class HeartWaveFx {
  /** 캐릭터 뒤에 두는 파동 */
  public readonly view = new PIXI.Container();
  /** 캐릭터 앞에 두는 작은 하트 */
  public readonly front = new PIXI.Container();
  private readonly miniShape = traceHeart(new PIXI.GraphicsContext()).fill(0xffffff);
  private minis: Mini[] = [];
  private miniCooldown = 0;
  private miniSpawned = 0;
  private readonly shape = new PIXI.GraphicsContext();
  private rings: { gfx: PIXI.Graphics; age: number }[] = [];
  private cooldown = 0;
  private spawned = 0;

  constructor() {
    // 옅고 굵은 선 위에 진한 가는 선을 겹쳐, 블러 필터 없이 번지는 느낌을 낸다.
    for (const [width, alpha] of [
      [9, 0.16],
      [5, 0.32],
      [2.2, 1],
    ]) {
      traceHeart(this.shape).stroke({ color: HOT_PINK, width, alpha, join: 'round' });
    }
  }

  /** 감정표현을 다시 눌렀을 때 처음부터 다시 낸다. */
  public restart() {
    this.cooldown = 0;
    this.spawned = 0;
    this.miniCooldown = 0;
    this.miniSpawned = 0;
  }

  public update(dt: number, emitting: boolean) {
    if (!emitting) {
      this.restart();
    } else if (this.spawned < RING_COUNT) {
      this.cooldown -= dt;
      if (this.cooldown <= 0) {
        this.cooldown = SPAWN_INTERVAL;
        this.spawned += 1;
        this.spawn();
      }
    }

    if (emitting && this.miniSpawned < MINI_COUNT) {
      this.miniCooldown -= dt;
      if (this.miniCooldown <= 0) {
        this.miniCooldown = MINI_INTERVAL;
        this.spawnMini();
      }
    }
    this.updateMinis(dt);

    for (const ring of this.rings) {
      if (!ring.gfx.visible) continue;
      ring.age += dt;
      const p = ring.age / RING_LIFE;
      if (p >= 1) {
        ring.gfx.visible = false;
        continue;
      }
      const eased = 1 - (1 - p) * (1 - p);
      ring.gfx.scale.set(START_SCALE + (END_SCALE - START_SCALE) * eased);
      ring.gfx.alpha = Math.pow(1 - p, 1.4);
    }
  }

  private spawn() {
    let ring = this.rings.find((r) => !r.gfx.visible);
    if (!ring) {
      ring = { gfx: new PIXI.Graphics(this.shape), age: 0 };
      this.rings.push(ring);
    }
    ring.age = 0;
    ring.gfx.scale.set(START_SCALE);
    ring.gfx.alpha = 1;
    ring.gfx.visible = true;
    // 새 하트(작은 것)를 맨 위에 그린다.
    this.view.addChild(ring.gfx);
  }

  private spawnMini() {
    let mini = this.minis.find((m) => !m.gfx.visible);
    if (!mini) {
      mini = { gfx: new PIXI.Graphics(this.miniShape), age: 0, x: 0, y: 0, size: 0, phase: 0 };
      this.minis.push(mini);
      this.front.addChild(mini.gfx);
    }
    // 좌우를 번갈아 내서 한쪽에 몰리지 않게 한다.
    const side = this.miniSpawned % 2 === 0 ? -1 : 1;
    this.miniSpawned += 1;
    mini.age = 0;
    mini.x = side * (8 + Math.random() * 30);
    mini.y = 18 + Math.random() * 30;
    mini.size = 0.1 + Math.random() * 0.08;
    mini.phase = Math.random() * Math.PI * 2;
    mini.gfx.tint = MINI_PINKS[Math.floor(Math.random() * MINI_PINKS.length)];
    mini.gfx.alpha = 0;
    mini.gfx.visible = true;
  }

  private updateMinis(dt: number) {
    for (const mini of this.minis) {
      if (!mini.gfx.visible) continue;
      mini.age += dt;
      const p = mini.age / MINI_LIFE;
      if (p >= 1) {
        mini.gfx.visible = false;
        continue;
      }
      const sway = Math.sin(mini.age * 4.5 + mini.phase);
      mini.gfx.position.set(mini.x + sway * 9, mini.y - MINI_RISE * p);
      mini.gfx.rotation = sway * 0.25;
      mini.gfx.scale.set(mini.size * (0.7 + 0.3 * Math.min(1, p * 4)));
      // 빠르게 나타나고 천천히 사라진다.
      mini.gfx.alpha = Math.min(1, p * 6) * (1 - p * p);
    }
  }

  public destroy() {
    this.view.destroy({ children: true });
    this.front.destroy({ children: true });
    this.shape.destroy();
    this.miniShape.destroy();
    this.rings = [];
    this.minis = [];
  }
}

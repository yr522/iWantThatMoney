import * as PIXI from 'pixi.js';

/** 하트 감정표현: 캐릭터 뒤에서 핫핑크 하트 선이 연달아 커지며 흐려진다. */

const HOT_PINK = 0xff1f8f;
/** 다음 하트가 나오기까지의 간격(초) */
const SPAWN_INTERVAL = 0.2;
/** 하트 하나가 커지며 사라지는 시간(초) */
const RING_LIFE = 1.2;
/** 감정표현 한 번에 나오는 하트 수 */
const RING_COUNT = 5;
const SIZE = 0.7;
const START_SCALE = 0.3 * SIZE;
const END_SCALE = 2.5 * SIZE;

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
  public readonly view = new PIXI.Container();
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

  public destroy() {
    this.view.destroy({ children: true });
    this.shape.destroy();
    this.rings = [];
  }
}

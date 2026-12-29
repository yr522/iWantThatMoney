import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import * as THREE from 'three';
import {
  FIELD_MAPS, WILD_PET_STEP_M, pickInitialWildPetZones, pickRespawnZone, pickWildPetWaypoint, shuffleInPlace, wildPetHomeZoneTest,
  type FieldMapDef, type WildPetState,
} from '@moratorium/shared';

// The controller draws name tags and the timing bar as DOM elements; a bare stand-in is all it needs here.
/** A 2D context that accepts every call (the hearts draw their sprite once). */
const fakeContext = (): unknown => new Proxy({}, { get: (_t, key) => (key === 'canvas' ? undefined : () => fakeContext()), set: () => true });
class FakeEl {
  width = 0;
  height = 0;
  getContext() { return fakeContext(); }
  style: Record<string, string> = {};
  className = '';
  textContent = '';
  children: FakeEl[] = [];
  appendChild(c: FakeEl) { this.children.push(c); return c; }
  append(...c: FakeEl[]) { this.children.push(...c); }
  addEventListener() {}
  remove() {}
}
const g = globalThis as unknown as Record<string, unknown>;
g.document ??= { createElement: () => new FakeEl(), visibilityState: 'visible', hasFocus: () => true };
g.window ??= { setTimeout, clearTimeout };
g.Path2D ??= class { moveTo() {} lineTo() {} bezierCurveTo() {} quadraticCurveTo() {} arc() {} ellipse() {} rect() {} closePath() {} };

const { WildPetController } = await import('../src/game/wildPetController.ts');

const LUMBER = FIELD_MAPS.solaris_lumber as FieldMapDef;
const CFG = LUMBER.wildPets!;
const ZONE = CFG.zones[0];
const SPOT = { x: (ZONE.x0 + ZONE.x1) / 2, z: (ZONE.z0 + ZONE.z1) / 2 };

function seeded(seed = 7) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

function make(opts: { hasPet?: boolean; floor?: { here: boolean } } = {}) {
  const sent: string[] = [];
  const notices: string[] = [];
  const huds: unknown[] = [];
  const ctrl = new WildPetController({
    scene: new THREE.Scene(),
    overlayEl: new FakeEl() as unknown as HTMLDivElement,
    sheet: null,
    shadowGeo: new THREE.PlaneGeometry(1, 1),
    shadowMat: new THREE.MeshBasicMaterial(),
    light: () => {},
    unlit: () => {},
    ground: () => 0,
    fieldId: LUMBER.id,
    cfg: CFG,
    net: { selfId: 'me', sendHold: (id) => sent.push(`hold:${id}`), sendRelease: () => sent.push('release'), sendTame: (id) => sent.push(`tame:${id}`) },
    onThisFloor: () => opts.floor?.here ?? true,
    isHomeZone: () => true,
    self: () => SPOT,
    walkTo: () => sent.push('walk'),
    halt: () => {},
    face: () => {},
    focusCamera: () => {},
    hasPet: () => opts.hasPet ?? false,
    mayTame: () => true,
    onNotice: (t) => notices.push(t),
    onHudChange: (h) => huds.push(h),
    onDemoTamed: () => {},
  });
  const wild: WildPetState = {
    id: 'wp1', species: 'squirrel', color: 'gray', zoneId: ZONE.id, fromX: SPOT.x, fromZ: SPOT.z, toX: SPOT.x + 0.5, toZ: SPOT.z,
    moveStartMs: 0, moveDurationMs: 0, facing: 1, heldBy: null,
  };
  ctrl.applySync(LUMBER.id, performance.now(), [wild]);
  ctrl.update(0);
  return { ctrl, sent, notices, huds, wild };
}

describe('wild pet Z key and clicks', () => {
  let ctrls: { dispose(): void }[] = [];
  beforeEach(() => { ctrls = []; });
  afterEach(() => ctrls.forEach((c) => c.dispose()));

  it('Z starts on a squirrel in reach, then only ever hits the timing bar and never falls through to logging', () => {
    const t = make();
    ctrls.push(t.ctrl);
    assert.equal(t.ctrl.pressZ(false), true);
    assert.deepEqual(t.sent, ['hold:wp1']);
    // While asking the server, Z is used up: no second hold, no logging.
    assert.equal(t.ctrl.pressZ(false), true);
    assert.equal(t.ctrl.pressZ(true), true, 'even with a tree picked');
    assert.deepEqual(t.sent, ['hold:wp1']);
    // The server says it is held: the timing bar comes up and Z hits it.
    t.ctrl.applyEvent(LUMBER.id, performance.now(), { ...t.wild, heldBy: 'me' });
    assert.equal(t.ctrl.isTiming(), true);
    const originalNow = performance.now.bind(performance);
    const start = originalNow();
    // Past the short lead of the bar, so the press counts.
    performance.now = () => start + 900;
    try {
      assert.equal(t.ctrl.pressZ(true), true);
    } finally {
      performance.now = originalNow;
    }
    assert.equal(t.ctrl.isTiming(), false, 'the hit resolved the bar');
  });

  it('a player who keeps a pet logs with Z next to a squirrel; clicking it still says why not', () => {
    const t = make({ hasPet: true });
    ctrls.push(t.ctrl);
    assert.equal(t.ctrl.pressZ(false), false, 'Z goes on to the trees');
    assert.equal(t.ctrl.trigger(), false);
    assert.deepEqual(t.sent, []);
    assert.deepEqual(t.notices, []);
    let stopped = false;
    assert.equal(t.ctrl.want('wp1', () => { stopped = true; }), false);
    assert.equal(stopped, false, 'logging is not interrupted by a refused click');
    assert.equal(t.notices.length, 1);
  });

  it('a click that starts the taming stops logging first; one on a held squirrel does not', () => {
    const t = make();
    ctrls.push(t.ctrl);
    t.ctrl.applyEvent(LUMBER.id, performance.now(), { ...t.wild, heldBy: 'someone' });
    let stops = 0;
    assert.equal(t.ctrl.want('wp1', () => stops++), false);
    assert.equal(stops, 0);
    t.ctrl.applyEvent(LUMBER.id, performance.now(), { ...t.wild, heldBy: null });
    assert.equal(t.ctrl.want('wp1', () => stops++), true);
    assert.equal(stops, 1);
    assert.equal(t.ctrl.isBusy(), true);
  });

  it('tells the HUD a taming is under way, so it offers no logging meanwhile', () => {
    const t = make();
    ctrls.push(t.ctrl);
    t.ctrl.pressZ(false);
    t.ctrl.update(0.2);
    const last = t.huds.at(-1) as { busy: boolean } | null;
    assert.equal(last?.busy, true);
    t.ctrl.cancel();
    t.ctrl.update(0.2);
    assert.equal((t.huds.at(-1) as { busy: boolean } | null)?.busy ?? false, false);
  });
});

describe('wild pets that wander off', () => {
  it('a list without the pet takes it out of play at once, ends a taming of it, and it shrinks off the screen', () => {
    const t = make();
    assert.equal(t.ctrl.pressZ(false), true);
    const scene = (t.ctrl as unknown as { o: { scene: THREE.Scene } }).o.scene;
    const drawn = scene.children.length;
    t.ctrl.applySync(LUMBER.id, performance.now(), []);
    assert.equal(t.ctrl.isBusy(), false);
    assert.equal(t.notices.length, 1);
    assert.equal(t.ctrl.pressZ(false), false, 'nothing left to start on');
    assert.equal(scene.children.length, drawn, 'still shrinking');
    for (let i = 0; i < 10; i++) t.ctrl.update(0.1);
    assert.equal(scene.children.length, drawn - 2, 'its picture and shadow are gone');
    t.ctrl.dispose();
  });
});

describe('a wild pet wandering off while the player changes floors', () => {
  it('is not drawn on for the other floor', () => {
    const floor = { here: true };
    const t = make({ floor });
    const scene = (t.ctrl as unknown as { o: { scene: THREE.Scene } }).o.scene;
    const drawn = scene.children.length;
    t.ctrl.applySync(LUMBER.id, performance.now(), []);
    floor.here = false;
    t.ctrl.update(0.01);
    assert.equal(scene.children.length, drawn - 2);
    t.ctrl.dispose();
  });
});

describe('wild pet roaming rules shared by the server and the demo', () => {
  it('the first pets always include one on the arrival floor, in distinct zones', () => {
    const home = wildPetHomeZoneTest(LUMBER);
    assert.ok(CFG.zones.some(home) && !CFG.zones.every(home), 'the lumber yard has zones on more than one floor');
    for (let seed = 1; seed <= 200; seed++) {
      const zones = pickInitialWildPetZones(CFG, home, seeded(seed));
      assert.equal(zones.length, CFG.initialCount);
      assert.equal(new Set(zones.map((z) => z.id)).size, zones.length);
      assert.ok(home(zones[0]), `seed ${seed}`);
    }
  });

  it('shuffles fairly enough: every zone leads sometimes', () => {
    const seen = new Set<string>();
    const rng = seeded(3);
    for (let i = 0; i < 400; i++) seen.add(shuffleInPlace([...CFG.zones], rng)[0].id);
    assert.equal(seen.size, CFG.zones.length);
  });

  it('respawns only under the caps', () => {
    assert.equal(pickRespawnZone(CFG, () => 0, CFG.maxTotal, () => 0), null);
    assert.equal(pickRespawnZone(CFG, () => 99, 0, () => 0), null, 'every zone full');
    assert.ok(pickRespawnZone(CFG, () => 0, 0, () => 0));
  });

  it('every waypoint is 0.8–3.6 m away and inside the zone, or none when the zone is too small', () => {
    const [min, max] = WILD_PET_STEP_M;
    const rng = seeded(9);
    for (const zone of CFG.zones) {
      let at = { x: (zone.x0 + zone.x1) / 2, z: (zone.z0 + zone.z1) / 2 };
      for (let i = 0; i < 400; i++) {
        const to = pickWildPetWaypoint(zone, at, rng);
        assert.ok(to, zone.id);
        const d = Math.hypot(to.x - at.x, to.z - at.z);
        assert.ok(d >= min - 1e-9 && d <= max + 1e-9, `${zone.id} step ${d}`);
        assert.ok(to.x >= zone.x0 && to.x <= zone.x1 && to.z >= zone.z0 && to.z <= zone.z1);
        at = to;
      }
    }
    // A long thin zone and a corner: random points are mostly too far or too near, the fallback keeps the rule.
    const thin = { x0: 0, z0: 0, x1: 30, z1: 1 };
    for (let i = 0; i < 200; i++) {
      const to = pickWildPetWaypoint(thin, { x: 0.3, z: 0.5 }, rng)!;
      const d = Math.hypot(to.x - 0.3, to.z - 0.5);
      assert.ok(d >= min - 1e-9 && d <= max + 1e-9, `thin step ${d}`);
    }
    // Every random point too far (a constant rng picks the far end each time), or exactly where it sits.
    const inRange = (to: { x: number; z: number } | null, from: { x: number; z: number }, zone: typeof thin) => {
      assert.ok(to);
      const d = Math.hypot(to.x - from.x, to.z - from.z);
      assert.ok(d >= min - 1e-9 && d <= max + 1e-9, `fallback step ${d}`);
      assert.ok(to.x >= zone.x0 && to.x <= zone.x1 && to.z >= zone.z0 && to.z <= zone.z1);
    };
    for (const r of [0, 0.001, 0.999]) inRange(pickWildPetWaypoint(thin, { x: 0.3, z: 0.5 }, () => r), { x: 0.3, z: 0.5 }, thin);
    const square = { x0: 0, z0: 0, x1: 5, z1: 5 };
    for (const r of [0, 0.5, 0.999]) inRange(pickWildPetWaypoint(square, { x: 2.5, z: 2.5 }, () => r), { x: 2.5, z: 2.5 }, square);
    // Smaller than a step: stays put.
    assert.equal(pickWildPetWaypoint({ x0: 0, z0: 0, x1: 1, z1: 1 }, { x: 0.5, z: 0.5 }, rng), null);
  });
});

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import * as THREE from 'three';
import {
  classifyHitTier,
  CombatCameraRig,
  HIT_FEEL_SPECS,
  HITSTOP_RETRIGGER_SEC,
  InputBuffer,
  MAX_FOV_PUNCH,
  MAX_SHAKE_OFFSET,
  MAX_SHAKE_ROLL,
  SelectiveHitstop,
  type HitFeelConfig,
} from '../src/game/combatFeel';

const config = (over: Partial<HitFeelConfig> = {}): HitFeelConfig => ({ shakeScale: 1, hitstopEnabled: true, ...over });
const frames = (n: number, dt: number, run: (dt: number) => void) => {
  for (let i = 0; i < n; i++) run(dt);
};

describe('classifyHitTier', () => {
  it('sorts every kind of blow', () => {
    assert.equal(classifyHitTier({}), 'light');
    assert.equal(classifyHitTier({ heavy: true }), 'heavy');
    assert.equal(classifyHitTier({ isCrit: true }), 'heavy');
    assert.equal(classifyHitTier({ isFinisher: true }), 'medium');
    assert.equal(classifyHitTier({ isFinisher: true, heavy: true }), 'heavy');
    assert.equal(classifyHitTier({ isFinisher: true, isCrit: true }), 'heavy');
    assert.equal(classifyHitTier({ isUltimate: true, heavy: true }), 'finisher');
    assert.equal(classifyHitTier({ isUltimate: true, isFinisher: true }), 'finisher');
    // an ultimate's light pieces stay light
    assert.equal(classifyHitTier({ isUltimate: true }), 'light');
    assert.equal(classifyHitTier({ isUltimate: true, isCrit: true }), 'heavy');
  });

  it('damage over time is always a tick, whatever else it is', () => {
    assert.equal(classifyHitTier({ isDot: true }), 'dot');
    assert.equal(classifyHitTier({ isDot: true, heavy: true, isCrit: true, isUltimate: true, isFinisher: true }), 'dot');
  });

  it('the tiers grow harder in every measure', () => {
    const order = ['dot', 'light', 'medium', 'heavy', 'finisher'] as const;
    for (let i = 1; i < order.length; i++) {
      const [a, b] = [HIT_FEEL_SPECS[order[i - 1]], HIT_FEEL_SPECS[order[i]]];
      for (const key of Object.keys(a) as (keyof typeof a)[]) assert.ok(b[key] >= a[key], `${order[i]}.${key}`);
    }
  });
});

describe('SelectiveHitstop', () => {
  it('holds a struck body for its tier, then lets go', () => {
    const h = new SelectiveHitstop(config());
    h.trigger('a', 'heavy', 1, 0);
    assert.ok(h.targetFrozen('a'));
    assert.ok(!h.targetFrozen('b'));
    h.step(0.07);
    assert.ok(h.targetFrozen('a'));
    h.step(0.02);
    assert.ok(!h.targetFrozen('a'));
  });

  it('takes the longest hold, never the sum', () => {
    const h = new SelectiveHitstop(config());
    h.trigger('a', 'light', 1, 0); // 0.03
    h.trigger('a', 'finisher', 1, 0); // 0.12: longer, so it may extend at once
    h.trigger('a', 'finisher', 1, 0); // the same again adds nothing
    h.step(0.119);
    assert.ok(h.targetFrozen('a'));
    h.step(0.002);
    assert.ok(!h.targetFrozen('a'));
  });

  it('does not freeze the same body again too soon', () => {
    const h = new SelectiveHitstop(config());
    h.trigger('a', 'light', 1, 0);
    h.step(0.035); // the hold is over, the guard is not
    assert.ok(!h.targetFrozen('a'));
    h.trigger('a', 'light', 1, 0);
    assert.ok(!h.targetFrozen('a'));
    h.step(HITSTOP_RETRIGGER_SEC);
    h.trigger('a', 'light', 1, 0);
    assert.ok(h.targetFrozen('a'));
    // another body is not held back by the first
    h.trigger('b', 'light', 1, 0);
    assert.ok(h.targetFrozen('b'));
  });

  it('a same-tier blow inside the guard does not refresh a hold already running down', () => {
    const h = new SelectiveHitstop(config());
    h.trigger('a', 'heavy', 1, 0); // 0.08
    h.step(0.01); // 0.07 left
    h.trigger('a', 'heavy', 1, 0); // same length: must not reset it to 0.08
    h.step(0.071);
    assert.ok(!h.targetFrozen('a'));
    // a strictly longer one may still extend inside the guard
    const g = new SelectiveHitstop(config());
    g.trigger('a', 'heavy', 1, 0);
    g.step(0.01);
    g.trigger('a', 'finisher', 1, 0); // 0.12
    g.step(0.11);
    assert.ok(g.targetFrozen('a'));
  });

  it('a damage tick holds nothing, and switched off nothing is held', () => {
    const on = new SelectiveHitstop(config());
    on.trigger('a', 'dot', 1, 0);
    assert.ok(!on.targetFrozen('a'));
    const off = new SelectiveHitstop(config({ hitstopEnabled: false }));
    off.trigger('a', 'finisher', 1, 0, { freezeAttacker: true });
    assert.ok(!off.targetFrozen('a'));
    assert.ok(!off.attackerFrozen());
  });

  it('shivers while held, and is still after', () => {
    const h = new SelectiveHitstop(config());
    h.trigger('a', 'heavy', 0, 1);
    const moved = [0.013, 0.021, 0.034].some((t) => {
      const j = h.targetJitterOffset('a', t);
      return Math.hypot(j.x, j.z) > 1e-4;
    });
    assert.ok(moved);
    const j = h.targetJitterOffset('a', 0.013);
    // mostly along the blow (z here), a little across
    assert.ok(Math.abs(j.z) >= Math.abs(j.x));
    h.step(0.2);
    assert.deepEqual(h.targetJitterOffset('a', 0.013), { x: 0, z: 0 });
  });

  it('holds the attacker only when asked, and for an explicit time', () => {
    const h = new SelectiveHitstop(config());
    h.trigger('a', 'heavy', 1, 0);
    assert.ok(!h.attackerFrozen());
    h.trigger(null, 'heavy', 0, 0, { freezeAttacker: true, overrideSec: 0.05 });
    assert.ok(h.attackerFrozen());
    h.step(0.051);
    assert.ok(!h.attackerFrozen());
    h.clear();
    assert.ok(!h.targetFrozen('a'));
  });
});

describe('CombatCameraRig', () => {
  it('trauma stops at 1 and fades on its own', () => {
    const rig = new CombatCameraRig(config());
    for (let i = 0; i < 10; i++) rig.addImpact('finisher', 1, 0);
    assert.equal(rig.currentTrauma, 1);
    rig.sample(0.25);
    assert.ok(Math.abs(rig.currentTrauma - (1 - 1.8 * 0.25)) < 1e-9);
    rig.sample(1);
    assert.equal(rig.currentTrauma, 0);
  });

  it('shakes by the square of the trauma', () => {
    // the same moment of the same noise, at two traumas
    const [full, half] = [new CombatCameraRig(config()), new CombatCameraRig(config())];
    full.addTrauma(1);
    half.addTrauma(0.5);
    const dt = 0.02;
    const a = full.sample(dt);
    const b = half.sample(dt);
    const want = ((0.5 - 1.8 * dt) / (1 - 1.8 * dt)) ** 2;
    assert.ok(Math.abs(a.offsetX) > 1e-4);
    assert.ok(Math.abs(b.offsetX / a.offsetX - want) < 1e-9);
    assert.ok(Math.abs(b.roll / a.roll - want) < 1e-9);
  });

  it('shakeScale 0 moves nothing', () => {
    const rig = new CombatCameraRig(config({ shakeScale: 0 }));
    rig.addImpact('finisher', 1, 0);
    rig.addLegacyShake(0.3);
    rig.addTrauma(1);
    for (let i = 0; i < 30; i++) {
      const s = rig.sample(1 / 60);
      assert.deepEqual([s.offsetX, s.offsetY, s.offsetZ, s.roll, s.fovOffset].map(Math.abs), [0, 0, 0, 0, 0]);
    }
  });

  it('never goes past its offset and roll limits', () => {
    const rig = new CombatCameraRig(config({ shakeScale: 3 }));
    frames(600, 1 / 120, (dt) => {
      rig.addImpact('finisher', 1, 0.5);
      rig.addTrauma(1);
      const s = rig.sample(dt);
      assert.ok(Math.hypot(s.offsetX, s.offsetY, s.offsetZ) <= MAX_SHAKE_OFFSET + 1e-9);
      assert.ok(Math.abs(s.roll) <= MAX_SHAKE_ROLL + 1e-12);
      assert.ok(s.fovOffset <= MAX_FOV_PUNCH);
    });
    assert.ok(MAX_SHAKE_ROLL <= (0.6 * Math.PI) / 180 + 1e-6);
  });

  it('the old shake calls still shake, the longer the harder', () => {
    const short = new CombatCameraRig(config());
    const long = new CombatCameraRig(config());
    short.addLegacyShake(0.08);
    long.addLegacyShake(0.3);
    assert.ok(short.currentTrauma > 0);
    assert.ok(long.currentTrauma > short.currentTrauma);
  });

  it('narrows the fov for a moment and gives back the camera its own', () => {
    const rig = new CombatCameraRig(config());
    const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 100);
    let rebuilt = 0;
    const update = camera.updateProjectionMatrix.bind(camera);
    camera.updateProjectionMatrix = () => {
      rebuilt++;
      update();
    };
    const place = () => {
      camera.position.set(0, 5, 10);
      camera.lookAt(0, 0, 0);
    };
    // idle frames cost no projection rebuild
    frames(5, 1 / 60, (dt) => {
      place();
      rig.sample(dt);
      rig.applyToCamera(camera, 42, 'lookAt');
    });
    assert.equal(rebuilt, 0);
    rig.addImpact('finisher', 1, 0);
    place();
    rig.sample(0);
    rig.applyToCamera(camera, 42, 'lookAt');
    assert.ok(Math.abs(camera.fov - (42 - HIT_FEEL_SPECS.finisher.fovPunchDeg)) < 1e-9);
    assert.equal(rebuilt, 1);
    frames(30, 1 / 60, (dt) => {
      place();
      rig.sample(dt);
      rig.applyToCamera(camera, 42, 'lookAt');
    });
    assert.equal(camera.fov, 42);
    const settled = rebuilt;
    frames(5, 1 / 60, (dt) => {
      place();
      rig.sample(dt);
      rig.applyToCamera(camera, 42, 'lookAt');
    });
    assert.equal(rebuilt, settled);
    // a resize gives a new base, which is taken at once
    rig.applyToCamera(camera, 55, 'euler');
    assert.equal(camera.fov, 55);
  });

  it('euler mode sets the roll, lookAt mode adds it', () => {
    const rig = new CombatCameraRig(config());
    rig.addTrauma(1);
    let s = rig.sample(0.01);
    for (let t = 0; Math.abs(s.roll) < 1e-4 && t < 100; t++) s = rig.sample(0.01);
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.rotation.set(-0.15, 0, 0.5);
    rig.applyToCamera(camera, 40, 'euler');
    assert.equal(camera.rotation.z, s.roll);
    camera.rotation.z = 0.5;
    rig.applyToCamera(camera, 40, 'lookAt');
    assert.ok(Math.abs(camera.rotation.z - (0.5 + s.roll)) < 1e-9);
  });
});

describe('InputBuffer', () => {
  it('keeps the latest press for its window', () => {
    const b = new InputBuffer();
    assert.equal(InputBuffer.WINDOW_SEC, 0.11);
    assert.equal(b.peek(), null);
    b.push('basic');
    b.push('slot:1');
    assert.equal(b.peek(), 'slot:1');
    b.step(0.1);
    assert.equal(b.peek(), 'slot:1');
    b.step(0.02);
    assert.equal(b.peek(), null);
    assert.equal(b.consume(), null);
  });

  it('is taken once, and only as what it is', () => {
    const b = new InputBuffer(0.2);
    b.push('basic');
    assert.equal(b.consume('slot:1'), null);
    assert.equal(b.consume('basic'), 'basic');
    assert.equal(b.consume(), null);
    b.push('slot:2');
    b.clear();
    assert.equal(b.peek(), null);
  });
});

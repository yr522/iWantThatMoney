import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import * as THREE from 'three';
import { PET_FOLLOW_STOP_DIST, PET_FOLLOW_TRIGGER_DIST, PET_GATHER_FIRST_DELAY_SEC, PET_GATHER_INTERVAL_SEC, type ActivePetSnapshot } from '@moratorium/shared';

// The controller draws name tags as DOM elements and hearts on a canvas; bare stand-ins are all it needs here.
const fakeContext = (): unknown => new Proxy({}, { get: (_t, key) => (key === 'canvas' ? undefined : () => fakeContext()), set: () => true });
class FakeEl {
  width = 0;
  height = 0;
  getContext() { return fakeContext(); }
  style: Record<string, string> = {};
  className = '';
  textContent = '';
  classList = { toggle() {} };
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

const { PetFollowerController } = await import('../src/game/petFollowerController.ts');
type Owner = Parameters<InstanceType<typeof PetFollowerController>['update']>[1][number];

const PET: ActivePetSnapshot = { species: 'squirrel', color: 'chestnut', name: '다람이', hungryAt: 0, temperament: null };
const DT = 1 / 60;
/** A sloped ground, so "on the ground" means more than y === 0. */
const GROUND_Y = (x: number, z: number) => 0.4 + x * 0.05 + z * 0.02;

function make() {
  const impacts: Array<{ nodeId: string; t: number }> = [];
  let t = 0;
  const ctrl = new PetFollowerController({
    scene: new THREE.Scene(),
    overlayEl: new FakeEl() as unknown as HTMLElement,
    sheet: null,
    shadowGeo: new THREE.PlaneGeometry(1, 1),
    shadowMat: new THREE.MeshBasicMaterial(),
    light: () => {},
    unlit: () => {},
    ground: GROUND_Y,
    onAssistImpact: (nodeId) => impacts.push({ nodeId, t }),
  });
  ctrl.selfIdHint = 'me';
  const owners = (self: Partial<Owner>, others: Owner[] = []): Owner[] => [
    { id: 'me', x: 0, z: 0, visible: true, pet: PET, emote: null, self: true, ...self }, ...others,
  ];
  const run = (sec: number, list: () => Owner[]) => {
    for (let i = 0; i < Math.round(sec / DT); i++) {
      t += DT;
      ctrl.update(DT, list());
    }
  };
  const mine = () => ctrl.positions().find((p) => p.ownerId === 'me')!;
  return { ctrl, impacts, owners, run, mine, now: () => t };
}

describe('pet follower', () => {
  it('falls behind a walking owner, then catches up and settles behind them', () => {
    const { owners, run, mine } = make();
    run(0.2, () => owners({}));
    let x = 0;
    // Walk at 4.5 m/s for 2 s: the pet is slower close by, so the gap grows past where it starts following.
    run(2, () => owners({ x: (x += 4.5 * DT) }));
    const gapWalking = x - mine().x;
    assert.ok(gapWalking > 2.4, `fell behind (${gapWalking.toFixed(2)} m)`);
    assert.ok(gapWalking < 6.5, `but kept up (${gapWalking.toFixed(2)} m)`);
    // The owner stops: the pet closes in and sits just behind.
    run(4, () => owners({ x }));
    const p = mine();
    assert.equal(p.hopping, false);
    assert.ok(Math.abs(x - p.x - PET_FOLLOW_STOP_DIST) < 0.1, `sits ${PET_FOLLOW_STOP_DIST} m behind (${(x - p.x).toFixed(2)})`);
  });

  it('keeps up with a running owner without falling out of reach', () => {
    const { owners, run, mine } = make();
    let x = 0;
    run(6, () => owners({ x: (x += 7.4 * DT) }));
    const gap = x - mine().x;
    assert.ok(gap < 8, `kept up with a run (${gap.toFixed(2)} m)`);
  });

  it('stands by the node it helps with and headbutts it every PET_GATHER_INTERVAL_SEC', () => {
    const { owners, run, mine, impacts, now } = make();
    const node = { nodeId: 'g1', x: 1.6, z: 0 };
    run(0.5, () => owners({}));
    const start = now();
    run(6, () => owners({ assist: node }));
    assert.ok(impacts.length >= 3, `hit ${impacts.length} times`);
    assert.ok(impacts.every((i) => i.nodeId === 'g1'));
    assert.ok(impacts[0].t - start >= PET_GATHER_FIRST_DELAY_SEC, 'waits before the first one');
    for (let i = 1; i < impacts.length; i++) {
      const gap = impacts[i].t - impacts[i - 1].t;
      assert.ok(Math.abs(gap - PET_GATHER_INTERVAL_SEC) < 0.05, `gap ${gap.toFixed(3)} s`);
    }
    const p = mine();
    assert.equal(p.assisting, true);
    const fromNode = Math.hypot(p.x - node.x, p.z - node.z);
    assert.ok(fromNode > 0.4 && fromNode < 1.3, `close to the node (${fromNode.toFixed(2)} m)`);
    assert.ok(Math.hypot(p.x, p.z) > 0.5, 'not on top of its owner');
  });

  it('stops at once when the owner stops gathering: a headbutt under way never lands', () => {
    const { owners, run, mine, impacts } = make();
    const node = { nodeId: 'g1', x: 1.6, z: 0 };
    run(6, () => owners({ assist: node }));
    const n = impacts.length;
    // Find the middle of a headbutt (the pet has left its spot toward the node), then stop gathering.
    let tries = 0;
    let prev = Math.hypot(mine().x - node.x, mine().z - node.z);
    for (; tries < 200; tries++) {
      run(DT, () => owners({ assist: node }));
      const d = Math.hypot(mine().x - node.x, mine().z - node.z);
      if (d < prev - 0.01) break;
      prev = d;
    }
    assert.ok(tries < 200, 'saw a lunge start');
    const before = impacts.length;
    run(3, () => owners({ assist: null }));
    assert.equal(impacts.length, before, 'no impact after the help stopped');
    assert.ok(before >= n);
    assert.equal(mine().assisting, false);
  });

  it('helps only the node the owner gathers now after they switch', () => {
    const { owners, run, impacts } = make();
    run(4, () => owners({ assist: { nodeId: 'g1', x: 1.6, z: 0 } }));
    const at = impacts.length;
    run(4, () => owners({ assist: { nodeId: 'g2', x: -1.6, z: 0.4 } }));
    assert.ok(impacts.slice(at).every((i) => i.nodeId === 'g2'));
    assert.ok(impacts.length > at);
  });

  it("acts out another player's headbutt without reporting it, and goes back to following", () => {
    const { ctrl, owners, run, impacts } = make();
    const other: Owner = { id: 'them', x: 5, z: 0, visible: true, pet: PET, emote: null, self: false };
    run(0.5, () => owners({}, [other]));
    ctrl.playRemoteBump('them', 'n1', 6.4, 0);
    // Our own pet ignores a bump told for us.
    ctrl.playRemoteBump('me', 'n2', 1, 0);
    run(1.5, () => owners({}, [other]));
    const theirs = () => ctrl.positions().find((p) => p.ownerId === 'them')!;
    assert.equal(theirs().assisting, true);
    assert.equal(ctrl.positions().find((p) => p.ownerId === 'me')!.assisting, false);
    assert.equal(impacts.length, 0, 'remote headbutts are never reported');
    run(PET_GATHER_INTERVAL_SEC * 2, () => owners({}, [other]));
    assert.equal(theirs().assisting, false, 'without news it follows again');
  });

  it('lands on the ground when the help stops mid-hop while its owner is close', () => {
    const { owners, run, mine } = make();
    const node = { nodeId: 'g1', x: 1.6, z: 0 };
    run(0.3, () => owners({}));
    // A few frames into the approach: the pet is in the air, partway through a hop.
    run(0.1, () => owners({ assist: node }));
    const mid = mine();
    assert.ok(mid.hopping && mid.lift > 0.05, `in the air (${mid.lift.toFixed(3)} m)`);
    assert.ok(Math.hypot(mid.x, mid.z) < PET_FOLLOW_TRIGGER_DIST, 'close enough that it will not start following');
    run(1, () => owners({ assist: null }));
    const p = mine();
    assert.equal(p.assisting, false);
    assert.equal(p.lift, 0, `landed (${p.lift.toFixed(3)} m)`);
    assert.equal(p.y, GROUND_Y(p.x, p.z));
    // …and stays there.
    run(2, () => owners({ assist: null }));
    assert.equal(mine().lift, 0);
  });

  it("cancelNodeAssist stops other players' pets on a node that broke, and only on that node", () => {
    const { ctrl, owners, run } = make();
    const a: Owner = { id: 'a', x: 5, z: 0, visible: true, pet: PET, emote: null, self: false };
    const b: Owner = { id: 'b', x: -5, z: 0, visible: true, pet: PET, emote: null, self: false };
    const list = () => owners({}, [a, b]);
    const of = (id: string) => ctrl.positions().find((p) => p.ownerId === id)!;
    run(0.3, list);
    ctrl.playRemoteBump('a', 'n1', 6.4, 0);
    ctrl.playRemoteBump('b', 'n2', -6.4, 0);
    run(0.1, list);
    assert.equal(of('a').assisting, true);
    assert.equal(of('b').assisting, true);
    ctrl.cancelNodeAssist('n1');
    assert.equal(of('a').assisting, false, 'stops at once');
    assert.equal(of('b').assisting, true, 'another node is untouched');
    // A queued bump for the gone node does not bring it back either.
    run(PET_GATHER_INTERVAL_SEC, list);
    assert.equal(of('a').assisting, false);
    assert.equal(of('a').lift, 0);
  });

  it('draws a pet hungry from its hungryAt on, and back to normal once fed, swapping the material only then', () => {
    const { ctrl, owners, run } = make();
    const meshOf = () => (ctrl as unknown as { followers: Map<string, { mesh: THREE.Mesh }> }).followers.get('me')!.mesh;
    let pet: ActivePetSnapshot = { ...PET, hungryAt: Date.now() + 60_000 };
    run(0.2, () => owners({ pet }));
    const fedMaterial = meshOf().material;
    assert.equal(ctrl.positions()[0].hungry, false);
    pet = { ...PET, hungryAt: Date.now() - 1 };
    run(0.1, () => owners({ pet }));
    assert.equal(ctrl.positions()[0].hungry, true);
    const hungryMaterial = meshOf().material;
    assert.notEqual(hungryMaterial, fedMaterial);
    run(0.5, () => owners({ pet }));
    assert.equal(meshOf().material, hungryMaterial, 'kept, not made again');
    pet = { ...PET, hungryAt: Date.now() + 3_600_000 };
    run(0.1, () => owners({ pet }));
    assert.equal(ctrl.positions()[0].hungry, false);
    assert.equal(meshOf().material, fedMaterial);
    ctrl.dispose();
  });

  it('hops three times for joy when fed, only up and down: following and gathering go on undisturbed', () => {
    const { ctrl, owners, run, mine, impacts } = make();
    run(0.3, () => owners({}));
    const before = mine();
    ctrl.playFeedCelebration('me');
    let top = 0;
    let landings = 0;
    let wasUp = false;
    for (let i = 0; i < 70; i++) {
      run(1 / 60, () => owners({}));
      const m = mine();
      assert.equal(m.x, before.x);
      assert.equal(m.z, before.z);
      top = Math.max(top, m.lift);
      // Up past 0.1 m, then back near the ground: one hop.
      if (m.lift > 0.1) wasUp = true;
      else if (wasUp && m.lift < 0.05) {
        landings++;
        wasUp = false;
      }
    }
    assert.ok(top > 0.3, `hops high enough (${top})`);
    assert.equal(landings, 3);
    run(0.5, () => owners({}));
    assert.equal(mine().celebrating, false);
    assert.equal(mine().lift, 0);
    // Fed while helping at a node: it keeps its spot and its headbutt rhythm.
    const node = { nodeId: 'n1', x: 2, z: 0 };
    run(PET_GATHER_FIRST_DELAY_SEC + 1, () => owners({ assist: node }));
    const n = impacts.length;
    const spot = mine();
    ctrl.playFeedCelebration('me');
    run(PET_GATHER_INTERVAL_SEC * 2, () => owners({ assist: node }));
    assert.equal(mine().assisting, true);
    assert.ok(impacts.length >= n + 1, 'still headbutts');
    assert.ok(Math.hypot(mine().x - spot.x, mine().z - spot.z) < 0.6, 'still at its spot');
  });
});

describe('temperaments', () => {
  const withT = (temperament: ActivePetSnapshot['temperament']): ActivePetSnapshot => ({ ...PET, temperament });

  it('a cuddly pet visits its resting owner now and then and hops for joy; others stay put', () => {
    for (const [t, visits] of [['cuddly', true], [null, false]] as const) {
      const { owners, run, mine } = make();
      let joy = false;
      let closest = Infinity;
      run(20, () => {
        const p = mine();
        if (p?.celebrating) joy = true;
        if (p) closest = Math.min(closest, Math.hypot(p.x, p.z));
        return owners({ pet: withT(t) });
      });
      assert.equal(joy, visits);
      assert.equal(closest < 0.7, visits, `${t}: ${closest.toFixed(2)} m`);
      assert.ok(mine().lift < 0.01 || mine().celebrating, 'never left hanging in the air');
    }
  });

  it('a timid pet keeps its owner between itself and a stranger, going round them, and calms down after', () => {
    const { ctrl, owners, run, mine } = make();
    const me = { id: 'me', x: 0, z: 0 };
    let people = [me];
    const step = (sec: number, each?: () => void) => {
      for (let i = 0; i < sec / DT; i++) {
        ctrl.update(DT, owners({ pet: withT('timid') }), people);
        each?.();
      }
    };
    step(0.5);
    assert.equal(mine().hiding, false);
    // The stranger stands on the pet's side.
    people = [me, { id: 'you', x: -3, z: 0 }];
    let nearest = Infinity;
    step(3, () => { nearest = Math.min(nearest, Math.hypot(mine().x, mine().z)); });
    assert.equal(mine().hiding, true);
    assert.ok(mine().x > 0.6, `behind the owner (${mine().x.toFixed(2)})`);
    assert.ok(nearest > 0.5, `went round them (${nearest.toFixed(2)})`);
    assert.ok(mine().lift < 0.01);
    people = [me, { id: 'you', x: -7, z: 0 }];
    step(0.5);
    assert.equal(mine().hiding, false);
    run(0.1, () => owners({ pet: withT('timid') }));
  });

  it('another pet that looks the same does not go on hiding', () => {
    const { ctrl, owners, mine } = make();
    const people = [{ id: 'me', x: 0, z: 0 }, { id: 'you', x: -3, z: 0 }];
    for (let i = 0; i < 2 / DT; i++) ctrl.update(DT, owners({ pet: withT('timid') }), people);
    assert.equal(mine().hiding, true);
    ctrl.update(DT, owners({ pet: withT('genius') }), people);
    assert.equal(mine().hiding, false);
  });

  it('a foodie runs up while the food list is open and hops longer when fed; it also visits a pet that is eating', () => {
    const { ctrl, owners, run, mine } = make();
    const list = () => owners({ pet: withT('foodie') }, [{ id: 'you', x: 4, z: 0, visible: true, pet: PET, emote: null, self: false }]);
    run(0.2, list);
    ctrl.setFoodShown(true);
    run(3, list);
    assert.equal(mine().celebrating, true);
    assert.ok(Math.hypot(mine().x, mine().z) < 0.75);
    ctrl.setFoodShown(false);
    run(3, list);
    assert.equal(mine().celebrating, false);
    ctrl.playFeedCelebration('me');
    run(1.5, list);
    assert.equal(mine().celebrating, true, 'six hops, not three');
    run(2, list);
    const before = mine().x;
    ctrl.playFeedCelebration('you', true);
    run(1, list);
    assert.ok(Math.abs(mine().x - before) < 0.05, 'being stroked is no food');
    ctrl.playFeedCelebration('you');
    run(1.2, list);
    assert.ok(mine().x > 1, `went to look (${mine().x.toFixed(2)})`);
  });

  it('a genius runs ahead to the node and waits there without hitting it, then helps once its owner swings', () => {
    const { owners, run, mine, impacts } = make();
    const node = { nodeId: 'g1', x: 5, z: 0 };
    run(0.2, () => owners({ pet: withT('genius') }));
    run(3, () => owners({ pet: withT('genius'), assist: { ...node, ahead: true } }));
    assert.equal(mine().ahead, 'g1');
    assert.ok(Math.hypot(mine().x - 5, mine().z) < 1.1);
    assert.equal(impacts.length, 0);
    run(3, () => owners({ pet: withT('genius'), x: 3.8, assist: node }));
    assert.equal(mine().ahead, null);
    assert.ok(impacts.length >= 1);
    // They stop but stay close: it waits again, and hits nothing.
    const hits = impacts.length;
    run(5, () => owners({ pet: withT('genius'), x: 3.8, assist: { ...node, ahead: true } }));
    assert.equal(mine().ahead, 'g1');
    assert.equal(impacts.length, hits);
    run(0.1, () => owners({ pet: withT('genius'), x: 3.8 }));
    assert.equal(mine().assisting, false);
  });

  it('shows the stroke bubble only on our own pet, when it is time, and not while being stroked', () => {
    const { ctrl, owners, run, mine } = make();
    const other: Owner = { id: 'you', x: 4, z: 0, visible: true, pet: PET, emote: null, self: false };
    run(0.1, () => owners({}, [other]));
    assert.equal(mine().bubble, false);
    run(0.1, () => owners({ strokeReady: true }, [other]));
    assert.equal(mine().bubble, true);
    assert.equal(ctrl.positions().find((p) => p.ownerId === 'you')!.bubble, false);
    run(0.1, () => owners({ strokeReady: true, stroking: true }, [other]));
    assert.equal(mine().bubble, false);
  });
});

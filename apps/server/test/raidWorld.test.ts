import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import {
  RAID_REVIVE_SEC, RAID_STAGES, RAID_WIPE_SEC, RaidReader, RaidSession, RaidTeller, DUNGEON_ZONES,
  decodeRaidAct, decodeRaidResult, encodeRaidAct, encodeRaidResult, floorDistance, inRaidShape, raidCentre, raidDepth, raidEnemyStats, raidMetres, raidPx, raidWidth,
  type RaidAct, type RaidEvent, type RaidLook, type RaidState,
} from '@moratorium/shared';

/** The same numbers on every run. */
const seeded = (seed = 7) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const act = (x: number, y: number, more: Partial<RaidAct> = {}): RaidAct =>
  ({ seq: 1, x, y, face: 1, anim: 0, up: 0, hp: 1, down: false, life: 0, hits: [], ccs: [], moves: [], holds: [], heals: [], fx: [], ...more });
const at = (x: number, z = 0) => raidPx(x, raidCentre(x) + z);
const DT = 0.05;

/** Plays a run with everyone standing at the next enemy and striking it. */
function playThrough(size: number, damage: number, watch?: (s: RaidSession, events: RaidEvent[]) => void) {
  const session = new RaidSession(Array.from({ length: size }, (_, i) => i), seeded());
  const spots = Array.from({ length: size }, () => at(0));
  let seq = 0;
  for (let t = 0; t < 900 && session.world.phase !== 'exit'; t += DT) {
    seq++;
    for (let seat = 0; seat < size; seat++) {
      const { world } = session;
      const foe = world.foes.find((f) => Math.floor(f.id / 10) === world.index);
      const goal = foe ?? at(Math.min(104, (RAID_STAGES[world.index + 1]?.start ?? 100) + 0.5));
      const spot = spots[seat];
      const far = floorDistance(spot, goal);
      if (far > (foe ? 60 : 4)) {
        spot.x += ((goal.x - spot.x) / far) * 240 * DT;
        spot.y += ((goal.y - spot.y) / far) * 240 * DT;
      }
      const hits = foe && far < 120 ? [{ id: foe.id, damage: damage * (seat + 1) }] : [];
      session.hear(seat, act(spot.x, spot.y, { seq, hits, life: session.players[seat].life }));
    }
    session.step(DT);
    watch?.(session, session.takeEvents());
  }
  return session;
}

describe('forest raid', () => {
  it('hits twice as hard as the automatic forest, for one to four players', () => {
    const zone = DUNGEON_ZONES.zone1_forest;
    for (const [party, scale] of [[1, 1], [2, 1.1], [3, 1.2], [4, 1.3]] as const) {
      assert.equal(raidEnemyStats('boar', party).atk, Math.round(zone.bossBaseAtk * scale * 2));
      assert.equal(raidEnemyStats('goblin', party).atk, Math.round(zone.mobBaseAtk * 1.1 * scale * 2));
    }
    assert.equal(raidEnemyStats('boar', 2).hp, Math.round(zone.bossBaseHp * 1.75));
  });

  it('knows what stands inside every shape', () => {
    const way = { ax: 1, ay: 0 };
    assert.ok(inRaidShape({ kind: 'circle', x: 0, y: 0, r: 50 }, { x: 49, y: 0 }));
    assert.ok(!inRaidShape({ kind: 'circle', x: 0, y: 0, r: 50 }, { x: 0, y: 49 })); // depth counts more
    assert.ok(!inRaidShape({ kind: 'ring', x: 0, y: 0, r: 100, inner: 60 }, { x: 40, y: 0 }));
    assert.ok(inRaidShape({ kind: 'ring', x: 0, y: 0, r: 100, inner: 60 }, { x: 80, y: 0 }));
    assert.ok(inRaidShape({ kind: 'lane', x: 0, y: 0, ...way, length: 200, half: 20 }, { x: 150, y: 10 }));
    assert.ok(!inRaidShape({ kind: 'lane', x: 0, y: 0, ...way, length: 200, half: 20 }, { x: -60, y: 0 }));
    assert.ok(inRaidShape({ kind: 'fan', x: 0, y: 0, ...way, r: 100, half: 1 }, { x: 70, y: 20 }));
    assert.ok(!inRaidShape({ kind: 'fan', x: 0, y: 0, ...way, r: 100, half: 1 }, { x: -70, y: 0 }));
  });

  it('lets enemies sleep until someone comes near, then wakes their neighbours and goes for the player', () => {
    const session = new RaidSession([0], seeded());
    const far = at(0);
    session.hear(0, act(far.x, far.y));
    const { foes } = session.world;
    const before = foes.map(({ x, y }) => ({ x, y }));
    for (let t = 0; t < 2; t += DT) session.step(DT);
    assert.deepEqual(foes.map(({ x, y }) => ({ x, y })), before);
    const near = at(3);
    const was = floorDistance(foes[0], near);
    for (let t = 0; t < 2; t += DT) {
      session.hear(0, act(near.x, near.y));
      session.step(DT);
    }
    assert.ok(floorDistance(foes[0], near) < was - 40);
    assert.ok(foes[1].x < before[1].x);
    assert.deepEqual({ x: foes[4].x, y: foes[4].y }, before[4], 'the far end still sleeps');
  });

  it('goes from the first path to the end with one and with four players, and nobody leaves the trail', () => {
    const looks = new Set<RaidLook>();
    for (const size of [1, 4]) {
      const phases = new Set<string>();
      let most = 0;
      const session = playThrough(size, 10 / size, (s, events) => {
        phases.add(s.world.phase);
        for (const e of events) if (e.type === 'tell') looks.add(e.attack.look);
        most = Math.max(most, new Set(s.world.attacks.map((a) => a.by)).size);
        for (const f of s.world.foes) {
          const x = raidMetres(f.x);
          assert.ok(Number.isFinite(f.x) && Number.isFinite(f.y));
          assert.ok(Math.abs(raidDepth(f.y) - raidCentre(x)) <= raidWidth(x) + 0.01);
        }
      });
      assert.equal(session.world.phase, 'exit');
      assert.deepEqual([...phases].sort(), ['arrival', 'clear', 'departure', 'exit', 'fight', 'walk']);
      assert.ok(most <= size + 1, 'never all at once');
      const result = session.result!;
      assert.equal(result.size, size);
      assert.equal(result.mvp, size - 1); // whoever hits hardest
      assert.equal(result.dealt.length, size);
      const all = RAID_STAGES.flatMap((s) => s.spawns).reduce((n, [kind]) => n + raidEnemyStats(kind, size).hp, 0);
      assert.equal(result.dealt.reduce((n, d) => n + d.damage, 0), all, 'only what it really cost them counts');
    }
    for (const look of ['lunge', 'swing', 'slam', 'gore', 'stomp', 'wave', 'rain'] as const) assert.ok(looks.has(look), look);
  });

  it('charges at someone far away, and is called off by a stun for everyone but the boss', () => {
    const session = new RaidSession([0], seeded(3));
    session.world.restart(3);
    const looks = new Set<string>();
    const spot = at(86);
    for (let t = 0; t < 12; t += DT) {
      session.hear(0, act(spot.x, spot.y, { life: session.players[0].life }));
      // it is thrown back again and again, so it never comes close
      session.step(DT);
      session.world.foes[0].x = at(100).x;
      for (const e of session.takeEvents()) if (e.type === 'tell') looks.add(e.attack.look);
    }
    assert.ok(looks.has('charge'));

    const small = new RaidSession([0], seeded());
    const near = at(6);
    let told = -1;
    for (let t = 0; t < 8 && told < 0; t += DT) {
      small.hear(0, act(near.x, near.y));
      small.step(DT);
      told = small.world.attacks[0]?.by ?? -1;
    }
    assert.ok(told >= 0);
    small.takeEvents();
    small.hear(0, act(near.x, near.y, { ccs: [{ id: told, cc: { type: 'stun', sec: 1 } }] }));
    small.step(DT);
    assert.ok(small.takeEvents().some((e) => e.type === 'off' && e.by === told));
    assert.ok(!small.world.attacks.some((a) => a.by === told));
  });

  it('roars once below half its health', () => {
    const session = new RaidSession([0], seeded());
    session.world.restart(3);
    const spot = at(95);
    session.hear(0, act(spot.x, spot.y, { life: 0 }));
    session.step(DT);
    session.takeEvents();
    const { maxHp } = session.world.foes[0];
    for (let i = 0; i < 6; i++) session.hear(0, act(spot.x, spot.y, { hits: [{ id: 30, damage: maxHp * 0.12 }] }));
    assert.equal(session.takeEvents().filter((e) => e.type === 'enraged').length, 1);
    session.step(DT);
    assert.equal(session.world.foes[0].pose, 'roar');
  });

  it('gets someone up again while another stands, and starts the part over when nobody does', () => {
    const session = new RaidSession([0, 1], seeded());
    const spot = at(0);
    const tell = (seat: number, down: boolean) => session.hear(seat, act(spot.x, spot.y, { down, hp: down ? 0 : 1, life: session.players[seat].life }));
    tell(0, false);
    tell(1, true);
    assert.equal(session.players[1].state, 'down');
    for (let t = 0; t <= RAID_REVIVE_SEC + 0.2; t += DT) {
      tell(0, false);
      session.hear(1, act(spot.x, spot.y, { down: true, hp: 0, life: 0 }));
      session.step(DT);
    }
    assert.deepEqual([session.players[1].state, session.players[1].hp, session.players[1].life], ['fighting', 0.5, 1]);

    session.world.hit(0, 1e6);
    tell(0, true);
    tell(1, true);
    for (let t = 0; t <= RAID_WIPE_SEC + 0.2; t += DT) {
      for (const seat of [0, 1]) session.hear(seat, act(spot.x, spot.y, { down: true, hp: 0, life: seat }));
      session.step(DT);
    }
    assert.equal(session.world.tries, 1);
    assert.equal(session.world.foes.length, RAID_STAGES[0].spawns.length);
    assert.ok(session.players.every((p) => p.state === 'fighting' && p.hp === 1));
  });

  it('stays won when the last one standing falls with the boss', () => {
    const session = new RaidSession([0], seeded());
    const spot = at(3);
    session.hear(0, act(spot.x, spot.y));
    session.step(DT);
    session.world.restart(3);
    for (let t = 0; session.world.phase !== 'fight' && t < 10; t += DT) {
      session.hear(0, act(spot.x, spot.y));
      session.step(DT);
    }
    const { tries } = session.world;
    session.hear(0, act(spot.x, spot.y, { down: true, hp: 0, hits: [{ id: session.world.foes[0].id, damage: 1e6 }] }));
    assert.ok(session.result);
    // and nobody looks any more
    for (let t = 0; t < 8; t += DT) session.step(DT);
    assert.deepEqual([session.world.phase, session.world.foes.length, session.world.tries, session.players[0].life], ['exit', 0, tries, 1]);
  });

  it('waits for the others to load, leaves silent players alone and gets weaker when someone goes', () => {
    const session = new RaidSession([0, 1], seeded());
    const near = at(5);
    session.hear(0, act(near.x, near.y));
    session.step(1);
    assert.equal(session.started, false);
    session.hear(1, act(near.x, near.y));
    session.step(DT);
    assert.equal(session.started, true);
    session.step(4); // both silent
    assert.ok(session.players.every((p) => p.state === 'away'));
    const elapsed = session.world.elapsed;
    session.step(1);
    assert.equal(session.world.elapsed, elapsed, 'the world waits');
    const { maxHp } = session.world.foes[0];
    session.leave(1);
    assert.ok(session.world.foes[0].maxHp < maxHp);
  });

  it('says the same over the wire as it knows itself', () => {
    const reader = new RaidReader();
    const teller = new RaidTeller();
    const session = new RaidSession([0, 1], seeded());
    const spot = at(6);
    let state: RaidState | null = null;
    let bytes = 0;
    let messages = 0;
    for (let t = 0; t < 20; t += 0.1) {
      for (const seat of [0, 1]) {
        const sent = JSON.parse(JSON.stringify(encodeRaidAct(act(spot.x, spot.y, { seq: messages + 1, hits: [{ id: 0, damage: 7 }], fx: [{ kind: 'cast', vfxId: 'knight_slash', x: 1 }] }))));
        session.hear(seat, decodeRaidAct(sent, { damage: 100, heal: 100, classId: 'knight' })!);
      }
      session.step(0.1);
      const text = teller.message(session);
      bytes += text.length;
      messages++;
      state = reader.read(JSON.parse(text));
      assert.deepEqual(state!.foes.map((f) => f.id).sort((a, b) => a - b), session.world.foes.map((f) => f.id).sort((a, b) => a - b));
      for (const f of state!.foes) {
        const own = session.world.foes.find((it) => it.id === f.id)!;
        assert.ok(Math.abs(own.x - f.x) <= 1 && own.hp === f.hp && own.maxHp === f.maxHp && own.pose === f.pose);
      }
    }
    assert.equal(state!.seats[1].seq, messages);
    assert.ok(bytes / messages < 900, `${Math.round(bytes / messages)} bytes a message`);
    const r = { sec: 12, size: 2, mvp: 1, dealt: [{ seat: 1, damage: 9 }, { seat: 0, damage: 3 }] };
    assert.deepEqual(decodeRaidResult(JSON.parse(JSON.stringify(encodeRaidResult(r)))), r);
  });

  it('bounds whatever a changed game could send', () => {
    const limits = { damage: 1000, heal: 200, classId: 'knight' };
    const raw = (more: object) => decodeRaidAct({ n: 1, p: [0, 0, 1, 0, 0, 100, 0, 0], ...more }, limits)!;
    assert.equal(decodeRaidAct({ n: 1, p: 'x' }, limits), null);
    assert.equal(decodeRaidAct({ n: 1, p: [NaN, 0, 1, 0, 0, 1, 0, 0] }, limits), null);
    assert.equal(raw({ h: [[1, 1e12]] }).hits[0].damage, 1000);
    assert.equal(raw({ h: Array.from({ length: 999 }, () => [1, 1]) }).hits.length, 60);
    assert.deepEqual(raw({ g: [[1, 50]], o: [1] }).heals, [], 'a knight heals nobody');
    assert.deepEqual(decodeRaidAct({ n: 1, p: [0, 0, 1, 0, 0, 100, 0, 0], g: [[1, 9999]] }, { ...limits, classId: 'healer' })!.heals, [{ seat: 1, amount: 200 }]);
    const fx = raw({ f: [{ kind: 'cast', vfxId: 'x', hits: 1e9, x: 1e9 }, { kind: '<img>' }, [1], { a: { b: { c: 1 } } }] }).fx as Array<Record<string, number>>;
    assert.equal(fx.length, 1);
    assert.deepEqual([fx[0].hits, fx[0].x], [30, 9000]);
  });
});

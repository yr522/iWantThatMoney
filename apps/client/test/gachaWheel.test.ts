import assert from 'node:assert/strict';
import test from 'node:test';
import { CENTER_RATES, RING_RATES, RING_SOCKETS, rollGacha, rollRarity } from '../src/gacha/gachaRules';
import { CRUISE_SPEED, REVEAL_SPEED, RISE_SECONDS, SOCKET_STEP, angleDelta, cruiseTurn, planStop, ratchet, revealBeat, socketAtTop, stopAngle } from '../src/gacha/gachaWheel';

test('stopped at any angle, the ring slows onto a notch without a jump in speed and never turns back', () => {
  for (const direction of [1, -1] as const) {
    for (let from = -370; from < 9000; from += 13.7) {
      const plan = planStop(from, direction, CRUISE_SPEED, REVEAL_SPEED);
      let last = from;
      for (let t = 0; t <= plan.seconds + 0.1; t += 1 / 60) {
        const angle = stopAngle(plan, t);
        assert.ok((angle - last) * direction >= -1e-9);
        last = angle;
      }
      assert.ok(Math.abs(last / SOCKET_STEP - Math.round(last / SOCKET_STEP)) < 1e-9);
      assert.ok(Math.abs(plan.seconds - 1.02) < 0.05);
      assert.ok(Math.abs(Math.abs(stopAngle(plan, 0.001) - from) / 0.001 - CRUISE_SPEED) < 5);
    }
  }
});

test('the race builds from the hand to full speed and then holds it', () => {
  const speed = (t: number) => (cruiseTurn(t + 0.001, CRUISE_SPEED) - cruiseTurn(t, CRUISE_SPEED)) / 0.001;
  assert.equal(cruiseTurn(0, CRUISE_SPEED), 0);
  assert.ok(speed(0) < CRUISE_SPEED / 2);
  for (const t of [RISE_SECONDS, 1, 60]) assert.ok(Math.abs(speed(t) - CRUISE_SPEED) < 1);
});

test('ten clicks bring every socket to the top once, either way round', () => {
  for (const direction of [1, -1]) {
    const seen = new Set<number>();
    for (let i = 1; i <= RING_SOCKETS; i++) seen.add(socketAtTop(720 + direction * i * SOCKET_STEP));
    assert.equal(seen.size, RING_SOCKETS);
  }
});

test('a click starts and ends exactly on its notch', () => {
  assert.equal(ratchet(-1), 0);
  assert.ok(Math.abs(ratchet(0)) < 1e-9);
  assert.equal(ratchet(1), 1);
  assert.equal(ratchet(5), 1);
});

test('the first click takes over at the speed the slowing ring has, whatever it shows', () => {
  for (const direction of [1, -1] as const) {
    const spin = planStop(17, direction, CRUISE_SPEED, REVEAL_SPEED);
    const speed = Math.abs(stopAngle(spin, spin.seconds) - stopAngle(spin, spin.seconds - 0.002)) / 0.002;
    for (const rarity of ['common', 'rare', 'epic'] as const) {
      const beat = revealBeat(rarity, true);
      const click = (ratchet(0.002 / beat.turn) * SOCKET_STEP) / 0.002;
      assert.equal(beat.hold, 0);
      assert.ok(Math.abs(speed - click) < 12, `${speed} vs ${click}`);
    }
  }
});

test('turning a finger past the left side does not jump', () => {
  assert.equal(angleDelta(179, -179), 2);
  assert.equal(angleDelta(-179, 179), -2);
});

test('rates add up to 100 and the middle socket is always rare or better', () => {
  for (const rates of [RING_RATES, CENTER_RATES]) assert.equal(Object.values(rates).reduce((a, b) => a + b, 0), 100);
  for (const n of [0, 0.3, 0.8499, 0.85, 0.999999]) assert.ok(['rare', 'epic'].includes(rollRarity(CENTER_RATES, () => n)));
  assert.equal(rollRarity(RING_RATES, () => 0.999999), 'epic');
  assert.equal(rollGacha().ring.length, RING_SOCKETS);
});

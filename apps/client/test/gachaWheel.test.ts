import assert from 'node:assert/strict';
import test from 'node:test';
import { CENTER_RATES, RING_RATES, RING_SOCKETS, rollGacha, rollRarity } from '../src/gacha/gachaRules';
import { SOCKET_STEP, angleDelta, planSpin, ratchet, socketAtTop, spinAngle } from '../src/gacha/gachaWheel';

test('a spin from any angle ends with a socket exactly at twelve o\'clock and never turns back', () => {
  for (const direction of [1, -1] as const) {
    for (let from = -370; from < 370; from += 13.7) {
      const plan = planSpin(from, direction);
      let last = from;
      for (let t = 0; t <= plan.seconds + 0.1; t += 1 / 60) {
        const angle = spinAngle(plan, t);
        assert.ok((angle - last) * direction >= -1e-9);
        last = angle;
      }
      assert.ok(Math.abs(last / SOCKET_STEP - Math.round(last / SOCKET_STEP)) < 1e-9);
      assert.ok(Math.abs(last - from) > 3 * 360);
    }
  }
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

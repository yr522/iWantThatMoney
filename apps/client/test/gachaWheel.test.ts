import assert from 'node:assert/strict';
import test from 'node:test';
import { CENTER_RATES, RING_RATES, RING_SOCKETS, rollGacha, rollRarity } from '../src/gacha/gachaRules';
import { SOCKET_STEP, angleDelta, notchShare, planReveal, planSpin, socketAtTop, spinAngle } from '../src/gacha/gachaWheel';

test('a spin from any angle ends with a socket exactly at twelve o\'clock and never turns back', () => {
  for (const direction of [1, -1] as const) {
    for (let from = -370; from < 370; from += 13.7) {
      const plan = planSpin(from, direction, 180);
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

test('the lights begin at the very speed the spin ends with, and the ring never jerks, stops or turns back between them', () => {
  const ring = ['common', 'rare', 'uncommon', 'epic', 'common', 'rare', 'epic', 'epic', 'common', 'rare'] as const;
  const steps = planReveal(ring);
  for (const direction of [1, -1] as const) {
    const spin = planSpin(17, direction, steps[0].enter);
    const end = Math.abs(spinAngle(spin, spin.seconds) - spinAngle(spin, spin.seconds - 0.004)) / 0.004;
    assert.ok(Math.abs(end - steps[0].enter) < 6, `${end} vs ${steps[0].enter}`);
  }
  steps.forEach((step, i) => {
    assert.ok(Math.abs(notchShare(step, 0)) < 1e-9 && Math.abs(notchShare(step, step.seconds) - 1) < 1e-9);
    let last = 0;
    for (let t = 0.005; t < step.seconds; t += 0.005) {
      const now = notchShare(step, t);
      assert.ok(now > last && now < 1);
      last = now;
    }
    if (i) assert.equal(step.enter, steps[i - 1].leave);
    // Slopes the curve would have to clip are a jerk.
    assert.ok((step.enter * step.seconds) / SOCKET_STEP <= 3.0001 && (step.leave * step.seconds) / SOCKET_STEP <= 3.0001);
  });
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

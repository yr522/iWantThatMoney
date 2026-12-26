import assert from 'node:assert/strict';
import test from 'node:test';
import { CENTER_RATES, RING_RATES, RING_SOCKETS, rollGacha, rollRarity } from '../src/gacha/gachaRules';
import { LAUNCH_DEG, REVEAL_SPEED, SOCKET_STEP, angleDelta, clickTravel, planSpin, pullAngle, ratchet, revealBeat, socketAtTop, spinAngle } from '../src/gacha/gachaWheel';

test('a spin from any angle ends with a socket exactly at twelve o\'clock and never turns back', () => {
  for (const direction of [1, -1] as const) {
    for (let from = -370; from < 370; from += 13.7) {
      const plan = planSpin(from, direction, REVEAL_SPEED);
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

test('the first click takes over at the speed the slowing ring has, whatever it shows', () => {
  for (const direction of [1, -1] as const) {
    const spin = planSpin(17, direction, REVEAL_SPEED);
    const speed = Math.abs(spinAngle(spin, spin.seconds) - spinAngle(spin, spin.seconds - 0.002)) / 0.002;
    for (const rarity of ['common', 'uncommon', 'rare', 'epic'] as const) {
      const beat = revealBeat(rarity, true);
      const click = (clickTravel(0.002 / beat.turn, true) * SOCKET_STEP) / 0.002;
      assert.equal(beat.hold, 0);
      assert.ok(Math.abs(speed - click) < 12, `${speed} vs ${click}`);
      const at = clickTravel(beat.lit, true);
      assert.ok(at > 0.9 && at < 1);
      assert.ok(clickTravel(beat.lit + 0.04, true) > at);
    }
  }
});

test('resistance increases in either direction without reversing or jumping at launch', () => {
  const half = pullAngle(LAUNCH_DEG / 2);
  const full = pullAngle(LAUNCH_DEG);
  assert.ok(half < full && full < 2 * half && full < LAUNCH_DEG);
  assert.equal(pullAngle(-LAUNCH_DEG), -full);
  assert.equal(pullAngle(180), full);
});

test('later clicks start at rest, hit the notch, rebound once and hold it', () => {
  for (const rarity of ['common', 'uncommon', 'rare', 'epic'] as const) {
    const beat = revealBeat(rarity, false);
    assert.ok(clickTravel(0.001, false) < 0.00001);
    assert.ok(Math.abs(clickTravel(beat.lit, false) - 1) < 0.02);
    const peak = clickTravel(0.73, false);
    assert.ok(peak > 1.02 && peak < 1.08);
    assert.equal(clickTravel(1, false), 1);
    assert.ok(beat.after >= 0.08);
    assert.equal(beat.hold > 0, rarity === 'rare' || rarity === 'epic');
  }
  const rare = revealBeat('rare', false), epic = revealBeat('epic', false);
  assert.ok(rare.hold < epic.hold && rare.after < epic.after);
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

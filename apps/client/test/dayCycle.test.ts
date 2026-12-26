import assert from 'node:assert/strict';
import test from 'node:test';
import { DAY_MS, clockText, daylightAt, gameHour, hourAt, moonWay, phaseAt, setServerTime, sunWay, sunsetHour } from '../src/game/dayCycle';

test('one real hour is one game day and goes round', () => {
  assert.equal(DAY_MS, 3_600_000);
  assert.equal(hourAt(0), 0);
  assert.equal(hourAt(DAY_MS / 2), 12);
  assert.equal(hourAt(DAY_MS * 5 + DAY_MS / 4), 6);
  assert.equal(hourAt(-DAY_MS / 4), 18);
});

test('every hour has its part of the day', () => {
  assert.deepEqual([0, 3.99, 4, 5.99, 6, 19.99, 20, 21.99, 22, 23.99].map(phaseAt), [
    'night', 'night', 'dawn', 'dawn', 'day', 'day', 'dusk', 'dusk', 'night', 'night',
  ]);
});

test('the day keeps the plain colours, the night is full, and nothing jumps in between', () => {
  for (const hour of [6, 9, 12, 17, 20]) {
    const { warm, night } = daylightAt(hour);
    assert.equal(warm, 0);
    assert.equal(night, 0);
  }
  for (const hour of [22, 23.9, 0, 2, 4]) assert.equal(daylightAt(hour).night, 1);
  const step = 1 / 60;
  for (let hour = 0; hour < 24; hour += step) {
    const a = daylightAt(hour);
    const b = daylightAt((hour + step) % 24);
    assert.ok(Math.abs(a.night - b.night) < 0.05, `night at ${hour}`);
    // Under a full night the colour of the low sun is covered.
    if (a.night < 1 || b.night < 1) assert.ok(Math.abs(a.warm - b.warm) < 0.05, `warm at ${hour}`);
  }
});

test('the sunset scene ends in the night, and either the sun or the moon is up', () => {
  assert.equal(phaseAt(sunsetHour(0)), 'dusk');
  assert.equal(daylightAt(sunsetHour(0)).warm, 0);
  assert.equal(daylightAt(sunsetHour(1)).night, 1);
  for (let hour = 0.1; hour < 24; hour += 0.2) assert.notEqual(sunWay(hour) === null, moonWay(hour) === null, `at ${hour}`);
  assert.equal(moonWay(1), 0.5);
  assert.equal(sunWay(13), 0.5);
});

test('the clock moves in steps of ten minutes', () => {
  assert.equal(clockText(14.34), '낮 14:20');
  assert.equal(clockText(4.5), '새벽 04:30');
  assert.equal(clockText(20 + 4 / 6), '노을 20:40');
  assert.equal(clockText(23.999), '밤 23:50');
});

test('the hour follows the server, not the clock of the device', () => {
  const server = DAY_MS * 1000 + DAY_MS / 2;
  setServerTime(server);
  try {
    assert.ok(Math.abs(gameHour() - 12) < 0.01);
  } finally {
    setServerTime(Date.now());
  }
});

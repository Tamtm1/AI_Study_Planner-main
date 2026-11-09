import test from 'node:test';
import assert from 'node:assert/strict';
import { InteractionClock } from '../src/features/learning/interactionClock.ts';

test('15 minutes of active reading with interaction is retained across bounded pulses', () => {
  const clock = new InteractionClock(0, true); let seconds = 0;
  for (let time = 30_000; time <= 900_000; time += 30_000) {
    clock.sample(time, true, time % 60_000 === 0); seconds += clock.takeSeconds();
  }
  assert.equal(seconds, 900);
});
test('idle grace is finite; a background change during an in-flight pulse cannot count hidden time', () => {
  const clock = new InteractionClock(0, true);
  clock.sample(10_000, false); // blur while the network is busy
  clock.sample(30_000, false);
  assert.equal(clock.takeSeconds(), 10);
  clock.sample(300_000, false); assert.equal(clock.takeSeconds(), 0);
  clock.sample(300_000, true, true);
  let seconds = 0;
  for (const time of [330_000, 360_000, 390_000, 420_000, 500_000]) {
    clock.sample(time, true); seconds += clock.takeSeconds();
  }
  assert.equal(seconds, 90); assert.equal(clock.active, false);
});
test('long suspension is bounded, fractions are retained and backward clocks never subtract time', () => {
  const clock = new InteractionClock(0, true);
  clock.sample(1600, true); assert.equal(clock.takeSeconds(), 1);
  clock.sample(2000, true); assert.equal(clock.takeSeconds(), 1);
  clock.sample(1000, true); assert.equal(clock.takeSeconds(), 0);
  clock.sample(600_000, true); assert.equal(clock.takeSeconds(), 35);
});

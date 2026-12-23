import test from 'node:test';
import assert from 'node:assert/strict';
import { RACES } from '../site/js/races.js';
import { RULES, SCORES, at, load, order } from '../site/js/race.js';

for (const rule of Object.keys(RULES)) test(`${rule}: the race follows the recorded run`, () => {
  const race = load(rule);
  assert.equal(Math.max(...race.cars.map((c) => c.finish)), race.end);
  for (let t = 1; t <= race.end; t++) assert.ok(race.cars.filter((c) => at(c, t).state === 'run').length <= 1, `one processor at ${t}`);
  for (const c of race.cars) {
    assert.equal(c.states.length, race.end); assert.equal(at(c, 0).along, 0); assert.equal(at(c, c.finish).state, 'done'); assert.ok(at(c, c.finish).along > .999 && at(c, c.finish - 4).along < 1);
    for (let t = .5; t < race.end; t += .5) assert.ok(at(c, t).along >= at(c, t - .5).along);
    assert.equal(c.finish - c.wait, load('FCFS').cars[c.id - 1].finish - load('FCFS').cars[c.id - 1].wait);
  }
  assert.deepEqual(order(race, race.end).map((r) => r.car.finish), race.cars.map((c) => c.finish).sort((a, b) => a - b));
});
test('totals match what the original printed', () => {
  assert.deepEqual(Object.values(RACES).map((r) => [r.end, r.busy, r.finish, r.first]), [[643, 86, 521.25, 24.38], [664, 83.28, 470.12, 27.12], [630, 87.78, 521.5, 15.75]]);
  assert.ok(SCORES.every((s) => s.cells.some((c) => c.best)));
});

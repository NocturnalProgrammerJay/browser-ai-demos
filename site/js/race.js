// Turns the recorded runs into a race. No page code here, so it can be tested.
import { RACES } from './races.js';
export const RULES = { FCFS: ['First come, first served', 'Whoever is first in line goes next.'], SJF: ['Shortest job first', 'The quickest task goes next.'], MLFQ: ['Feedback queues', 'Everyone gets a short turn. Long tasks move to a slower line.'] };

/** One rule's run. A car moves whenever its program is getting work done, and stops while it waits in line. */
export function load(rule) {
  const { end, cars } = RACES[rule];
  return { rule, end, cars: cars.map((c, i) => {
    const states = c.states.split('|').map((p) => p.slice(-1).repeat(Number(p.slice(0, -1)))).join('');
    const done = new Float32Array(end + 1);
    for (let t = 1; t <= end; t++) done[t] = done[t - 1] + (/[rd]/.test(states[t - 1]) || t === c.finish ? 1 : 0);
    for (let t = 1; t <= end; t++) done[t] /= done[end];
    return { ...c, id: i + 1, states, done };
  }) };
}
export function at(car, time) {
  const end = car.done.length - 1, t = Math.min(Math.max(time, 0), end), low = Math.floor(t);
  const state = time <= 0 ? 'grid' : time >= car.finish ? 'done' : { r: 'run', d: 'disk' }[car.states[Math.min(Math.ceil(t), end) - 1]] ?? 'line';
  return { state, along: low >= end ? 1 : car.done[low] + (car.done[low + 1] - car.done[low]) * (t - low) };
}
/** Cars in race order: finished ones by time, then whoever is furthest along */
export const order = (race, time) => race.cars.map((car) => ({ car, ...at(car, time) })).sort((a, b) => (a.state === 'done') !== (b.state === 'done') ? (a.state === 'done' ? -1 : 1) : a.state === 'done' ? a.car.finish - b.car.finish : b.along - a.along || a.car.id - b.car.id);

export const SCORES = [['busy', 'Processor kept busy', '%', 1], ['wait', 'Average wait in line', ' ms', -1], ['finish', 'Average finish time', ' ms', -1], ['first', 'Average time to first turn', ' ms', -1], ['end', 'Everyone finished by', ' ms', -1]].map(([key, name, unit, way]) => {
  const values = Object.keys(RULES).map((r) => RACES[r][key]), best = way > 0 ? Math.max(...values) : Math.min(...values);
  return { name, cells: values.map((v) => ({ text: `${Math.round(v)}${unit}`, best: v === best })) };
});
export const place = (n) => `${n}${['th', 'st', 'nd', 'rd'][n] ?? 'th'}`;

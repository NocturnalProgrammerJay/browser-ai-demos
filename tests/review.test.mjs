import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { ASKS, PEOPLE, SECTIONS, level, missing, nextStep, score } from '../site/js/review.js';

const all = (v, over = {}) => ({ ...Object.fromEntries(ASKS.map((q) => [q.id, Math.min(v, q.options.length - 1)])), ...over });

test('lowest and highest answers', () => {
  assert.equal(score(all(0)).level, 0);
  assert.equal(score(all(9)).level, 6);
  assert.equal(nextStep(score(all(9))), null);
});
test('an unrelated degree counts as the lowest one', () => {
  assert.equal(score(all(9, { field: 0 })).factors.degree, 1);
});
test('the sample people are complete and land on different levels', () => {
  for (const p of PEOPLE) assert.equal(missing(p.answers).length, 0);
  const levels = PEOPLE.map((p) => score(p.answers).level);
  assert.equal(new Set(levels).size, 3);
  assert.equal(levels[0], 0);
});
test('the suggested step really reaches the level it promises', () => {
  for (let c = 0; c < 4; c++) for (let p = 0; p < 3; p++) for (let o = 0; o < 3; o++) for (let d = 1; d < 5; d++) {
    const factors = { certified: c, portfolio: p, position: o, degree: d }, now = level(factors), up = nextStep({ level: now, factors });
    assert.ok(now >= 0 && now <= 6);
    if (up) assert.ok(up.to > now && up.text);
  }
});
test('question ids are unique', () => assert.equal(new Set(ASKS.map((q) => q.id)).size, ASKS.length));

// Compares with our 2022 server code when a copy of that private project sits next to this one
const original = new URL('../../enter-app/netlify/functions/epr-handler.js', import.meta.url);
test('gives the same level as the 2022 server', { skip: !fs.existsSync(original) }, async () => {
  const box = { exports: {}, JSON, Number }; vm.runInNewContext(fs.readFileSync(original, 'utf8'), box);
  const skill = { methods: [1, 2], engage: [3], interactive: [4], systems: [5], psychology: [6], partners: [7], green: [8], digital: [9], projects: [10], assess: [11], design: [12], elsewhere: [13], lifelong: [14] };
  let seed = 7; const roll = (n) => { seed = (seed * 48271) % 2147483647; return seed % n; };
  const seen = new Set();
  for (let i = 0; i < 20000; i++) {
    const lean = roll(4), a = Object.fromEntries(ASKS.map((q) => { const n = q.options.length, v = roll(n); return [q.id, lean === 0 ? Math.min(v, roll(n)) : lean === 1 ? Math.max(v, roll(n)) : v]; }));
    const d = { p1q4: a.position, p1q5: a.field ? 1 : 0, p1q6: a.field ? 1 : 0, p1q7: [1, 2, 2, 3, 4][a.degree], p1q8: a.years ? 1 : 0, p1q8a: a.years, p1q9: a.courses, p1q10: a.councils, p1q11: a.training, p1q12: a.talks, p1q13: a.elsewhere, p1q14: a.industry, p1q15: a.member, p1q16: a.research, p1q17: a.awards, p1q18: a.motive, p2qAPDP: a.certified };
    for (const [id, qs] of Object.entries(skill)) for (const q of qs) d[`p2q${q}`] = a[id];
    const r = JSON.parse((await box.exports.handler({ body: JSON.stringify(d) })).body);
    assert.equal(r.valid, true); assert.equal(score(a).level, r.registrationLevel, JSON.stringify(a)); seen.add(r.registrationLevel);
  }
  assert.equal(seen.size, 7);
});

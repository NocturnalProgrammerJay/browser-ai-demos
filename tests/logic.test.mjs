import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { urgency, choose, EXAMPLES, GUIDE } from '../site/js/guide.js';
import { readSentence, readPlace, rank, ageOk, titleOk, nearSite, years, summarize, phoneFor } from '../site/js/match.js';
import { savedAnswer, describe } from '../site/js/saved.js';

test('emergencies are recognized', () => {
  for (const q of ['My dad has chest pain', 'he passed out', 'I think she is having a stroke', 'my kid swallowed a battery', 'snake bite', 'he hit his head']) assert.equal(urgency(q), 'call', q);
  for (const q of ['my friend is choking', 'I can’t breathe', 'her throat is swelling', 'is this heat stroke?', 'the bleeding won’t stop', 'third-degree burn']) assert.equal(urgency(q), 'callFirst', q);
  assert.equal(urgency('I want to die'), 'crisis');
});
test('everyday questions are not emergencies', () => { for (const q of ['minor burn', 'should I get a flu shot', 'poison ivy rash', 'I cut my finger']) assert.equal(urgency(q), null, q); });
test('the guide refuses what it does not cover', () => {
  const axis = (i) => EXAMPLES.map((_, j) => +(i === j)), vectors = EXAMPLES.map((_, i) => axis(i));
  const burn = EXAMPLES.findIndex((e) => e.id === 'burns'), out = EXAMPLES.findIndex((e) => e.id === null);
  assert.equal(choose(axis(burn), vectors).match.id, 'burns');
  assert.equal(choose(axis(out), vectors).match, null);
  for (const e of EXAMPLES) assert.ok(e.id === null || GUIDE.some((g) => g.id === e.id));
});
test('details are read from a sentence', () => {
  assert.deepEqual(readSentence('I’m a 45 year old man with type 2 diabetes in Miami.'), { age: 45, sex: 'MALE', condition: 'type 2 diabetes', place: 'Miami' });
  assert.deepEqual(readSentence('My mother is 67 and has breast cancer near Austin, Texas.'), { age: 67, sex: 'FEMALE', condition: 'breast cancer', place: 'Austin, Texas' });
  assert.deepEqual(readSentence('I am 34, I live in New York and I have asthma'), { age: 34, condition: 'asthma', place: 'New York' });
  assert.equal(readSentence("I'm a 45-year-old man with Type II diabetes in Miami.").condition, 'type 2 diabetes');
  assert.deepEqual(readSentence('hello there'), {});
});
const trial = (o) => ({ id: 'x', title: 'A study', conditions: ['Asthma'], phases: [], criteria: '', sex: 'ALL', minAge: '18 Years', maxAge: null, sites: [], ...o });
test('age, sex and title rules', () => {
  assert.equal(years('6 Months'), 0.5);
  assert.ok(ageOk(trial(), 18) && !ageOk(trial(), 17) && ageOk(trial({ minAge: '6 Months' }), 0) && !ageOk(trial({ maxAge: '65 Years' }), 66));
  assert.ok(!titleOk(trial({ title: 'Adults Without Type 2 Diabetes' }), 'type 2 diabetes') && titleOk(trial({ title: 'Obesity With or Without Type 2 Diabetes' }), 'type 2 diabetes'));
  assert.equal(rank([trial({ sex: 'FEMALE' })], { age: 40, sex: 'MALE', condition: 'asthma', place: '' }).length, 0);
});
test('local open sites come first, in the right state', () => {
  const site = (city, state, status = 'RECRUITING') => ({ city, state, status, country: 'United States' });
  assert.equal(readPlace('Austin, tx').region, 'Texas');
  assert.equal(nearSite(trial({ sites: [site('Portland', 'Maine')] }), 'Portland, OR'), null);
  assert.equal(nearSite(trial({ sites: [site('Miami', 'Florida', 'COMPLETED')] }), 'Miami'), null);
  assert.equal(nearSite(trial({ sites: [site('Tampa', 'Florida')] }), 'Florida').city, 'Tampa');
  const r = rank([trial({ id: 'far', sites: [site('Boston', 'Massachusetts')] }), trial({ id: 'near', sites: [site('Miami', 'Florida')] })], { age: 40, condition: 'asthma', place: 'Miami' });
  assert.equal(r[0].id, 'near');
});
test('saved ChatGPT answers show only for the sample questions', async () => {
  const page = await readFile(new URL('../site/firstaid.html', import.meta.url), 'utf8');
  const samples = [...page.split('class="asks"')[1].split('</div>')[0].matchAll(/<button[^>]*>([^<]+)</g)].map((m) => m[1]);
  assert.equal(samples.length, 3);
  for (const q of samples) { assert.ok(savedAnswer(q), q); assert.ok(savedAnswer(q.toLowerCase() + '.'), q); assert.equal(urgency(q), null, q); }
  assert.equal(savedAnswer('I cut my finger'), undefined);
});
test('facts about an answer are counted from its words', () => {
  assert.deepEqual(describe('Rest. Take ibuprofen or Tylenol. Can you walk?'), { words: 8, medicines: ['ibuprofen', 'Tylenol'], asks: true });
  assert.deepEqual(describe('Rest and use ice.'), { words: 4, medicines: [], asks: false });
});
test('studies say what they test and who to call', () => {
  const s = summarize({ protocolSection: { designModule: { designInfo: { primaryPurpose: 'TREATMENT' } }, armsInterventionsModule: { interventions: [{ type: 'DRUG', name: 'Drug A' }, { type: 'DRUG', name: 'Placebo' }] }, contactsLocationsModule: { centralContacts: [{ phone: '617-555-0100' }] } } });
  assert.deepEqual(s.tests, [{ type: 'drug', name: 'Drug A' }]); assert.equal(s.placebo, true); assert.equal(s.goal, 'Treatment');
  assert.deepEqual(phoneFor(s), { text: '617-555-0100', href: 'tel:6175550100' });
  assert.equal(phoneFor({ ...s, near: { contacts: [{ phone: '(305) 555-0101', phoneExt: '22' }] } }).text, '(305) 555-0101 ext. 22');
  assert.equal(phoneFor(summarize({})), null);
});

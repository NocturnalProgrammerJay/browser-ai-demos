import test from 'node:test';
import assert from 'node:assert/strict';
import { hours, miles, readPlaces, readSearch } from '../site/js/places.js';
import { EXAMPLES, NOTES, answer, swallowed } from '../site/js/dog.js';
import { VECTORS } from '../site/js/vectors-dog.js';

test('reads what someone types or says', () => {
  for (const [text, kind, place] of [['Austin', 'all', 'Austin'], ['Boca Raton, FL', 'all', 'Boca Raton, FL'], ['Find a vet near Austin.', 'vet', 'Austin'], ['dog parks in Miami Beach', 'park', 'Miami Beach'], ['777 Glades Rd, Boca Raton', 'all', '777 Glades Rd, Boca Raton'], ['animal hospital close to Fort Worth, Texas', 'vet', 'Fort Worth, Texas'], ['College Park, Maryland', 'all', 'College Park, Maryland'], ['Miami Beach', 'all', 'Miami Beach'], ['33431', 'all', '33431']]) {
    const r = readSearch(text); assert.deepEqual([r.kind, r.place], [kind, place], text);
  }
  assert.equal(readSearch('find a vet near me').here, true);
});
test('distance', () => assert.ok(Math.abs(miles({ lat: 25.7617, lon: -80.1918 }, { lat: 26.3683, lon: -80.1289 }) - 42) < 1));
test('opening hours', () => {
  assert.deepEqual(hours('Mo-Fr 08:00-18:00; Sa 08:00-13:30; Su off'), ['Mon to Fri, 8 AM to 6 PM', 'Sat, 8 AM to 1:30 PM', 'Sun, closed']);
  assert.deepEqual(hours('24/7'), ['Open 24 hours']);
  assert.deepEqual(hours('sunrise-sunset'), []);
});
test('places are nearest first, without private parks, copies or bad links', () => {
  const at = { lat: 26, lon: -80 }, park = (id, lat, tags) => ({ type: 'node', id, lat, lon: -80, tags: { leisure: 'dog_park', ...tags } });
  const list = readPlaces([park(1, 26.1, { name: 'Far' }), park(2, 26.01, { name: 'Near', website: 'javascript:alert(1)' }), park(3, 26.0101, { name: 'Near' }), park(4, 26.02, { name: 'Oaks', access: 'private' }), park(5, 26.02, { name: 'Oaks Resident Dog Park' }), { type: 'way', id: 6, center: { lat: 26.03, lon: -80 }, tags: { amenity: 'veterinary', name: '24 Hour Animal ER', phone: '+1 1; +1 2' } }, { type: 'node', id: 7, lat: 26, lon: -80, tags: { amenity: 'veterinary' } }], at);
  assert.deepEqual(list.map((p) => p.name), ['Near', '24 Hour Animal ER', 'Far']);
  assert.equal(list[0].site, null); assert.equal(list[1].emergency, true); assert.equal(list[1].phone, '+1 1');
});
test("ice on paws is about cold weather", () => { const i = EXAMPLES.findIndex((e) => e.text.startsWith("Is ice bad")); assert.deepEqual(answer(VECTORS[i], VECTORS).map((n) => n.id)[0], "cold"); });
test('every example has a vector, and each question finds its own note', () => {
  assert.equal(VECTORS.length, EXAMPLES.length);
  EXAMPLES.forEach((e, i) => { const found = answer(VECTORS[i], VECTORS); if (e.id) assert.equal(found[0]?.id, e.id, e.text); else assert.equal(found.length, 0, e.text); });
  assert.ok(NOTES.every((n) => /^https:\/\/www\.(aspca|akc)\.org\//.test(n.url)));
  assert.ok(swallowed('my dog ate a sock') && !swallowed('how late can we walk'));
});

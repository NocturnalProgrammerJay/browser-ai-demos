import test from 'node:test';
import assert from 'node:assert/strict';
import { Shelf, tidy, picture, byRating, spokenTitle } from '../site/js/films.js';

test('pictures always come from the movie database, over https', () => {
  assert.equal(picture('http://image.tmdb.org/t/p/original//abC1.jpg', 342), 'https://image.tmdb.org/t/p/w342/abC1.jpg');
  assert.equal(picture('https://via.placeholder.com/220x330.png?text=Hi', 342), null);
  assert.equal(picture(undefined, 342), null);
});
test('both date styles and missing ratings work', () => {
  assert.equal(tidy({ id: 1, release_date: 'December 16, 2026' }).year, '2026');
  assert.equal(tidy({ id: 1, release_date: 'Invalid Date' }).year, '');
  assert.equal(tidy({ id: 1, vote_average: '0.00' }).score, null);
});
test('lists share ratings and drop repeats', () => {
  const s = new Shelf(); s.add([{ id: 5, title: 'A', vote_average: '8.1', backdrop: 'https://image.tmdb.org/x.jpg' }]);
  const [m, ...rest] = s.add([{ id: 5, title: 'A' }, { id: 5, title: 'A' }]);
  assert.equal(m.score, 8.1); assert.ok(m.wide); assert.equal(rest.length, 0);
});
test('unrated movies sort last', () => assert.deepEqual(byRating([{ id: 1, score: null }, { id: 2, score: 5 }, { id: 3, score: 9 }]).map((m) => m.id), [3, 2, 1]));
test('spoken searches lose the extra words', () => { assert.equal(spokenTitle('Search for Home Alone.'), 'Home Alone'); assert.equal(spokenTitle('Find Nemo'), 'Nemo'); assert.equal(spokenTitle('Dune?'), 'Dune'); });

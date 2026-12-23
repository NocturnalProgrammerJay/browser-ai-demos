import test from 'node:test';
import assert from 'node:assert/strict';
import { openWeek, newLead, respond, meaningOf, calendarFile, EXAMPLES } from '../site/js/agent.js';
import { VECTORS } from '../site/js/vectors-leads.js';

const slots = openWeek(new Date(2026, 11, 23, 12)); // a Wednesday, so 1 is Thursday and 5 is Monday
const lead = (more) => ({ ...newLead(['1-10', '2-14']), ...more }), as = (id, score = 0.8) => ({ id, score });
const reply = (text, id, more) => respond(text, as(id), lead(more), slots);

test('the week has weekdays only, at 10, 2 and 4', () => {
  assert.equal(slots.length, 15);
  assert.ok(slots.every((s) => s.day % 6 && [10, 14, 16].includes(s.hour)));
  for (let d = 0; d < 7; d++) assert.equal(openWeek(new Date(2026, 5, 1 + d)).length, 15);
});
test('a clear open time is booked', () => assert.equal(reply('Monday at 2 works', 'meet').lead.booked, '5-14'));
test('a question about a time is checked, not booked', () => { const r = reply('Is Monday at 2 free?', 'meet'); assert.equal(r.lead.booked, null); assert.equal(r.lead.pending, '5-14'); });
test('a busy time is never booked or offered, whatever is said', () => {
  for (const text of ['Thursday at 10 works', 'Friday at 2 please', 'yes', 'any time', 'the first one', 'tomorrow', 'mornings']) for (const id of ['meet', 'any', 'other', 'price', 'thanks', 'no', 'unclear']) {
    const r = reply(text, id, { offered: ['1-10', '2-14'], pending: '1-10' });
    assert.ok(!['1-10', '2-14'].includes(r.lead.booked), `${text} / ${id}`);
    assert.ok(r.times.every((s) => !['1-10', '2-14'].includes(s.id)));
  }
});
test('a day ruled out is not offered', () => assert.ok(reply('Thursday doesn’t work for me', 'other').times.every((s) => s.day !== 4)));
test('the time after "but" wins', () => assert.equal(reply('I have a delivery Thursday, but Monday at 4 is open', 'any').lead.booked, '5-16'));
test('weekends and other hours are explained', () => { assert.match(reply('Saturday at 10?', 'meet').say, /can’t book that day/); assert.match(reply('Monday at 11', 'meet').say, /only book calls at/); });
test('moving and canceling change the one booking', () => {
  assert.equal(reply('Move it to Tuesday at 2', 'meet', { booked: '5-10' }).lead.booked, '6-14');
  assert.equal(reply('I need to cancel', 'cancel', { booked: '5-10' }).lead.booked, null);
});
test('a weak guess never cancels or closes', () => { const r = respond('will someone call me?', as('cancel', 0.5), lead({ booked: '5-10' }), slots); assert.equal(r.lead.booked, '5-10'); });
test('unsubscribe always wins', () => assert.ok(reply('unsubscribe me, not Monday at 2', 'meet').lead.closed));
test('a full week offers nothing', () => { const r = respond('when are you free?', as('meet'), newLead(slots.map((s) => s.id)), slots); assert.equal(r.times.length, 0); assert.match(r.say, /full/); });
test('saved numbers match the sample replies', () => { assert.equal(VECTORS.length, EXAMPLES.length); EXAMPLES.forEach((e, i) => assert.equal(meaningOf(VECTORS[i], VECTORS).id, e.id, e.text)); });
test('the calendar file lasts 30 minutes', () => { const f = calendarFile(slots[0]); const [a, b] = [/DTSTART:(\S+)/, /DTEND:(\S+)/].map((re) => re.exec(f)[1]); assert.match(a, /^\d{8}T\d{6}Z$/); assert.equal((+b.slice(9, 13) - +a.slice(9, 13) + 2400) % 2400, 30); });
test('next week means next week', () => {
  const r = reply('Can’t do mornings. Any afternoon next week?', 'any');
  assert.deepEqual(r.times.map((s) => s.id), ['5-14', '5-16', '6-14', '6-16', '7-14']);
  assert.ok(reply('I’m busy this week', 'other').times.every((s) => s.week === 1));
});

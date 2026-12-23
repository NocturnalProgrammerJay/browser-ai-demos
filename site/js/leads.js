import { $, el, setup, wait, moving } from './page.js';
import { openWeek, newLead, meaningOf, respond, readTimes, calendarFile, clock } from './agent.js';
import { VECTORS } from './vectors-leads.js';
import { microphone, think, onProgress } from './voice.js';

setup([[8, 122, 84], [255, 196, 87], [3, 18, 14]]);

const mails = $('#mails'), box = $('#question'), stages = [...$('#flow').children], slots = openWeek(), file = $('#file');
let lead, turn = 0, busy = false, link;
const say = (text) => { $('#status').textContent = text; };
const time = (ms) => ms < 1000 ? `${Math.max(1, Math.round(ms))} ms` : `${(ms / 1000).toFixed(1)} s`;
const stage = (i, state, text = '') => { stages[i].className = state; stages[i].querySelector('em').textContent = text; };
const slotOf = (id) => slots.find((s) => s.id === id);

function mail(from, text, times = []) {
  mails.querySelectorAll('.times').forEach((n) => n.remove()); // only the newest offer can be tapped
  mails.append(el('li', { class: from }, el('b', {}, from === 'agent' ? 'AI agent' : 'You, as Maya'), el('p', {}, text), times.length > 0 && el('div', { class: 'times' }, times.map((s) => el('button', { type: 'button', onclick: () => send(`${s.label} works for me.`) }, s.label)))));
  mails.scrollTo({ top: mails.scrollHeight, behavior: moving() ? 'smooth' : 'auto' });
}

function drawWeek() {
  const days = Map.groupBy ? [...Map.groupBy(slots, (s) => s.offset).values()] : Object.values(slots.reduce((m, s) => { (m[s.offset] ??= []).push(s); return m; }, {}));
  const focused = document.activeElement?.dataset?.slot;
  $('#week').replaceChildren(...days.map((day) => el('div', {}, el('b', {}, day[0].short), day.map((s) => {
    const mine = s.id === lead.booked, off = lead.busy.includes(s.id), word = mine ? 'Maya' : off ? 'Busy' : 'Free';
    return el('button', { type: 'button', 'data-slot': s.id, class: mine ? 'mine' : lead.offered.includes(s.id) && !off ? 'offered' : '', 'aria-pressed': String(off), 'aria-label': `${s.label}, ${mine ? 'Maya’s call' : word}`, disabled: mine || busy, onclick: () => {
      lead = { ...lead, busy: off ? lead.busy.filter((x) => x !== s.id) : [...lead.busy, s.id] }; drawWeek();
    } }, clock(s.hour), el('small', {}, word));
  }))));
  if (focused) $(`[data-slot="${focused}"]`)?.focus({ preventScroll: true });
  if (link) URL.revokeObjectURL(link);
  link = null; file.hidden = !lead.booked;
  if (lead.booked) file.href = link = URL.createObjectURL(new Blob([calendarFile(slotOf(lead.booked))], { type: 'text/calendar' }));
}

/** What the time reader understood, in a few words */
function timesIn(text) {
  const { want, avoid } = readTimes(text);
  return want && avoid ? 'Yes and no times' : want ? 'Found a time' : avoid ? 'Times to avoid' : 'None';
}

async function send(text, heardMs) {
  text = text.trim();
  if (!text) return box.focus();
  if (busy) return;
  const id = ++turn, mine = () => id === turn;
  busy = true; box.value = '';
  mail('lead', text);
  $('#did').replaceChildren(); drawWeek();
  stages.forEach((_, i) => stage(i, ''));
  stage(0, heardMs == null ? 'skip' : 'done', heardMs == null ? 'You typed' : time(heardMs));
  stage(1, 'now', 'Reading'); say('The agent is reading your reply…');
  const stopWatching = onProgress((p) => mine() && p.progress === 'minilm' && stage(1, 'now', `Loading ${Math.round(p.loaded / p.total * 100)}%`));
  try {
    const { vector } = await think('embed', text);
    if (!mine()) return;
    const answer = respond(text, meaningOf(vector, VECTORS), lead, slots);
    stage(1, 'done', answer.label); await wait(350); if (!mine()) return;
    const found = timesIn(text);
    stage(2, 'done', found === 'None' && answer.lead.booked && answer.lead.booked !== lead.booked ? 'The offered time' : found); stage(3, 'now', 'Deciding'); await wait(350); if (!mine()) return;
    stage(3, 'done', answer.status);
    lead = answer.lead; busy = false;
    $('#did').replaceChildren(...answer.did.map((d) => el('li', {}, d)));
    $('#state').textContent = answer.status;
    mail('agent', answer.say, answer.times);
    drawWeek(); say(lead.booked ? 'You can still change or cancel it' : 'Reply again, in your own words');
  } catch (e) {
    console.error('lead agent:', e.message);
    if (!mine()) return;
    stage(1, 'skip', 'Not working'); say('The language model couldn’t load. Check your connection and send it again.');
    box.value = text;
  } finally { stopWatching(); if (mine()) { busy = false; drawWeek(); } }
}

function reset() {
  turn++; busy = false;
  lead = newLead([slots[0].id, slots[4].id]); // two times start busy, as in the original demo
  mails.replaceChildren(); $('#did').replaceChildren();
  stages.forEach((_, i) => stage(i, ''));
  $('#state').textContent = 'Waiting for a reply'; box.value = '';
  mail('agent', 'Hi Maya, you mentioned that cake orders get lost in your inbox. We can set up a system that collects every order in one place. Would you have time for a quick call this week?');
  drawWeek(); say('Type a reply, or tap the microphone');
}

$('#ask').onsubmit = (e) => { e.preventDefault(); send(box.value); };
$('#reset').onclick = reset;
document.querySelectorAll('.tryouts button').forEach((b) => { b.onclick = () => send(b.textContent); });
microphone({ button: $('#mic'), bars: $('#bars'), say, heard: (text, ms) => send(text, ms) });
const warm = () => think('warm', 'minilm').catch(() => {});
$('.desk').addEventListener('pointerdown', warm, { once: true });
box.addEventListener('focus', warm, { once: true });
reset();

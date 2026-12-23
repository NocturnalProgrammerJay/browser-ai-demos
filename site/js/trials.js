import { $, el, setup, wait, show, moving } from './page.js';
import { search, readSentence, readPlace, plainName, phases, phoneFor, LIMIT } from './match.js';
import { microphone } from './voice.js';
import { hush, listenButton } from './speak.js';
import { TRIAL_LINES } from './lines.js';

setup([[24, 92, 214], [92, 196, 255], [3, 9, 26]]);

const DOTS = 320, PAGE = 6;
const fields = { age: $('#age'), sex: $('#sex'), condition: $('#condition'), place: $('#place') };
const dust = $('#dust'), steps = [...$('#steps').children], found = $('#found'), go = $('#go'), status = $('#status');
const say = (t) => { status.textContent = t; };
dust.append(...Array.from({ length: DOTS }, (_, i) => el('i', { style: `transition-delay:${i * 53 % 600}ms` })));
const order = Array.from({ length: DOTS }, (_, i) => [Math.sin(i * 12.9898 + 7) * 43758.5453 % 1, i]).sort((a, b) => a[0] - b[0]).map(([, i]) => i); // scattered, the same way every time
const plain = (n) => n.toLocaleString('en-US');
let current = null;

function light(n, hit) { order.forEach((spot, i) => { dust.children[spot].className = i >= n ? 'off' : hit ? 'hit' : ''; }); }
// Counts fall from thousands to a handful, so the dots follow how many digits are left
const share = (n, all) => n ? Math.max(3, Math.round(DOTS * (Math.log10(n + 1) / Math.log10(all + 1)) ** 2.2)) : 0;

function countTo(node, to) {
  if (!moving()) { node.textContent = plain(to); return; }
  const start = performance.now();
  const tick = (now) => { const p = Math.min(1, Math.max(0, (now - start) / 600)); node.textContent = plain(Math.round(to * (1 - (1 - p) ** 3))); if (p < 1 && node.isConnected) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}

const ages = (t) => t.minAge && t.maxAge ? `Ages ${t.minAge.replace(/ Years?$/i, '')} to ${t.maxAge.toLowerCase()}` : t.minAge ? `Age ${t.minAge.toLowerCase()} and up` : t.maxAge ? `Up to ${t.maxAge.toLowerCase()}` : 'Any age';
const where = (s) => [s.facility, s.city, s.state].filter(Boolean).join(', ');

/** 'Drug A (drug), Device B (device) and 2 more' */
function testing(t) {
  const some = t.tests.slice(0, 2).map((x) => x.type ? `${x.name} (${x.type})` : x.name), rest = t.tests.length - some.length;
  return rest > 0 ? `${some.join(', ')} and ${rest} more` : some.join(' and ');
}

function card(t, person, i) {
  const phone = phoneFor(t);
  const city = readPlace(person.place).city, phase = phases(t);
  return el('li', { style: `animation-delay:${i % PAGE * 70}ms` },
    el('div', { class: 'tags' }, el('span', { class: 'good' }, 'Recruiting'), el('span', {}, phase.length ? `Phase ${phase.join('/')}` : 'No phase listed'), t.goal && el('span', {}, t.goal)),
    el('h3', {}, t.title),
    t.tests.length > 0 && el('p', { class: 'tests' }, el('b', {}, 'What’s being studied'), testing(t), t.placebo && el('span', {}, 'Some people may get a placebo or sham instead.')),
    el('ul', { class: 'checks' },
      el('li', { class: t.close === 1 ? '' : 'maybe' }, t.close === 1 ? `About ${person.condition}` : `Related: ${t.conditions.slice(0, 3).join(', ') || 'see the study page'}`),
      city && el('li', { class: t.near ? '' : 'maybe' }, t.near ? where(t.near) : `No open site listed in ${city} itself`),
      el('li', {}, ages(t)),
      el('li', {}, t.sex === 'FEMALE' ? 'Women only' : t.sex === 'MALE' ? 'Men only' : 'Open to any sex')),
    t.criteria && el('details', {}, el('summary', {}, 'Read who can join'), el('div', { tabindex: '0' }, t.criteria)),
    el('a', { class: 'pill', href: `https://clinicaltrials.gov/study/${encodeURIComponent(t.id)}`, target: '_blank', rel: 'noopener' }, 'See the official study', el('span', { class: 'sr' }, `: ${t.title} (opens in a new tab)`)),
    phone && el('p', { class: 'call' }, 'Questions? Call the study team: ', el('a', { href: phone.href }, phone.text)));
}

function results(person, { matches, counts, checked }) {
  const kinds = ['All', ...new Set(matches.flatMap(phases).sort())], city = readPlace(person.place).city;
  const list = el('ul', { class: 'list' }), more = el('button', { type: 'button', class: 'pill' }), line = el('p', { role: 'status' });
  let shown = PAGE, kind = 'All';
  const draw = (from = 0) => {
    const some = kind === 'All' ? matches : matches.filter((t) => phases(t).includes(kind));
    if (!from) list.replaceChildren();
    list.append(...some.slice(from, shown).map((t, i) => card(t, person, i)));
    more.hidden = shown >= some.length; more.textContent = `Show ${Math.min(PAGE, some.length - shown)} more`;
    line.textContent = `Showing ${Math.min(shown, some.length)} of ${some.length}. Best matches are first.`;
  };
  more.onclick = () => { const from = shown; shown += PAGE; draw(from); list.children[from]?.querySelector('a')?.focus({ preventScroll: true }); };
  const chips = kinds.map((k) => el('button', { type: 'button', class: 'pill', 'aria-pressed': String(k === 'All'), onclick: () => { kind = k; shown = PAGE; chips.forEach((c, i) => c.setAttribute('aria-pressed', String(kinds[i] === k))); draw(); } }, k === 'All' ? `All (${matches.length})` : `Phase ${k} (${matches.filter((t) => phases(t).includes(k)).length})`));
  draw();
  found.replaceChildren(
    el('h2', {}, `${matches.length} ${matches.length === 1 ? 'study' : 'studies'} to look into${city ? ` near ${city}` : ''}`),
    el('p', {}, 'These pass the basics: condition, city, age and sex. Medical history, test results and medicines are not checked.', counts[2] > checked ? ` There were too many to check them all, so these come from the first ${LIMIT}.` : ''),
    listenButton('trials-found', TRIAL_LINES),
    kinds.length > 2 ? el('div', { class: 'chips', role: 'group', 'aria-label': 'Study phase' }, chips) : '', line, list, more);
}

function nothing(person, counts) {
  const city = readPlace(person.place).city;
  const tip = !counts[1] ? 'Check the spelling, or try a simpler name for the condition.' : !counts[2] ? (/^\d+$/.test(city) ? 'Zip codes rarely work here. Try the city name.' : 'Try a bigger city nearby, or search everywhere.') : 'The studies nearby don’t fit that age or sex.';
  found.replaceChildren(el('h2', {}, 'No matches this time'), el('p', { role: 'status' }, tip), listenButton('trials-none', TRIAL_LINES), city && counts[1] ? el('button', { type: 'button', class: 'pill solid', style: 'justify-self:start', onclick: () => { fields.place.value = ''; run(); } }, 'Search everywhere') : '');
}

async function run() {
  const person = { age: fields.age.value === '' ? null : Number(fields.age.value), sex: fields.sex.value, condition: plainName(fields.condition.value), place: fields.place.value.trim() };
  if (!person.condition) return fields.condition.focus();
  current?.abort(); hush();
  const mine = current = new AbortController();
  found.hidden = true; go.disabled = true; go.textContent = 'Searching…';
  steps.forEach((s) => { s.className = ''; s.firstChild.textContent = '–'; });
  steps[1].lastChild.textContent = `About ${person.condition}`; steps[2].lastChild.textContent = person.place ? `Near ${person.place}` : 'Anywhere';
  light(DOTS); dust.classList.add('busy');
  show($('#sky'));
  try {
    const result = await search(person, mine.signal);
    if (mine !== current) return;
    dust.classList.remove('busy');
    for (let i = 0; i < 4; i++) {
      steps[i].className = i === 3 ? 'done last' : 'done';
      countTo(steps[i].firstChild, result.counts[i]);
      light(share(result.counts[i], result.counts[0]), i === 3);
      await wait(i === 3 ? 600 : 750);
      if (mine !== current) return;
    }
    result.matches.length ? results(person, result) : nothing(person, result.counts);
  } catch (e) {
    if (mine !== current) return;
    console.error('search:', e.name, e.message);
    dust.classList.remove('busy');
    found.replaceChildren(el('h2', {}, 'ClinicalTrials.gov didn’t answer'), el('p', { role: 'alert' }, 'Please try again in a moment.'));
  } finally { if (mine === current) { go.disabled = false; go.textContent = 'Find trials'; } }
  found.hidden = false;
  show(found);
}

function fill(person) {
  for (const [k, field] of Object.entries(fields)) {
    field.value = person[k] ?? '';
    field.classList.remove('filled');
    if (person[k] != null) { void field.offsetWidth; field.classList.add('filled'); }
  }
}
$('#form').onsubmit = (e) => { e.preventDefault(); run(); };
document.querySelectorAll('[data-p]').forEach((b) => { b.onclick = () => { fill(JSON.parse(b.dataset.p)); run(); }; });
microphone({ button: $('#mic'), bars: $('#bars'), say, before: hush, heard: (text) => {
  const person = readSentence(text);
  if (!person.condition) return say(`I heard “${text}” but not a condition. Try again, or type it below.`);
  fill(person);
  // Speech can be misheard, so the person checks the details before searching
  say(`I heard “${text}” Check the details, then tap Find trials.`);
  go.focus({ preventScroll: true });
} });

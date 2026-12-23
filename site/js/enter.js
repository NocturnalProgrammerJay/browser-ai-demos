import { $, el, moving, setup, show } from './page.js';
import { ASKS, PEOPLE, SECTIONS, missing, nextStep, score } from './review.js';

setup([[118, 74, 226], [214, 120, 214], [12, 6, 32]]);

const BLANK = { name: 'Someone new', about: 'Start empty', answers: {} };
const everyone = [...PEOPLE, BLANK];
let who = 1, tab = 0, answers = { ...PEOPLE[1].answers }, before = null;

const NAMES = {
  degree: ['', 'Bachelor’s, or a field that doesn’t fit', 'Specialist or master’s', 'PhD', 'Higher doctorate'],
  position: ['None', 'Assistant professor', 'Associate or full professor'],
  portfolio: ['Not relevant', 'Relevant', 'Highly relevant'],
  certified: ['Fewer than 3', '3 or more', '8 or more', 'All 14'],
};

// The left side never gets rebuilt, only updated, so the bars can move
const view = (() => {
  const number = el('strong', {}), said = el('p', { class: 'said', role: 'status' }), up = el('p', { class: 'up' });
  const steps = [1, 2, 3, 4, 5, 6].map(() => el('i'));
  const factor = (label, max) => { const value = el('b'), dots = Array.from({ length: max }, () => el('i')); return { value, dots, node: el('li', {}, el('span', {}, label), value, el('div', { 'aria-hidden': 'true' }, dots)) }; };
  const factors = { degree: factor('Degree', 4), position: factor('Position', 2), portfolio: factor('Portfolio', 2), certified: factor('Certified skills', 3) };
  const title = el('h2', {});
  $('#verdict').append(title, el('div', { class: 'level' }, el('span', {}, 'Level'), number), el('div', { class: 'ladder', 'aria-hidden': 'true' }, steps), said, el('ul', { class: 'factors' }, Object.values(factors).map((f) => f.node)), up);
  return { number, said, up, steps, factors, title };
})();

function drawScore() {
  const left = missing(answers).length;
  view.title.textContent = everyone[who] === BLANK ? 'Your review' : `${everyone[who].name}’s review`;
  if (left) {
    view.number.textContent = '–';
    view.said.textContent = left === ASKS.length ? 'Answer the questions to see a level.' : `${left} question${left === 1 ? '' : 's'} left.`;
    view.steps.forEach((s) => s.classList.remove('on'));
    for (const f of Object.values(view.factors)) { f.value.textContent = 'Not scored yet'; f.dots.forEach((d) => d.classList.remove('on')); }
    view.up.textContent = ''; before = null; return;
  }
  const r = score(answers), next = nextStep(r);
  view.number.textContent = r.level;
  view.steps.forEach((s, i) => s.classList.toggle('on', i < r.level));
  const verdict = r.level ? `Can register at level ${r.level}.` : 'Can’t register yet.';
  view.said.textContent = before != null && before !== r.level ? `${before < r.level ? 'Up' : 'Down'} from ${before}. ${verdict}` : verdict;
  if (before != null && before !== r.level && moving()) view.number.animate([{ transform: `translateY(${before < r.level ? 34 : -34}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
  for (const [key, f] of Object.entries(view.factors)) { f.value.textContent = NAMES[key][r.factors[key]]; f.dots.forEach((d, i) => d.classList.toggle('on', i < r.factors[key])); }
  view.up.textContent = next ? `Shortest way up: ${next.text[0].toLowerCase() === 'a' && next.text[1] !== 'l' ? next.text[0].toLowerCase() + next.text.slice(1) : next.text.replace(/^All/, 'all')} would reach level ${next.to}.` : 'This is the highest level.';
  before = r.level;
}

function drawPeople() {
  $('#people').replaceChildren(...everyone.map((p, i) => el('button', { type: 'button', 'aria-pressed': String(i === who), onclick: () => { who = i; answers = { ...p.answers }; before = null; tab = 0; drawAll(); $('#people').children[i].focus({ preventScroll: true }); } },
    el('span', { class: 'face', 'aria-hidden': 'true' }, p === BLANK ? '+' : p.name[0]), el('b', {}, p.name), el('small', {}, p.about))));
}

function drawTabs() {
  $('#tabs').replaceChildren(...SECTIONS.map((s, i) => {
    const done = s.asks.filter((q) => answers[q.id] != null).length;
    return el('button', { type: 'button', 'aria-pressed': String(i === tab), onclick: () => go(i, false) }, s.name, el('small', {}, done === s.asks.length ? 'Done' : `${done} of ${s.asks.length}`));
  }));
  $('#back').hidden = tab === 0;
  $('#next').hidden = tab === SECTIONS.length - 1;
  if (tab < SECTIONS.length - 1) $('#next').textContent = `Next: ${SECTIONS[tab + 1].name}`;
}

function drawForm() {
  $('#form').replaceChildren(el('h3', { tabindex: '-1' }, SECTIONS[tab].name), ...SECTIONS[tab].asks.map((q) => el('fieldset', {},
    el('legend', {}, q.ask, q.hint && el('small', {}, q.hint)),
    el('div', { class: `picks-${q.options.length}` }, q.options.map((text, v) => el('label', {},
      el('input', { type: 'radio', name: q.id, value: v, checked: answers[q.id] === v, onchange: () => { answers[q.id] = v; drawScore(); drawTabs(); } }), el('span', {}, text)))))));
}
function go(to, move = true) {
  tab = to; drawTabs(); drawForm();
  if (move) { $('#form h3').focus({ preventScroll: true }); show($('#tabs')); } else $('#tabs').children[to].focus({ preventScroll: true });
}
function drawAll() { drawPeople(); drawTabs(); drawForm(); drawScore(); }

$('#form').onsubmit = (e) => e.preventDefault();
$('#back').onclick = () => go(tab - 1);
$('#next').onclick = () => go(tab + 1);
drawAll();

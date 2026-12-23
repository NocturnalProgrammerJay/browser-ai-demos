import { $, el, icon, setup, wait, show } from './page.js';
import { urgency, choose, LINES } from './guide.js';
import { RECORDED } from './recorded.js';
import { SAVED_ON, savedAnswer, describe } from './saved.js';
import { VECTORS } from './vectors.js';
import { microphone, think, onProgress } from './voice.js';

setup([[211, 18, 46], [255, 138, 84], [14, 3, 8]]);

const out = $('#out'), status = $('#status'), box = $('#question'), stages = [...$('#flow').children];
let turn = 0, aloud = true;
const say = (text) => { status.textContent = text; };
const time = (ms) => ms < 1000 ? `${Math.max(1, Math.round(ms))} ms` : `${(ms / 1000).toFixed(1)} s`;
const stage = (i, state, text = '') => { stages[i].className = state; stages[i].querySelector('em').textContent = text; };

let player = null;
function hush() { player?.pause(); player = null; if ('speechSynthesis' in window) speechSynthesis.cancel(); }

/** Says the named lines: the recorded voice when there is one, otherwise the device's own voice */
async function speak(names, mine) {
  hush();
  if (!aloud) return stage(4, 'skip', 'Off');
  if (names.every((n) => RECORDED.includes(n))) {
    try {
      for (const name of names) {
        const sound = player = new Audio(`voice/${name}.mp3`);
        const ended = new Promise((done, fail) => { sound.onended = () => done(true); sound.onpause = () => sound.ended || done(false); sound.onerror = fail; });
        await sound.play();
        if (!mine() || player !== sound) return sound.pause();
        stage(4, 'now', 'Talking');
        if (!await ended) return;
      }
      return mine() && stage(4, 'done', 'Done');
    } catch { if (!mine() || !aloud) return; } // fall through to the device's voice
  }
  if (!('speechSynthesis' in window)) return stage(4, 'skip', 'Not available');
  const words = new SpeechSynthesisUtterance(names.map((n) => LINES[n]).join(' ')), voices = speechSynthesis.getVoices();
  words.lang = 'en-US';
  words.voice = voices.find((v) => v.localService && v.lang === 'en-US') ?? null; // on-device voices only, when there is one
  words.onstart = () => mine() && stage(4, 'now', 'Talking');
  words.onend = () => mine() && stage(4, 'done', 'Done');
  words.onerror = () => mine() && stage(4, 'skip', 'Stopped');
  speechSynthesis.speak(words);
}

/** The same four facts for each answer, so they can be read side by side */
function facts(text, source) {
  const d = describe(text);
  return el('dl', {}, [['Comes from', source], ['Length', `${d.words} words`], ['Names a medicine', d.medicines.join(', ') || 'No'], ['Asks you a question back', d.asks ? 'Yes' : 'No']].map(([k, v]) => el('div', {}, el('dt', {}, k), el('dd', {}, v))));
}

function likes(duel) {
  const line = el('p', { role: 'status' }, 'Like one. That’s how our 2023 project compared them.');
  const buttons = [...duel.querySelectorAll('article')].map((card) => {
    const button = el('button', { type: 'button', class: 'pill', 'aria-pressed': 'false', onclick: () => {
      const on = button.getAttribute('aria-pressed') !== 'true';
      buttons.forEach((b) => { b.setAttribute('aria-pressed', 'false'); b.lastChild.data = 'Like'; b.closest('article').classList.remove('won'); });
      if (on) { button.setAttribute('aria-pressed', 'true'); button.lastChild.data = 'Liked'; card.classList.add('won'); }
      line.textContent = on ? 'Thanks. Your pick stays on this page and isn’t saved.' : 'Like one. That’s how our 2023 project compared them.';
    } }, icon('M7 10.5 11 3a2.600 2.600 0 0 1 2.600 3l-.6 3.500h5.300a2 2 0 0 1 2 2.400l-1.300 6.500a2 2 0 0 1-2 1.600H7zM3.500 10.500H7V20H3.500z'), 'Like');
    card.append(button);
    return button;
  });
  return line;
}

function answerCard(match) {
  const card = el('article', {}, el('h4', {}, 'Our chatbot', el('small', {}, match ? `From our guide: ${match.title}` : 'Checked our guide')));
  if (!match) { card.append(el('p', { class: 'text' }, 'Our guide doesn’t cover that, so I won’t guess. Please ask a doctor or pharmacist. If it’s urgent, call emergency services.')); return card; }
  card.append(el('ol', {}, match.steps.map((s) => el('li', {}, s))), match.more ? el('p', { class: 'more' }, match.more) : '', facts([...match.steps, match.more ?? ''].join(' '), 'Our first-aid guide'));
  return card;
}

function compareWith(text, duel) {
  const bar = el('div', { class: 'versus' });
  bar.append(el('button', { type: 'button', class: 'pill solid', onclick: () => {
    duel.lastChild.append(el('article', {}, el('h4', {}, 'ChatGPT', el('small', {}, `Real answer, saved ${SAVED_ON}`)), el('div', { class: 'lines' }, text.split('\n').map((line) => el('p', {}, line))), facts(text, 'General knowledge')));
    duel.classList.remove('one');
    duel.querySelector('h3').textContent = 'Which would you trust more?';
    bar.replaceChildren(likes(duel));
    show(duel);
  } }, 'Compare with ChatGPT'), el('p', {}, `We asked ChatGPT this same question on ${SAVED_ON}.`));
  return bar;
}

async function answer(question, heardMs) {
  question = question.trim();
  if (!question) return box.focus();
  const id = ++turn, mine = () => id === turn;
  hush();
  $('#empty').hidden = true;
  stages.forEach((_, i) => stage(i, ''));
  stage(0, heardMs == null ? 'skip' : 'done', heardMs == null ? 'You typed' : time(heardMs));
  out.replaceChildren(el('div', { class: 'heard' }, el('small', {}, heardMs == null ? 'You asked' : 'Whisper heard'), el('p', {}, question)));
  show($('#flow'));

  const began = performance.now(), danger = urgency(question);
  stage(1, danger ? 'stop' : 'done', danger ? 'Emergency' : 'Looks OK');
  if (danger === 'crisis') {
    out.append(el('div', { class: 'alarm', role: 'alert' }, el('h3', {}, 'You don’t have to go through this alone'), el('p', {}, 'In the US, call or text 988 any time to talk with someone. If you’re in immediate danger, call 911.'), el('a', { href: 'tel:988' }, 'Call 988')));
  } else if (danger) {
    out.append(el('div', { class: 'alarm', role: 'alert' }, el('h3', {}, 'This could be an emergency'), el('p', {}, 'Call 911 or your local emergency number now, and follow the instructions they give you.'), el('a', { href: 'tel:911' }, 'Call 911')));
  }
  if (danger === 'crisis' || danger === 'call') {
    [2, 3].forEach((i) => stage(i, 'skip', 'Skipped'));
    say('Please get help now');
    return speak([danger], mine);
  }

  stage(2, 'now', 'Working');
  say('Looking through the guide…');
  const stopWatching = onProgress((p) => mine() && p.progress === 'minilm' && stage(2, 'now', `Loading ${Math.round(p.loaded / p.total * 100)}%`));
  let thought;
  try { thought = await think('embed', question); } catch (e) {
    console.error('embed:', e.message);
    if (!mine()) return;
    stage(2, 'skip', 'Not working'); say('Something went wrong. Please try again.');
    return out.append(el('p', { class: 'note', role: 'alert' }, 'The search model couldn’t load. Check your connection and try again. In an emergency, call 911.'));
  } finally { stopWatching(); }
  if (!mine()) return;
  stage(2, 'done', time(thought.ms)); stage(3, 'now', 'Searching');
  const start = performance.now(), { match, ranked } = choose(thought.vector, VECTORS), took = performance.now() - start;
  await wait(350);
  if (!mine()) return;
  stage(3, 'done', match ? time(took) : 'No match');

  if (match) out.append(el('div', { class: 'near' }, el('h3', {}, 'Closest parts of the guide'), el('ul', {}, ranked.map((r, i) => el('li', { class: i ? '' : 'best', style: `animation-delay:${i * 120}ms` }, el('b', {}, r.title), el('span', {}, el('i', { style: `width:${Math.max(4, Math.round(r.score * 100))}%` })), el('em', {}, i ? `${Math.round(r.score * 100)}% close` : 'Best match'))))));
  const duel = el('section', { class: 'duel one' }, el('h3', {}, match ? 'Here’s what to do' : 'That’s outside our guide'), el('div', {}, answerCard(match)));
  out.append(duel);
  const saved = !danger && match && savedAnswer(question);
  if (saved) out.append(compareWith(saved, duel));
  say(danger ? 'Please get help first' : 'Ask another question any time');
  speak([danger && 'call', match ? match.id : 'none'].filter(Boolean), mine);
}

$('#ask').onsubmit = (e) => { e.preventDefault(); answer(box.value); };
document.querySelectorAll('.asks button').forEach((b) => { b.onclick = () => { box.value = b.textContent; answer(b.textContent); }; });
$('#sound').onclick = (e) => {
  aloud = !aloud;
  e.currentTarget.setAttribute('aria-pressed', aloud); e.currentTarget.textContent = `Read answers aloud: ${aloud ? 'on' : 'off'}`;
  if (!aloud) hush();
};
microphone({ button: $('#mic'), bars: $('#bars'), say, heard: (text, ms) => { box.value = text; answer(text, ms); }, before: () => { turn++; hush(); } });
// Start the small search model once someone shows interest, so just visiting costs no data
document.querySelector('.aid').addEventListener('pointerdown', () => think('warm', 'minilm').catch(() => {}), { once: true });
box.addEventListener('focus', () => think('warm', 'minilm').catch(() => {}), { once: true });
addEventListener('pagehide', hush);
if (RECORDED.length) $('#credit').hidden = false;

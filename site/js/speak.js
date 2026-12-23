// Reads fixed lines aloud: the recorded ElevenLabs voice when there is one, otherwise the device's own voice.
import { RECORDED } from './recorded.js';
import { el } from './page.js';

let turn = 0, player = null;
export function hush() { turn++; player?.pause(); player = null; if ('speechSynthesis' in window) speechSynthesis.cancel(); }

/** Says the named lines in order. Resolves to 'done', 'stopped' or 'unavailable'. */
export async function speak(names, lines, onStart = () => {}) {
  hush();
  const id = turn, mine = () => id === turn;
  if (names.every((n) => RECORDED.includes(n))) {
    try {
      for (const name of names) {
        const sound = player = new Audio(`voice/${name}.mp3`);
        const ended = new Promise((done, fail) => { sound.onended = () => done(true); sound.onpause = () => sound.ended || done(false); sound.onerror = () => fail(new Error('sound')); });
        ended.catch(() => {}); // play() reports the same failure
        await sound.play();
        if (!mine()) { sound.pause(); return 'stopped'; }
        onStart();
        if (!await ended) return 'stopped';
      }
      return 'done';
    } catch { if (!mine()) return 'stopped'; } // fall through to the device's voice
  }
  if (!('speechSynthesis' in window)) return 'unavailable';
  const words = new SpeechSynthesisUtterance(names.map((n) => lines[n]).join(' ')), voices = speechSynthesis.getVoices();
  words.lang = 'en-US';
  words.voice = voices.find((v) => v.localService && v.lang === 'en-US') ?? null; // on-device voices only, when there is one
  return new Promise((done) => {
    words.onstart = () => mine() && onStart();
    words.onend = () => done(mine() ? 'done' : 'stopped');
    words.onerror = () => done('stopped');
    speechSynthesis.speak(words);
  });
}
/** A button that reads one line aloud, and stops when pressed again. `what` tells screen readers which text it reads. */
export function listenButton(name, lines, what = 'the results') {
  const label = (text) => { button.firstChild.data = text; };
  const button = el('button', { type: 'button', class: 'pill listen', onclick: async () => {
    if (button.firstChild.data === 'Stop') return hush();
    const started = speak([name], lines);
    label('Stop');
    const end = await started;
    label(end === 'unavailable' ? 'No voice on this device' : 'Listen');
    button.disabled = end === 'unavailable';
  } }, 'Listen', el('span', { class: 'sr' }, ` to ${what}`));
  return button;
}
addEventListener('pagehide', hush);
if (RECORDED.length) document.querySelector('#credit')?.removeAttribute('hidden');

// Records every spoken line once with ElevenLabs: node make-voice.mjs
// Needs ELEVENLABS_API_KEY in .env. The website only gets the finished sound files, never the key.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { LINES as GUIDE_LINES } from './site/js/guide.js';
import { TRIAL_LINES } from './site/js/lines.js';
import { SAVED_LINES } from './site/js/saved.js';

const LINES = { ...GUIDE_LINES, ...TRIAL_LINES, ...SAVED_LINES };
// Standard voices, which the free plan allows. ChatGPT's answers get their own voice, so listeners can tell them apart.
const SARAH = 'EXAVITQu4vr4xnSDxMaL', GEORGE = 'JBFqnCBsd6RMkjVDRZzb';
/** Same words, written so numbers and initials are read the way people say them */
const spoken = (text) => text.replace(/\b911\b/g, 'nine one one').replace(/\b988\b/g, 'nine eight eight').replace(/(\d)–(\d)/g, '$1 to $2').replace(/\bER\b/g, 'E.R.').replace(/\n/g, '\n\n');

const at = (p) => new URL(p, import.meta.url);
const key = /^ELEVENLABS_API_KEY=["']?([^"'\s]+)/m.exec(readFileSync(at('.env'), 'utf8'))?.[1];
const todo = Object.entries(LINES).map(([name, text]) => [name, spoken(text)]), total = todo.reduce((n, [, t]) => n + t.length, 0);
if (!key) { console.log(`Add ELEVENLABS_API_KEY to .env first. This will use about ${total} characters.`); process.exit(1); }
console.log(`${todo.length} lines, ${total} characters`);

const made = {};
async function worker() {
  for (let next; (next = todo.shift());) {
    const [name, text] = next;
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${name.startsWith('chatgpt-') ? GEORGE : SARAH}?output_format=mp3_44100_64`, {
      method: 'POST', headers: { 'xi-api-key': key, 'content-type': 'application/json' }, signal: AbortSignal.timeout(60000),
      body: JSON.stringify({ text, model_id: 'eleven_v4', voice_settings: { stability: 0.7, similarity_boost: 0.75 } }),
    });
    if (!r.ok) throw new Error(`${name}: ElevenLabs answered ${r.status}: ${(await r.text()).slice(0, 300)}`);
    made[name] = Buffer.from(await r.arrayBuffer());
    console.log('recorded', name, made[name].length);
  }
}
await Promise.all([worker(), worker()]); // two at a time, the free plan's limit
// Only replace the old recordings once every line worked
mkdirSync(at('site/voice/'), { recursive: true });
for (const [name, sound] of Object.entries(made)) writeFileSync(at(`site/voice/${name}.mp3`), sound);
writeFileSync(at('site/js/recorded.js'), `// Names of the lines recorded in voice/. Made by make-voice.mjs.\nexport const RECORDED = ${JSON.stringify(Object.keys(LINES))};\n`);

// Records every spoken line once with ElevenLabs: node make-voice.mjs [voice name]
// Needs ELEVENLABS_API_KEY in .env. The website only gets the finished sound files, never the key.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { LINES as GUIDE_LINES } from './site/js/guide.js';
import { TRIAL_LINES } from './site/js/lines.js';
import { SAVED_LINES } from './site/js/saved.js';
const LINES = { ...GUIDE_LINES, ...TRIAL_LINES, ...SAVED_LINES };
const at = (p) => new URL(p, import.meta.url), api = 'https://api.elevenlabs.io';
const key = /^ELEVENLABS_API_KEY=(.+)$/m.exec(readFileSync(at('.env'), 'utf8'))?.[1].trim();
const total = Object.values(LINES).join('').length;
if (!key) { console.log(`Add ELEVENLABS_API_KEY to .env first. This will use about ${total} characters.`); process.exit(1); }
const get = async (path, init = {}) => {
  const r = await fetch(api + path, { ...init, headers: { 'xi-api-key': key, 'content-type': 'application/json' }, signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error(`ElevenLabs answered ${r.status}: ${(await r.text()).slice(0, 300)}`);
  return r;
};
let voice = { name: 'Sarah', voice_id: 'EXAVITQu4vr4xnSDxMaL' }; // a standard voice, used when the key can't list voices
try {
  const voices = (await (await get('/v1/voices')).json()).voices.filter((v) => v.category === 'premade');
  voice = voices.find((v) => v.name.toLowerCase().startsWith((process.argv[2] ?? 'sarah').toLowerCase())) ?? voices[0] ?? voice;
} catch (e) { console.log('Using the standard voice:', e.message.slice(0, 120)); }
console.log(`Voice: ${voice.name}. ${total} characters.`);
mkdirSync(at('site/voice/'), { recursive: true });
const made = [];
for (const [name, text] of Object.entries(LINES)) { // one at a time, to stay inside the free plan's limits
  const r = await get(`/v1/text-to-speech/${voice.voice_id}?output_format=mp3_44100_64`, { method: 'POST', body: JSON.stringify({ text, model_id: 'eleven_multilingual_v2' }) });
  writeFileSync(at(`site/voice/${name}.mp3`), Buffer.from(await r.arrayBuffer())); made.push(name); console.log('Recorded', name);
}
writeFileSync(at('site/js/recorded.js'), `// Names of the lines recorded in voice/. Made by make-voice.mjs.\nexport const RECORDED = ${JSON.stringify(made)};\n`);

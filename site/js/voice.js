// Microphone recording, live sound bars, and the link to brain.js
let worker, next = 0;
const waiting = new Map(), watchers = new Set();

export const onProgress = (fn) => { watchers.add(fn); return () => watchers.delete(fn); };
export function think(job, input) {
  if (!worker) {
    worker = new Worker(new URL('./brain.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      if (data.progress) return watchers.forEach((fn) => fn(data));
      const w = waiting.get(data.id); waiting.delete(data.id);
      if (w) data.error ? w.reject(new Error(data.error)) : w.resolve(data.result);
    };
    worker.onerror = (e) => { e.preventDefault(); waiting.forEach((w) => w.reject(new Error('The model couldn’t start'))); waiting.clear(); worker.terminate(); worker = null; };
  }
  return new Promise((resolve, reject) => { waiting.set(++next, { resolve, reject }); worker.postMessage({ id: next, job, input }); });
}

const RATE = 16000, QUIET = 0.012;
const level = (samples) => Math.sqrt(samples.reduce((s, v) => s + v * v, 0) / samples.length);

/** Records until the person stops talking, taps again, or 15 seconds pass. Returns 16 kHz sound, or null if it was silent. */
export async function record(bars, signal) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
  const ctx = new AudioContext(), tap = ctx.createAnalyser(), recorder = new MediaRecorder(stream), chunks = [];
  tap.fftSize = 1024; tap.smoothingTimeConstant = .6;
  ctx.createMediaStreamSource(stream).connect(tap);
  await ctx.resume();
  const wave = new Float32Array(tap.fftSize), tones = new Uint8Array(tap.frequencyBinCount), items = [...bars.children];
  const done = new Promise((r) => { recorder.onstop = r; });
  recorder.ondataavailable = (e) => chunks.push(e.data);
  recorder.start();
  const start = performance.now();
  let spoke = false, lastSound = start, frame = 0;
  const stop = () => { if (recorder.state !== 'inactive') recorder.stop(); };
  signal.addEventListener('abort', stop, { once: true });
  if (signal.aborted) stop();
  const clock = setInterval(() => {
    tap.getFloatTimeDomainData(wave);
    const now = performance.now();
    if (level(wave) > QUIET) { spoke = true; lastSound = now; }
    if (now - start > 15000 || (spoke && now - lastSound > 1600) || (!spoke && now - start > 8000)) stop();
  }, 60);
  const draw = () => { tap.getByteFrequencyData(tones); items.forEach((b, i) => { b.style.transform = `scaleY(${Math.max(.07, Math.min(1, tones[2 + Math.floor(Math.abs(i - items.length / 2 + .5) * 3)] / 190))})`; }); frame = requestAnimationFrame(draw); };
  draw();
  await done;
  clearInterval(clock); cancelAnimationFrame(frame);
  items.forEach((b) => { b.style.transform = ''; });
  stream.getTracks().forEach((t) => t.stop());
  try { return spoke ? await toSamples(await new Blob(chunks, { type: recorder.mimeType }).arrayBuffer()) : null; } finally { ctx.close(); }
}

export async function toSamples(buffer) {
  const ctx = new OfflineAudioContext(1, 1, RATE); // decoding here also converts to 16 kHz
  return (await ctx.decodeAudioData(buffer)).getChannelData(0);
}

/** Wires up a microphone button. `say(status)` shows progress; `heard(text, ms)` gets the words. */
export function microphone({ button, bars, say, heard, before }) {
  let stopper = null, busy = false;
  bars.replaceChildren(...Array.from({ length: 28 }, () => document.createElement('i')));
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { button.disabled = true; say('This browser can’t use the microphone. You can type instead.'); return; }
  button.onclick = async () => {
    if (stopper) return stopper.abort();
    if (busy) return;
    busy = true; before?.();
    const stopWatching = onProgress((p) => { if (p.progress === 'whisper' && !stopper) say(`Getting Whisper ready, ${Math.round(p.loaded / p.total * 100)}%. Only needed once.`); });
    try {
      stopper = new AbortController();
      const ready = think('warm', 'whisper'); // loads while the person is talking
      ready.catch(() => {});
      button.classList.add('on'); button.setAttribute('aria-label', 'Stop recording'); say('Listening. Tap again when you’re done.');
      const sound = await record(bars, stopper.signal);
      stopper = null; button.classList.remove('on'); button.setAttribute('aria-label', 'Speak');
      if (!sound) return say('I didn’t hear anything. Tap to try again, or type instead.');
      say('Writing down what you said…');
      await ready;
      const { text, ms } = await think('hear', sound);
      const words = text.replace(/\[[^\]]*\]|\([^)]*\)/g, '').trim(); // drops notes like [BLANK_AUDIO]
      if (!/[a-z]/i.test(words)) return say('I couldn’t make that out. Tap to try again, or type instead.');
      heard(words, ms);
    } catch (e) {
      say(['NotAllowedError', 'NotFoundError', 'SecurityError'].includes(e.name) ? 'The microphone is blocked or missing. You can type instead.' : 'Voice isn’t working right now. You can type instead.');
      console.error('voice:', e.name, e.message);
    } finally { stopWatching(); stopper = null; busy = false; button.classList.remove('on'); button.setAttribute('aria-label', 'Speak'); }
  };
}

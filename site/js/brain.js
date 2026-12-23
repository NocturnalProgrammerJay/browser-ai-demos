// Runs the two small models away from the page, so nothing freezes. Everything stays on this device.
import { pipeline, env } from '../vendor/transformers.min.js'; // version 4.3.2
env.allowRemoteModels = false;
env.allowLocalModels = true;
env.localModelPath = new URL('../models/', import.meta.url).pathname;
const vendor = new URL('../vendor/', import.meta.url).href;
env.backends.onnx.wasm.wasmPaths = { mjs: `${vendor}ort-wasm-simd-threaded.mjs`, wasm: `${vendor}ort-wasm-simd-threaded.wasm` };

const loads = {};
const load = (what) => loads[what] ??= (async () => {
  const seen = {};
  const progress_callback = (p) => {
    if (p.status !== 'progress' || !p.total) return;
    seen[p.file] = [p.loaded, p.total];
    const sum = Object.values(seen).reduce((a, [l, t]) => [a[0] + l, a[1] + t], [0, 0]);
    postMessage({ progress: what, loaded: sum[0], total: sum[1] });
  };
  return what === 'whisper'
    ? pipeline('automatic-speech-recognition', 'onnx-community/whisper-tiny.en', { dtype: 'q8', device: 'wasm', progress_callback })
    : pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2', { dtype: 'q8', device: 'wasm', progress_callback });
})().catch((e) => { delete loads[what]; throw e; });

onmessage = async ({ data: { id, job, input } }) => {
  try {
    let result = null;
    if (job === 'warm') await load(input);
    if (job === 'hear') { const model = await load('whisper'); const start = performance.now(); result = { text: (await model(input)).text.trim(), ms: performance.now() - start }; }
    if (job === 'embed') { const model = await load('minilm'); const start = performance.now(); result = { vector: (await model([input], { pooling: 'mean', normalize: true })).tolist()[0], ms: performance.now() - start }; }
    postMessage({ id, result });
  } catch (e) { postMessage({ id, error: String(e?.message ?? e) }); }
};

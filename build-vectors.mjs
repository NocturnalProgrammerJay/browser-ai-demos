// Turns the first-aid questions and lead replies into numbers ahead of time, so visitors don't wait for it.
// Run after changing GUIDE, OUTSIDE or MEANINGS: node build-vectors.mjs <folder with node_modules>
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { EXAMPLES as QUESTIONS } from './site/js/guide.js';
import { EXAMPLES as REPLIES } from './site/js/agent.js';
import { EXAMPLES as DOGS } from './site/js/dog.js';
const { pipeline, env } = await import(pathToFileURL(createRequire(resolve(process.argv[2] ?? '.') + '/').resolve('@huggingface/transformers').replace(/\.cjs$/, '.mjs')));
env.allowRemoteModels = false; env.localModelPath = fileURLToPath(new URL('./site/models/', import.meta.url));
const embed = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2', { dtype: 'q8' });
for (const [file, EXAMPLES] of [['vectors.js', QUESTIONS], ['vectors-leads.js', REPLIES], ['vectors-dog.js', DOGS]]) {
  const rows = [];
  for (const { text } of EXAMPLES) rows.push((await embed([text], { pooling: 'mean', normalize: true })).tolist()[0]);
  const small = Int8Array.from(rows.flat(), (v) => Math.round(v * 127 * 3)); // values stay under 1/3
  if (rows.flat().some((v) => Math.abs(v) > 1 / 3)) throw new Error('A value is too big to store');
  writeFileSync(new URL(`./site/js/${file}`, import.meta.url), `// Made by build-vectors.mjs. Don't edit.\nconst size = ${rows[0].length}, raw = Uint8Array.from(atob('${Buffer.from(small.buffer).toString('base64')}'), (c) => c.charCodeAt(0));\nconst all = Float32Array.from(new Int8Array(raw.buffer), (v) => v / 381);\nexport const VECTORS = Array.from({ length: all.length / size }, (_, i) => all.subarray(i * size, (i + 1) * size));\n`);
  console.log(file, rows.length, 'examples');
}

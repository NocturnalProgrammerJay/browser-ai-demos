// Makes the Canine page's own list of U.S. dog parks, vets, cities and ZIP codes, so it needs no outside search service.
// Needs a folder with parks.json and vets.json (OpenStreetMap, from Overpass) and the Census place and ZIP code files.
// Run: node build-places.mjs <folder>
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { clean, readPlaces, tile } from './site/js/places.js';
const from = process.argv[2], out = fileURLToPath(new URL('./site/data/', import.meta.url));
rmSync(out, { recursive: true, force: true }); for (const d of ['places', 'cities', 'zips']) mkdirSync(join(out, d), { recursive: true });
const group = (list, key) => { const m = new Map(); for (const x of list) { const k = key(x); m.has(k) ? m.get(k).push(x) : m.set(k, [x]); } return m; };
const save = (dir, groups) => { for (const [k, v] of groups) writeFileSync(join(out, dir, `${k}.json`), JSON.stringify(v)); };
const round = (n) => Math.round(n * 1e4) / 1e4;

const raw = ['parks', 'vets'].flatMap((f) => { const d = JSON.parse(readFileSync(join(from, `${f}.json`))); if (d.remark) throw new Error(`${f}: ${d.remark}`); return d.elements; });
const tiles = new Map([...group(raw.filter((e) => e.lat ?? e.center), (e) => tile(e.lat ?? e.center.lat, e.lon ?? e.center.lon))].map(([k, v]) => [k, readPlaces(v).map((p) => Object.fromEntries(Object.entries({ ...p, lat: +p.lat.toFixed(5), lon: +p.lon.toFixed(5) }).filter(([, x]) => x && x.length !== 0)))]).filter(([, v]) => v.length));
save('places', tiles);
const all = [...tiles.values()].flat();

const rows = (dir) => { const f = readdirSync(join(from, dir)).find((n) => n.endsWith('.txt')); const [head, ...lines] = readFileSync(join(from, dir, f), 'latin1').trim().split(/\r?\n/).map((l) => l.split(l.includes('|') ? '|' : '\t').map((c) => c.trim())); return lines.map((l) => Object.fromEntries(head.map((h, i) => [h, l[i]]))); };
const cells = group(all, (p) => `${Math.floor(p.lat * 4)},${Math.floor(p.lon * 4)}`);
const busy = (lat, lon) => { let n = 0; for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) n += cells.get(`${Math.floor(lat * 4) + a},${Math.floor(lon * 4) + b}`)?.length ?? 0; return n; };
const cities = [];
for (const r of rows('place')) {
  const lat = round(+r.INTPTLAT), lon = round(+r.INTPTLONG), score = +r.ALAND_SQMI * (1 + busy(lat, lon));
  const full = Buffer.from(r.NAME, 'latin1').toString('utf8');
  const joined = /county|metro|unified|consolidated|balance/i.test(full);
  let name = full.replace(/ \(balance\)$/, '').replace(/ (city and borough|metro(politan)? (township|government)|consolidated government|unified government|urban county|city|town|village|borough|municipality|corporation|CDP|comunidad|zona urbana)$/i, '').replace(/^Urban /, '');
  if (joined) name = name.split(/[-/]/)[0].replace(/ metropolitan.*$/i, '');
  cities.push([name, r.USPS, lat, lon, score]);
}
for (const [name, state, lat, lon] of [['Boise', 'ID', 43.6005, -116.2308], ['Brooklyn', 'NY', 40.6501, -73.9496], ['Manhattan', 'NY', 40.7831, -73.9712], ['Queens', 'NY', 40.7282, -73.7949], ['Bronx', 'NY', 40.8448, -73.8648], ['The Bronx', 'NY', 40.8448, -73.8648], ['Staten Island', 'NY', 40.5795, -74.1502], ['New York City', 'NY', 40.7128, -74.006], ['NYC', 'NY', 40.7128, -74.006]]) cities.push([name, state, lat, lon, 1e9]);
cities.sort((a, b) => b[4] - a[4]);
save('cities', group(cities.map((c) => c.slice(0, 4)).filter((c) => /^[a-z]/.test(clean(c[0]))), (c) => clean(c[0])[0]));
save('zips', new Map([...group(rows('zcta'), (r) => r.GEOID.slice(0, 2))].map(([k, v]) => [k, v.map((r) => [r.GEOID, round(+r.INTPTLAT), round(+r.INTPTLONG)])])));
writeFileSync(new URL('./site/js/places-index.js', import.meta.url), `// Made by build-places.mjs. Don't edit.\nexport const TILES = new Set('${[...tiles.keys()].join(' ')}'.split(' '));\n`);
console.log(tiles.size, 'map squares,', all.filter((p) => p.kind === 'park').length, 'dog parks,', all.filter((p) => p.kind === 'vet').length, 'vets,', cities.length, 'cities');

import { $, el, icon, moving, setup, show } from './page.js';
import { microphone, onProgress, think } from './voice.js';
import { directions, findPlace, nearby, photo, readSearch, tilesAround } from './places.js';
import { TILES } from './places-index.js';
import { answer, swallowed, unwell } from './dog.js';
import { VECTORS } from './vectors-dog.js';
import * as L from '../vendor/leaflet.js';

setup([[150, 46, 110], [255, 170, 60], [22, 6, 18]]);

const PAW = 'M12 12.200c-2.800 0-5.600 2.900-5.600 5.500 0 1.700 1.200 2.600 2.700 2.600 1.100 0 1.900-.5 2.900-.5s1.800.5 2.900.5c1.500 0 2.700-.9 2.700-2.600 0-2.600-2.800-5.500-5.600-5.500zM5 9.300a1.900 2.500 0 1 0 .01 0zM9.300 4.300a1.900 2.600 0 1 0 .01 0zM14.700 4.300a1.900 2.600 0 1 0 .01 0zM19 9.300a1.900 2.500 0 1 0 .01 0z';
const CROSS = 'M9.500 4h5v5.500H20v5h-5.500V20h-5v-5.500H4v-5h5.500z';
const say = (text) => { $('#status').textContent = text; };
const input = $('#question'), memory = new Map();
let mode = 'ask', kind = 'all', found = null, map, pins, run = 0;

/* Nearby */
// Everything comes from this site's own files, and each file is only fetched once
async function load(name) {
  if (!memory.has(name)) memory.set(name, fetch(`data/${name}.json`).then((r) => { if (r.ok) return r.json(); if (r.status === 404) return null; throw new Error(`${name} ${r.status}`); }).catch((e) => { memory.delete(name); throw e; }));
  return memory.get(name);
}
const placesNear = async (spot) => nearby((await Promise.all(tilesAround(spot).filter((t) => TILES.has(t)).map((t) => load(`places/${t}`)))).flat(), spot);
// No results: say why, and don't leave another city's places on screen
const lost = (text) => { found = null; $('#near').hidden = true; say(text); };

async function search(text, sample = false) {
  const wish = readSearch(text), mine = ++run;
  if (wish.here) return nearMe(wish.kind);
  if (!wish.place) return say('Type a U.S. city or ZIP code.');
  setKind(wish.kind); say(`Looking around ${wish.place}…`);
  try {
    const spot = await findPlace(wish.place, load), places = spot && await placesNear(spot);
    if (mine !== run) return;
    if (spot) land({ ...spot, sample }, places); else lost(`I couldn’t find “${wish.place}”. Try a U.S. city and state, or a ZIP code.`);
  } catch (e) { if (mine === run) { console.error('places:', e.message); lost('That didn’t load. Check your connection and try again.'); } }
}

function nearMe(want = kind) {
  if (!navigator.geolocation) return say('This browser can’t share your location. Type a city instead.');
  const mine = ++run; setKind(want); say('Finding you…');
  navigator.geolocation.getCurrentPosition(async ({ coords }) => {
    if (mine !== run) return;
    const spot = { lat: coords.latitude, lon: coords.longitude, label: 'you' };
    try { const places = await placesNear(spot); if (mine === run) land(spot, places); } catch { if (mine === run) lost('That didn’t load. Check your connection and try again.'); }
  }, () => { if (mine === run) say('I can’t see your location. Type a city instead.'); }, { timeout: 12000, maximumAge: 300000 });
}

function land(spot, places) { found = { spot, places }; drawPlaces(); }

const marker = (p) => L.divIcon({ className: `pin ${p.kind}`, html: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p.kind === 'park' ? PAW : CROSS}"/></svg>`, iconSize: [40, 40], iconAnchor: [20, 20] });
function drawMap(list) {
  if (!map) {
    map = L.map('map', { scrollWheelZoom: false, zoomAnimation: moving(), fadeAnimation: moving(), markerZoomAnimation: moving() });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
    map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
    pins = L.layerGroup().addTo(map);
  }
  pins.clearLayers();
  const { spot } = found;
  L.circleMarker([spot.lat, spot.lon], { radius: 9, color: '#fff', weight: 4, fillColor: '#1f6fe5', fillOpacity: 1, interactive: false }).addTo(pins);
  for (const p of list) p.pin = L.marker([p.lat, p.lon], { icon: marker(p), title: p.name, alt: p.name, riseOnHover: true }).on('click', () => choose(p, 'map')).addTo(pins);
  map.fitBounds(L.latLngBounds([[spot.lat, spot.lon], ...list.slice(0, 10).map((p) => [p.lat, p.lon])]), { padding: [44, 44], maxZoom: 15, animate: false });
}

function choose(p, from) {
  document.querySelectorAll('.place.on,.pin.on').forEach((n) => n.classList.remove('on'));
  p.card.classList.add('on'); p.pin.getElement()?.classList.add('on');
  if (from === 'map') { const box = $('#places'); box.scrollHeight > box.clientHeight + 4 ? box.scrollTo({ top: p.card.offsetTop - box.offsetTop - 8, behavior: moving() ? 'smooth' : 'auto' }) : p.card.scrollIntoView({ block: 'center', behavior: moving() ? 'smooth' : 'auto' }); }
  else { map.setView([p.lat, p.lon], Math.max(map.getZoom(), 15), { animate: moving() }); if (innerWidth <= 900) show($('#map')); }
}

function placeCard(p, onMap = () => choose(p)) {
  const fallback = () => el('div', { class: `view ${p.kind}` }, icon(p.kind === 'park' ? PAW : CROSS));
  const view = el('img', { class: 'view', src: photo(p), alt: `${p.name} from above`, width: 480, height: 320, loading: 'lazy', onerror: (e) => e.target.replaceWith(fallback()) });
  return p.card = el('li', { class: 'place' }, view, el('div', {},
    el('p', { class: 'tag' }, el('span', { class: p.kind }, p.kind === 'park' ? 'Dog park' : p.emergency ? 'Emergency vet' : 'Vet'), `${p.away < .1 ? 'Under 0.1' : p.away.toFixed(1)} miles`),
    el('h3', {}, p.name), p.address && el('p', {}, p.address), ...(p.hours ?? []).map((h) => el('p', { class: 'when' }, h)),
    el('div', { class: 'does' }, el('button', { type: 'button', class: 'pill', onclick: onMap, 'aria-label': `Show ${p.name} on the map` }, 'Show on map'),
      el('a', { class: 'pill', href: directions(p), target: '_blank', rel: 'noreferrer', 'aria-label': `Directions to ${p.name}` }, 'Directions'),
      p.phone && el('a', { class: 'pill', href: `tel:${p.phone.replace(/[^+\d]/g, '')}`, 'aria-label': `Call ${p.name}` }, 'Call'),
      p.site && el('a', { class: 'pill', href: p.site, target: '_blank', rel: 'noreferrer', 'aria-label': `Website for ${p.name}` }, 'Website'))));
}

function drawPlaces() {
  if (!found) return;
  const count = (k) => found.places.filter((p) => p.kind === k).length, list = found.places.filter((p) => kind === 'all' || p.kind === kind).slice(0, 30);
  $('#near').hidden = false;
  $('#kinds').children[0].textContent = `All ${found.places.length}`; $('#kinds').children[1].textContent = `Dog parks ${count('park')}`; $('#kinds').children[2].textContent = `Vets ${count('vet')}`;
  $('#places').replaceChildren(...(list.length ? list.map((p) => placeCard(p)) : [el('li', { class: 'empty' }, `No ${kind === 'park' ? 'dog parks' : kind === 'vet' ? 'vets' : 'dog parks or vets'} on the map within 10 miles. The list covers the U.S. and may be missing some.`)]));
  $('#places').scrollTop = 0;
  drawMap(list);
  const parks = count('park'), vets = count('vet'), many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  say(`${many(parks, 'dog park')} and ${many(vets, 'vet')} within 10 miles of ${found.spot.label}.${found.spot.sample ? ' Type your own city or ZIP code.' : ''}`);
}
function setKind(k) { kind = k; [...$('#kinds').children].forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.kind === k))); }
for (const b of $('#kinds').children) b.onclick = () => { setKind(b.dataset.kind); drawPlaces(); };

/* Questions */
// One clinic when we know where the visitor is. Otherwise a way to the Nearby page.
function suggestVet() {
  const known = found && !found.spot.sample, vet = known && found.places.find((p) => p.kind === 'vet');
  const open = () => { setMode('near'); setKind('vet'); if (known) { drawPlaces(); show($('#near')); } else { found = null; $('#near').hidden = true; say('Where are you? Type a U.S. city or ZIP code to see vets.'); input.focus(); } };
  if (!vet) return el('div', { class: 'card help' }, el('h3', {}, 'Need a vet?'), el('p', {}, known ? `None are listed within 10 miles of ${found.spot.label}. Try another city.` : 'Tell me where you are and I’ll list the closest ones.'), el('button', { type: 'button', class: 'pill solid', onclick: open }, 'Find a vet nearby'));
  return el('div', { class: 'card help' }, el('h3', {}, `Closest vet to ${found.spot.label}`), el('p', {}, 'Call first to check they’re open.'), el('ul', {}, placeCard(vet, () => { open(); choose(found.places.find((p) => p.id === vet.id)); })), el('button', { type: 'button', class: 'pill', onclick: open }, 'See more vets'));
}

async function ask(text) {
  const mine = ++run, urgent = swallowed(text);
  const box = $('#answers'), phone = el('p', { class: 'urgent' }, 'If your dog ate something harmful, call your vet or ASPCA Poison Control now: ', el('a', { href: 'tel:+18884264435' }, '(888) 426-4435'), '. They may charge a fee.');
  box.replaceChildren(el('h2', { tabindex: '-1' }, text), ...(urgent ? [phone] : []));
  say('Reading the notes…');
  const stop = onProgress((p) => { if (p.progress === 'minilm') say(`Getting ready, ${Math.round(p.loaded / p.total * 100)}%. Only needed once.`); });
  try {
    const { vector } = await think('embed', text);
    if (mine !== run) return;
    const notes = answer(vector, VECTORS);
    if (!urgent && notes.some((n) => n.poison)) box.append(phone);
    if (notes.length) box.append(...notes.map((n) => el('article', { class: 'card' }, el('h3', {}, n.title), el('p', {}, n.text), el('a', { href: n.url, target: '_blank', rel: 'noreferrer' }, `Read it at ${n.source}`))));
    else box.append(el('p', { class: 'card none' }, 'I don’t have a note on that. I know about food, feeding, baths, fleas, heat, cold, exercise and being left alone. For anything else, ask your vet.'));
    if (urgent || unwell(text) || !notes.length || notes.some((n) => n.poison || n.id === 'heat')) box.append(suggestVet());
    say(notes.length ? 'Here’s what the notes say.' : 'No note on that one.');
    box.querySelector('h2').focus({ preventScroll: true }); show(box);
  } catch (e) { if (mine === run) { console.error('ask:', e.message); say('That didn’t work. Please try again.'); } } finally { stop(); }
}

/* Shared */
const HINTS = { near: ['City or ZIP code', 'Where are you?', 'Find', 'Type a U.S. city or ZIP code, or tap the microphone and say it'], ask: ['Can my dog eat grapes?', 'Your question', 'Ask', 'Type a question, or tap the microphone and say it'] };
function setMode(m) {
  mode = m; run++;
  $('#nearby').setAttribute('aria-pressed', String(m === 'near')); $('#asking').setAttribute('aria-pressed', String(m === 'ask'));
  [input.placeholder, $('label[for=question]').textContent, $('#go').textContent] = HINTS[m]; say(HINTS[m][3]);
  $('#picks-near').hidden = m !== 'near'; $('#picks-ask').hidden = m !== 'ask'; $('#near').hidden = m !== 'near' || !found; $('#answers').hidden = m !== 'ask'; input.value = '';
  if (m === 'near' && map) map.invalidateSize();
}
const send = (text) => { text = text.trim(); if (text) mode === 'near' ? search(text) : ask(text); };
$('#nearby').onclick = () => { setMode('near'); if (found) drawPlaces(); else search('Boca Raton', true); };
$('#asking').onclick = () => setMode('ask');
$('#ask').onsubmit = (e) => { e.preventDefault(); send(input.value); input.blur(); };
$('#me').onclick = () => { input.value = ''; nearMe('all'); };
for (const b of document.querySelectorAll('[data-say]')) b.onclick = () => { input.value = b.dataset.say; send(b.dataset.say); };
microphone({ button: $('#mic'), bars: $('#bars'), say, heard: (text) => { input.value = text; send(text); } });
// Get the question matcher ready once someone shows interest, not on every visit
input.addEventListener('focus', () => { if (mode === 'ask') think('warm', 'minilm').catch(() => {}); });
setMode('ask');

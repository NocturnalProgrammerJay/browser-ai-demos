import { $, el, icon, setup, moving } from './page.js';
import { Shelf, picture, byRating, spokenTitle } from './films.js';
import { microphone } from './voice.js';

setup([[150, 14, 34], [92, 24, 70], [9, 4, 7]]);

const shelf = new Shelf(), rows = $('#rows'), details = $('#details'), box = $('#question');
const say = (text) => { $('#status').textContent = text; };
const HEART = 'M12 20.500 4.200 12.800a5 5 0 0 1 7.100-7.100l.7.700.7-.7a5 5 0 0 1 7.100 7.100z';
const LISTS = [['today', 'Trending today', 'getMovies'], ['week', 'Trending this week', 'getMoviesWeek'], ['top', 'Top rated', 'getMoviesAllTime']];

// Favorites stay in this browser
const KEY = 'movie-favorites';
let saved = [];
try { const list = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(list)) saved = list.filter((m) => m && Number.isFinite(m.id) && typeof m.title === 'string'); } catch { /* private mode, or damaged data */ }
const isSaved = (id) => saved.some((m) => m.id === id);

async function load(name, query = '') {
  const r = await fetch(`/api/${name}?pageNum=1${query}`, { signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`${name} answered ${r.status}`);
  const list = await r.json();
  if (!Array.isArray(list)) throw new Error(`${name} sent something unexpected`);
  return shelf.add(list);
}

const stars = (m) => m.score ? `★ ${m.score.toFixed(1)}` : 'No rating yet';
const facts = (m) => [m.year, m.score && stars(m)].filter(Boolean).join('  ·  ');

function poster(m, eager) {
  const src = picture(m.poster, 342), name = el('span', { class: 'name' }, m.title);
  if (!src) return name;
  const img = el('img', { src, srcset: `${picture(m.poster, 185)} 185w, ${src} 342w, ${picture(m.poster, 500)} 500w`, sizes: '(max-width:620px) 38vw, 200px', alt: '', width: 342, height: 513, loading: eager ? 'eager' : 'lazy', decoding: 'async' });
  img.onerror = () => img.replaceWith(name);
  return img;
}

function heart(m) {
  const b = el('button', { type: 'button', class: 'heart', 'data-heart': m.id, onclick: () => toggle(m) }, icon(HEART));
  paint(b, m); return b;
}
function paint(b, m) { const on = isSaved(m.id); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', `${on ? 'Remove' : 'Save'} ${m.title}`); if (b.classList.contains('pill')) b.lastChild.data = on ? 'Saved' : 'Save'; }
function toggle(m) {
  saved = isSaved(m.id) ? saved.filter((x) => x.id !== m.id) : [{ ...m }, ...saved];
  try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { say('This browser won’t keep favorites after you close the page.'); }
  document.querySelectorAll(`[data-heart="${m.id}"]`).forEach((b) => paint(b, m));
  drawSaved();
}

function row(id, title, list, sortable) {
  const strip = el('ul', { class: 'strip', tabindex: '0', 'aria-label': title });
  const fill = (movies) => strip.replaceChildren(...movies.map((m, i) => el('li', {}, el('button', { type: 'button', class: 'film', 'aria-label': `${m.title}${m.year ? `, ${m.year}` : ''}${m.score ? `, rated ${m.score.toFixed(1)}` : ''}`, onclick: () => open(m) }, poster(m, i < 4), el('b', {}, m.title), el('small', {}, facts(m) || 'No rating yet')), heart(m))));
  fill(list);
  const go = (way) => strip.scrollBy({ left: way * strip.clientWidth * .85, behavior: moving() ? 'smooth' : 'auto' });
  const arrow = (way, label, path) => el('button', { type: 'button', class: 'arrow', 'aria-label': `${label} in ${title}`, onclick: () => go(way) }, icon(path));
  const sort = sortable && el('button', { type: 'button', class: 'sort', 'aria-pressed': 'false', onclick: () => { const on = sort.getAttribute('aria-pressed') !== 'true'; sort.setAttribute('aria-pressed', on); fill(on ? byRating(list) : list); strip.scrollTo({ left: 0 }); } }, 'Best first');
  return el('section', { class: 'row', id: `row-${id}` }, el('div', { class: 'head' }, el('h2', {}, title), sort, el('span', { class: 'arrows' }, arrow(-1, 'Back', 'M15 5l-7 7 7 7'), arrow(1, 'More', 'M9 5l7 7-7 7'))), strip);
}
function place(section, before) { const old = document.getElementById(section.id); if (old) old.replaceWith(section); else rows.insertBefore(section, before ? document.getElementById(before) : null); }
function drawSaved() {
  if (!saved.length) return document.getElementById('row-saved')?.remove();
  const left = $('#row-saved .strip')?.scrollLeft ?? 0;
  place(row('saved', 'Your favorites', saved), 'row-today');
  $('#row-saved .strip').scrollLeft = left;
}

function feature(list) {
  const picks = list.filter((m) => picture(m.wide, 1280) && m.about).slice(0, 5);
  if (!picks.length) return $('#now').replaceChildren();
  let at = -1, timer;
  const dots = el('div', { class: 'dots', role: 'group', 'aria-label': 'Featured movies' }, picks.map((m, i) => el('button', { type: 'button', 'aria-label': m.title, onclick: () => { clearInterval(timer); turn(i); } })));
  const text = el('div', { class: 'pick' });
  const turn = (i) => {
    at = i; const m = picks[i], img = new Image();
    img.onload = () => { if (at !== i) return; img.alt = ''; $('#screen').append(img); const old = [...$('#screen').children].slice(0, -1); setTimeout(() => old.forEach((o) => o.remove()), moving() ? 1200 : 0); };
    img.src = picture(m.wide, innerWidth > 700 ? 1280 : 780);
    text.replaceChildren(el('h2', {}, m.title), el('p', { class: 'facts' }, facts(m)), el('p', { class: 'about' }, m.about), el('div', { class: 'do' }, el('button', { type: 'button', class: 'pill light', onclick: () => open(m) }, 'More about it'), saveButton(m)));
    [...dots.children].forEach((d, n) => d.setAttribute('aria-current', n === i));
  };
  $('#now').replaceChildren(text, dots); turn(0);
  // Changes by itself until someone uses it
  timer = setInterval(() => { if (moving() && !document.hidden && !details.open && !$('#stage').matches(':hover, :focus-within') && scrollY < innerHeight * .6) turn((at + 1) % picks.length); }, 8000);
}
const saveButton = (m) => { const b = el('button', { type: 'button', class: 'pill ghost', 'data-heart': m.id, onclick: () => toggle(m) }, icon(HEART), 'Save'); paint(b, m); return b; };

function open(m) {
  const wide = picture(m.wide, 1280) ?? picture(m.poster, 780);
  details.replaceChildren(
    el('div', { class: `top${m.wide ? '' : ' tall'}` }, wide && el('img', { src: wide, alt: '' }), el('button', { type: 'button', class: 'close', 'aria-label': 'Close', onclick: () => details.close() }, icon('M6 6l12 12M18 6 6 18'))),
    el('div', { class: 'words' }, el('h2', { id: 'film' }, m.title), el('p', { class: 'facts' }, [m.year, stars(m)].filter(Boolean).join('  ·  ')), el('p', {}, m.about || 'No description yet.'), el('div', { class: 'do' }, saveButton(m))));
  details.showModal();
}
details.onclick = (e) => { if (e.target === details) details.close(); };

let turnNo = 0;
async function search(text) {
  const words = text.trim(); if (!words) return box.focus();
  const id = ++turnNo; say(`Searching for “${words}”…`);
  try {
    const list = await load('searchMovies', `&query=${encodeURIComponent(words)}`);
    if (id !== turnNo) return;
    document.getElementById('row-found')?.remove();
    if (!list.length) return say(`No movies found for “${words}”. Check the spelling and try again.`);
    const found = row('found', `Results for “${words}”`, list); rows.prepend(found);
    say(`Found ${list.length} ${list.length === 1 ? 'movie' : 'movies'}`);
    $('.finder').scrollIntoView({ behavior: moving() ? 'smooth' : 'auto', block: 'start' });
  } catch (e) { console.error('search:', e.message); if (id === turnNo) say('Search isn’t working right now. Please try again.'); }
}
$('#ask').onsubmit = (e) => { e.preventDefault(); search(box.value); };
microphone({ button: $('#mic'), bars: $('#bars'), say, heard: (text) => { box.value = spokenTitle(text); search(box.value); } });

async function start() {
  rows.replaceChildren(...LISTS.map(([id, title]) => el('section', { class: 'row', id: `row-${id}` }, el('div', { class: 'head' }, el('h2', {}, title)), el('ul', { class: 'strip ghosts', 'aria-hidden': 'true' }, Array.from({ length: 8 }, () => el('li', {}))))));
  drawSaved();
  const results = await Promise.allSettled(LISTS.map(([, , api]) => load(api)));
  results.forEach((r, i) => {
    const [id, title] = LISTS[i];
    if (r.status === 'fulfilled' && r.value.length) place(row(id, title, r.value, true));
    else { if (r.reason) console.error('movies:', r.reason.message); place(el('section', { class: 'row', id: `row-${id}` }, el('div', { class: 'head' }, el('h2', {}, title)), el('p', { class: 'oops', role: 'alert' }, 'These movies didn’t load. ', el('button', { type: 'button', class: 'link', onclick: start }, 'Try again')))); }
  });
  feature(results[0].value ?? results[1].value ?? []);
}
start();

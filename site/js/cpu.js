import { $, el, moving, setup, show } from './page.js';
import { RULES, SCORES, at, load, order, place } from './race.js';

setup([[24, 58, 150], [230, 30, 70], [3, 5, 14]]);

const COLORS = ['#ff3b4e', '#ffd02e', '#35e0ff', '#8dff57', '#ff8a1f', '#c77dff', '#ff6fc8', '#f4f7ff'];
const NOW = { grid: 'On the grid', run: 'On the processor', disk: 'Waiting on disk or network', line: 'Stopped in line', done: 'Finished' };
const canvas = $('#track'), g = canvas.getContext('2d'), lamps = [...$('#lamps').children];
let race = load('FCFS'), time = 0, playing = false, speed = 1, countdown = 0, W = 0, H = 0, lane = 0, top = 0, visible = true, last = 0, clock = 0, told = '', won = 0;

/* Drawing. Cars are painted once and reused, so each frame stays cheap. */
let cars = [], crowd = [];
function paintCar(color, id) {
  const c = document.createElement('canvas'), s = lane * .74, w = s * 2.1, k = 3; c.width = w * k; c.height = s * k; const p = c.getContext('2d'); p.scale(k, k);
  const box = (x, y, bw, bh, r, fill) => { p.fillStyle = fill; p.beginPath(); p.roundRect(x * w, y * s, bw * w, bh * s, r * s); p.fill(); };
  for (const [x, bw] of [[.1, .19], [.7, .15]]) for (const y of [.02, .77]) box(x, y, bw, .21, .06, '#0a0b10');
  box(.2, .2, .03, .6, 0, '#3a3f52'); box(.76, .2, .025, .6, 0, '#3a3f52');
  box(0, .14, .07, .72, .06, color); box(.92, .1, .055, .8, .06, color);
  p.fillStyle = color; p.beginPath(); p.moveTo(.05 * w, .36 * s); p.quadraticCurveTo(.2 * w, .12 * s, .42 * w, .16 * s); p.quadraticCurveTo(.6 * w, .3 * s, .97 * w, .42 * s); p.lineTo(.97 * w, .58 * s); p.quadraticCurveTo(.6 * w, .7 * s, .42 * w, .84 * s); p.quadraticCurveTo(.2 * w, .88 * s, .05 * w, .64 * s); p.closePath(); p.fill();
  const shine = p.createLinearGradient(0, 0, 0, s); shine.addColorStop(0, '#ffffff66'); shine.addColorStop(.5, '#fff0'); shine.addColorStop(1, '#0006'); p.globalCompositeOperation = 'source-atop'; p.fillStyle = shine; p.fillRect(0, 0, w, s); p.globalCompositeOperation = 'source-over';
  box(.52, .37, .13, .26, .13, '#0a0b10'); p.fillStyle = '#fff'; p.beginPath(); p.arc(.57 * w, .5 * s, .085 * s, 0, 7); p.fill();
  p.fillStyle = '#0a0b10'; p.font = `900 ${s * .5}px Archivo,Arial`; p.textAlign = 'center'; p.textBaseline = 'middle'; p.fillText(id, .33 * w, .53 * s);
  return { image: c, w, h: s };
}
function size() {
  const scale = Math.min(devicePixelRatio || 1, 2); W = canvas.clientWidth; lane = W < 620 ? 40 : Math.min(58, W / 20); top = W < 620 ? 54 : 84; H = Math.round(top + lane * 8 + 16);
  canvas.style.height = `${H}px`; canvas.width = W * scale; canvas.height = H * scale; g.setTransform(scale, 0, 0, scale, 0, 0);
  cars = COLORS.map((c, i) => paintCar(c, i + 1));
  crowd = Array.from({ length: Math.round(W / 5) }, (_, i) => { const r = (n) => { const v = Math.sin(i * n) * 43758.5; return v - Math.floor(v); }; return { x: r(12.9) * W, y: 6 + r(78.2) * (top - 24), size: .7 + r(39.4) * 2.1, tone: ['#ffd890', '#8fc7ff', '#ff7a94', '#fff'][i % 4], beat: 1 + r(5.1) * 1.6, off: r(9.7) * 7 }; });
  draw();
}
const glow = (x, y, r, color, alpha) => { const f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, color); f.addColorStop(1, 'transparent'); g.globalAlpha = alpha; g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };
const fade = (x0, x1, color) => { const f = g.createLinearGradient(x0, 0, x1, 0); f.addColorStop(0, 'transparent'); f.addColorStop(1, color); return f; };

function draw() {
  if (!W) return;
  const car = cars[0], start = car.w + 14, finish = W - Math.max(16, lane * .7), bottom = top + lane * 8;
  g.globalCompositeOperation = 'source-over'; g.fillStyle = '#05070f'; g.fillRect(0, 0, W, H);
  // The crowd and its lights
  for (const c of crowd) { g.globalAlpha = .3 + .5 * (.5 + .5 * Math.sin(clock * c.beat + c.off)); g.fillStyle = c.tone; g.beginPath(); g.arc(c.x, c.y, c.size, 0, 7); g.fill(); } g.globalAlpha = 1;
  const road = g.createLinearGradient(0, top, 0, bottom); road.addColorStop(0, '#1d2233'); road.addColorStop(.5, '#141826'); road.addColorStop(1, '#1d2233'); g.fillStyle = road; g.fillRect(0, top, W, lane * 8);
  for (let x = 0, i = 0; x < W; x += 22, i++) { g.fillStyle = i % 2 ? '#f5f5f5' : '#e01936'; g.fillRect(x, top - 7, 22, 7); g.fillRect(x, bottom, 22, 7); }
  g.fillStyle = '#ffffff24'; for (let i = 1; i < 8; i++) for (let x = 8; x < W; x += 34) g.fillRect(x, top + lane * i - 1, 16, 2);
  g.fillStyle = '#ffffffb0'; g.fillRect(start, top, 3, lane * 8);
  const q = lane / 4; for (let i = 0; i < 32; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#fff' : '#0b0d15'; g.fillRect(finish + j * q, top + i * q, q, q); }
  // Floodlights sweeping over the road
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) { const x = W * (i + .5) / 4, lean = Math.sin(clock * .5 + i * 1.7) * W * .07, spread = W * .11, f = g.createLinearGradient(0, 0, 0, bottom); f.addColorStop(0, '#a9cdff3d'); f.addColorStop(1, '#a9cdff00'); g.fillStyle = f; g.beginPath(); g.moveTo(x - 5, 0); g.lineTo(x + 5, 0); g.lineTo(x + lean + spread, bottom); g.lineTo(x + lean - spread, bottom); g.fill(); glow(x, 3, 34, '#dcebff', .75); }
  const places = order(race, time);
  for (const { car: c, state, along } of places) {
    const nose = start + along * (finish - start), y = top + lane * (c.id - .5), tail = nose - car.w, color = COLORS[c.id - 1], h = car.h;
    if (along > 0) { g.globalAlpha = .28; g.fillStyle = color; g.fillRect(start - car.w, y - 1.5, tail - start + car.w + 4, 3); g.globalAlpha = 1; }
    const live = state === 'run' || state === 'disk';
    if (live) {
      const long = (state === 'run' ? .34 : .16) * W, from = Math.max(tail - long, 0), flick = 1 + .12 * Math.sin(clock * 9 + c.id);
      for (const [thick, alpha] of [[h * .8, .22], [h * .36, .5], [h * .1, 1]]) { g.globalAlpha = alpha * (state === 'run' ? 1 : .45); g.fillStyle = fade(from, tail + 6, color); g.beginPath(); g.moveTo(from, y); g.lineTo(tail + 6, y - thick / 2 * flick); g.lineTo(tail + 6, y + thick / 2 * flick); g.fill(); }
      g.globalAlpha = 1;
      if (state === 'run') { glow(tail + car.w / 2, y, lane * 1.7, color, .6); for (let i = 0; i < 9; i++) { const life = (clock * 2.1 + i * .37) % 1; g.globalAlpha = 1 - life; g.fillStyle = '#ffe9a8'; g.fillRect(tail - life * lane * 2.6, y + Math.sin(i * 5.3) * h * .42 * (0.4 + life), 2.4, 1.6); } g.globalAlpha = 1; }
    }
    if (state !== 'done') for (const side of [-1, 1]) { const far = lane * (state === 'run' ? 3.6 : 1.9), f = g.createLinearGradient(nose, 0, nose + far, 0); f.addColorStop(0, state === 'run' ? '#fff6cfcc' : '#fff6cf66'); f.addColorStop(1, 'transparent'); g.fillStyle = f; g.beginPath(); g.moveTo(nose - 4, y + side * h * .22); g.lineTo(nose + far, y + side * h * .22 - h * .36); g.lineTo(nose + far, y + side * h * .22 + h * .36); g.fill(); }
    if (state === 'line' || state === 'grid') for (const side of [-1, 1]) glow(tail + 2, y + side * h * .26, h * .62, '#ff1d38', state === 'line' ? .95 : .5);
  }
  g.globalCompositeOperation = 'source-over';
  places.forEach(({ car: c, state, along }, i) => {
    const x = start + along * (finish - start) - car.w, y = top + lane * (c.id - .5);
    g.drawImage(cars[c.id - 1].image, x, y - car.h / 2, car.w, car.h);
    if (state === 'done') { g.font = `900 ${lane * .46}px Archivo,Arial`; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillStyle = i ? '#fff' : '#ffd02e'; g.fillText(place(i + 1), x - 10, y + 1); }
  });
  // Confetti after the first car crosses the line
  const age = won ? clock - won : 9;
  if (age < 3.2) for (let i = 0; i < 90; i++) { const a = i * 2.4, v = 60 + (i * 37 % 170), x = finish - 20 - Math.abs(Math.cos(a)) * v * age * .9, y = top + 60 + Math.sin(a) * v * age * .5 + age * age * 46; g.globalAlpha = Math.max(0, 1 - age / 3.2); g.fillStyle = COLORS[i % 8]; g.save(); g.translate(x, y); g.rotate(a + age * 5); g.fillRect(-4, -2, 8, 4); g.restore(); } g.globalAlpha = 1;
}

/* The board and the numbers */
const rows = race.cars.map((c) => { const li = el('li', { style: `--car:${COLORS[c.id - 1]}` }, el('b', {}, ''), el('i', {}, String(c.id)), el('strong', {}, `Program ${c.id}`), el('span', {}, '')); $('#board').append(li); return li; });
function board() {
  const list = order(race, time), t = Math.round(time), busy = list.find((r) => r.state === 'run');
  list.forEach(({ car, state }, i) => { const li = rows[car.id - 1]; li.style.setProperty('--at', i); li.dataset.state = state; li.children[0].textContent = place(i + 1); li.children[3].textContent = state === 'done' ? `Finished at ${car.finish} ms` : NOW[state]; });
  $('#time').textContent = `${t} ms`; $('#time-now').value = t; $('#time-now').setAttribute('aria-valuetext', `${t} milliseconds`);
  $('#busy').textContent = busy ? `Program ${busy.car.id}` : 'Nobody'; $('#busy').style.setProperty('--car', busy ? COLORS[busy.car.id - 1] : '#7f89a6');
}
const tell = (text) => { if (text !== told) $('#news').textContent = told = text; };
function buttons() { $('#go').textContent = countdown ? 'Get ready' : playing ? 'Pause' : time >= race.end ? 'Race again' : time > 0 ? 'Keep going' : 'Start the race'; $('#go').disabled = !!countdown; $('#lamps').hidden = !countdown; }
function over() {
  playing = false; time = race.end; buttons(); board(); draw();
  const list = order(race, time), next = Object.keys(RULES)[(Object.keys(RULES).indexOf(race.rule) + 1) % 3];
  $('#result').replaceChildren(el('h2', {}, `Program ${list[0].car.id} wins`), el('p', {}, `It finished at ${list[0].car.finish} ms after ${list[0].car.wait} ms in line. The last one, Program ${list[7].car.id}, finished at ${race.end} ms.`), el('button', { type: 'button', class: 'pill solid', onclick: () => { pick(next); show($('.circuit')); begin(); } }, `Race with ${RULES[next][0].toLowerCase()}`));
  $('#result').hidden = false; tell(`Program ${list[0].car.id} wins`);
}
function seek(t) { time = Math.min(Math.max(t, 0), race.end); won = 0; $('#result').hidden = time < race.end; if (time >= race.end) over(); else { board(); buttons(); draw(); } }

let turn = 0;
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
async function begin() {
  const mine = ++turn; $('#result').hidden = true; won = 0;
  if (!moving()) { time = race.end; return over(); }
  if (time > 0 && time < race.end) { playing = true; tell('Racing'); return buttons(); }
  time = 0; countdown = 1; lamps.forEach((l) => l.classList.remove('on')); board(); buttons(); tell('Get ready');
  for (const lamp of lamps) { await pause(480); if (mine !== turn) return; lamp.classList.add('on'); }
  await pause(750); if (mine !== turn) return;
  countdown = 0; playing = true; buttons(); tell('Go!');
}
function stop() { turn++; playing = false; countdown = 0; buttons(); }
function pick(rule) { stop(); race = load(rule); $('#time-now').max = race.end; for (const b of $('#rules').children) b.setAttribute('aria-pressed', String(b.dataset.rule === rule)); tell(RULES[rule][1]); seek(0); }

let slow = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const step = Math.min((now - last) / 1000, .1); last = now;
  if (!visible || document.hidden) return;
  if (!moving()) { if (playing) over(); return; }
  clock += step;
  if (playing) {
    const before = time; time += step * 34 * speed;
    const first = Math.min(...race.cars.map((c) => c.finish));
    if (before < first && time >= first) { won = clock; tell(`Program ${race.cars.find((c) => c.finish === first).id} takes first place`); }
    if (time >= race.end) over(); else if (now - slow > 90) { slow = now; board(); }
  }
  draw();
}

$('#rules').append(...Object.entries(RULES).map(([key, [name, what]]) => el('button', { type: 'button', 'data-rule': key, onclick: () => pick(key) }, el('b', {}, name), el('span', {}, what))));
$('#go').onclick = () => { if (playing) { stop(); tell('Paused'); } else begin(); };
$('#fast').onclick = (e) => { speed = speed === 1 ? 3 : 1; e.currentTarget.setAttribute('aria-pressed', String(speed === 3)); };
$('#time-now').oninput = (e) => { stop(); seek(Number(e.target.value)); tell('Drag to any moment'); };
$('#scores').append(el('thead', {}, el('tr', {}, el('td'), ...Object.values(RULES).map(([n]) => el('th', { scope: 'col' }, n)))), el('tbody', {}, ...SCORES.map((s) => el('tr', {}, el('th', { scope: 'row' }, s.name), ...s.cells.map((c, i) => el('td', { class: c.best && 'best', 'data-rule': Object.values(RULES)[i][0] }, c.text, c.best && el('span', {}, 'Best')))))));
new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
new ResizeObserver(() => { if (canvas.clientWidth !== W) size(); }).observe(canvas);
document.fonts?.ready.then(size);
pick('FCFS'); size(); requestAnimationFrame(frame);

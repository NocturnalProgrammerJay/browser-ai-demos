import { $, el, icon, setup, moving } from './page.js';
import { microphone } from './voice.js';
import { drawing, KINDS, COLORS } from './art.js';
import { newStore, restore, money, isBundle, priceOf, costOf, find, inCart, setCount, totals, checkout, saveListing, removeListing, choicesFor, readOrder } from './shop.js';

setup([[206, 96, 12], [122, 30, 48], [23, 10, 2]]);

const KEY = 'nozama-store', panel = $('#panel'), cart = $('#cart'), CROSS = 'M6 6l12 12M18 6 6 18';
let store = null, toastTimer;
try { store = restore(localStorage.getItem(KEY)); } catch { /* private mode */ }
store ??= newStore();
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* still works until the page closes */ } };
const say = (text) => { $('#status').textContent = text; };
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function toast(text, action, run) {
  clearTimeout(toastTimer);
  $('#toast').replaceChildren(el('span', {}, text), action && el('button', { type: 'button', onclick: () => { $('#toast').replaceChildren(); run(); } }, action));
  toastTimer = setTimeout(() => $('#toast').replaceChildren(), action ? 9000 : 3500);
}
function picture(i) {
  if (!isBundle(i)) { const box = el('span', { class: 'art' }, drawing(i.art, i.color)); box.style.setProperty('--c', i.color); return box; }
  const box = el('span', { class: `art many n${Math.min(i.parts.length, 4)}` }, i.parts.slice(0, 4).map((p) => drawing(p.art, p.color))); box.style.setProperty('--c', i.parts[0].color); return box;
}
const stepper = (count, max, name, change, min = 0) => el('div', { class: 'stepper' },
  el('button', { type: 'button', 'aria-label': `One less ${name}`, disabled: count <= min, onclick: () => change(count - 1, 0) }, icon('M6 12h12')), el('output', {}, String(count)),
  el('button', { type: 'button', 'aria-label': `One more ${name}`, disabled: count >= max, onclick: () => change(count + 1, 1) }, icon('M6 12h12M12 6v12')));
const closer = (box) => el('button', { type: 'button', class: 'close', 'aria-label': 'Close', onclick: () => box.close() }, icon(CROSS));
for (const box of [panel, cart]) box.onclick = (e) => { if (e.target === box && !box.querySelector('form')) box.close(); };

/* Shop */
function add(i, count) {
  const before = inCart(store, i.id), now = setCount(store, i.id, before + count), added = now - before; keep(); draw();
  toast(added ? `Added ${added} × ${i.name}${added < count ? '. That’s all there is' : ''}` : `You have every ${i.name} in stock`);
  return added;
}
function drawGoods() {
  $('#goods').replaceChildren(...store.items.map((i) => {
    const mine = inCart(store, i.id), left = i.stock - mine;
    return el('li', {}, el('button', { type: 'button', class: 'good', 'data-good': i.id, onclick: () => openGood(i) }, picture(i), el('b', {}, i.name), el('span', { class: 'price' }, money(priceOf(i))), el('small', {}, isBundle(i) ? `Bundle of ${i.parts.reduce((n, p) => n + p.count, 0)}` : '', isBundle(i) && i.stock < 4 ? ', ' : '', i.stock < 4 ? `only ${i.stock} left` : '')),
      el('button', { type: 'button', class: 'plus', 'data-plus': i.id, 'aria-label': `Add ${i.name} to cart${mine ? `, ${mine} in cart` : ''}`, disabled: !left, onclick: () => { add(i, 1); (document.querySelector(`[data-plus="${i.id}"]:enabled`) ?? $('#basket')).focus({ preventScroll: true }); } }, mine ? String(mine) : icon('M6 12h12M12 6v12')));
  }));
  if (!store.items.length) $('#goods').append(el('li', { class: 'none' }, 'Everything is sold out. Switch to Sell to add something, or start the store over.'));
}
function openGood(i, count = 1) {
  const left = i.stock - inCart(store, i.id), n = Math.min(count, Math.max(left, 1));
  panel.replaceChildren(closer(panel), el('div', { class: 'detail' }, picture(i), el('div', {},
    el('h2', { id: 'panel-title' }, i.name), el('p', { class: 'price' }, money(priceOf(i))), i.about && el('p', {}, i.about),
    isBundle(i) && el('ul', { class: 'inside' }, i.parts.map((p) => el('li', {}, drawing(p.art, p.color), `${p.count} × ${p.name}`, el('span', {}, money(p.price * p.count))))),
    el('p', { class: 'quiet' }, left ? `${left} ${left === i.stock ? 'in stock' : 'more in stock'}` : 'They’re all in your cart'),
    left > 0 && el('div', { class: 'row-of' }, stepper(n, left, i.name, (next, side) => { openGood(i, next); (panel.querySelectorAll('.stepper button')[side].disabled ? panel.querySelectorAll('.stepper button')[1 - side] : panel.querySelectorAll('.stepper button')[side]).focus(); }, 1), el('button', { type: 'button', class: 'pill solid', onclick: () => { panel.close(); add(i, n); } }, `Add ${n > 1 ? `${n} ` : ''}to cart`)))));
  if (!panel.open) panel.showModal();
}
function order(text) {
  const { found, missed } = readOrder(text, store.items);
  if (!found.length) return say(text.trim() ? `I couldn’t find “${missed[0] || text.trim()}” in the store. Try the name of a product below.` : 'Type what you want first');
  const parts = found.map(({ item, count }) => { const before = inCart(store, item.id), added = setCount(store, item.id, before + count) - before; return added ? `${added} × ${item.name}${added < count ? ' (all that’s left)' : ''}` : `no more ${item.name}`; });
  keep(); draw(); say(`Added ${parts.join(', ')}.${missed.length ? ` I couldn’t find “${missed.join('”, “')}”.` : ''}`); $('#question').value = '';
}
$('#ask').onsubmit = (e) => { e.preventDefault(); order($('#question').value); };
microphone({ button: $('#mic'), bars: $('#bars'), say, heard: (text) => { $('#question').value = text; order(text); } });

/* Cart */
function drawCart() {
  const t = totals(store), b = $('#basket'); b.hidden = !t.count || !$('#seller').hidden;
  b.replaceChildren(icon('M4 5h2.500l2.200 10.500h9L20 8H7.200M10 20h.01M17 20h.01'), el('span', {}, `Cart, ${plural(t.count, 'item')}`), el('b', {}, money(t.total)));
  if (!cart.open) return;
  if (!t.lines.length) return cart.replaceChildren(closer(cart), el('h2', { id: 'cart-title' }, 'Your cart is empty'), el('button', { type: 'button', class: 'pill solid', onclick: () => cart.close() }, 'Keep shopping'));
  const coupon = (key, text) => el('label', { class: 'coupon' }, el('input', { type: 'checkbox', id: `c-${key}`, checked: store.coupons[key], onchange: (e) => { store.coupons[key] = e.target.checked; keep(); drawCart(); $(`#c-${key}`).focus(); } }), text);
  cart.replaceChildren(closer(cart), el('h2', { id: 'cart-title', tabindex: '-1' }, 'Your cart'),
    el('ul', { class: 'lines' }, t.lines.map((l) => el('li', { 'data-line': l.id }, picture(l.item), el('div', {}, el('b', {}, l.item.name), el('span', {}, money(priceOf(l.item) * l.count))), stepper(l.count, l.item.stock, l.item.name, (next, side) => {
      setCount(store, l.id, next); keep(); draw(); const buttons = cart.querySelectorAll(`[data-line="${l.id}"] .stepper button`); (buttons[side]?.disabled ? buttons[1 - side] : buttons[side] ?? $('#cart-title') ?? cart.querySelector('button')).focus();
    })))),
    el('fieldset', { class: 'coupons' }, el('legend', {}, 'Coupons'), coupon('five', '5% off'), coupon('ten', '10% off')),
    el('dl', { class: 'sums' }, t.saved > 0 && el('div', {}, el('dt', {}, 'You save'), el('dd', {}, money(t.saved))), el('div', { class: 'big' }, el('dt', {}, 'Total'), el('dd', {}, money(t.total)))),
    el('button', { type: 'button', class: 'pill solid wide', onclick: place }, 'Place order'), el('p', { class: 'quiet' }, 'This is a demo. Nothing is charged or shipped.'));
}
$('#basket').onclick = () => { cart.showModal(); drawCart(); };
function place() {
  const o = checkout(store); if (!o) return; keep(); draw();
  cart.replaceChildren(closer(cart), el('div', { class: 'thanks' }, el('span', { class: 'tick' }, icon('M5 12.500 10 17.500 19.500 7')), el('h2', { id: 'cart-title', tabindex: '-1' }, 'Thank you for shopping at Nozama!'), el('p', {}, `Order ${o.number}: ${o.lines.map((l) => `${l.count} × ${l.name}`).join(', ')}`), el('p', {}, `You paid ${money(o.paid)}. ${o.profit >= 0 ? `The seller made ${money(o.profit)}.` : `The seller lost ${money(-o.profit)}.`}`),
    el('button', { type: 'button', class: 'pill solid', onclick: () => { cart.close(); side('sell'); } }, 'See the seller’s side'), el('button', { type: 'button', class: 'pill', onclick: () => cart.close() }, 'Keep shopping')));
  $('#cart-title').focus();
}

/* Sell */
function drawSeller() {
  const box = $('#seller'); if (box.hidden) return;
  const profit = store.sales - store.costs, share = store.sales ? Math.max(0, Math.min(1, store.costs / store.sales)) : 0;
  const bar = el('div', { class: 'split', 'aria-hidden': 'true' }, el('i', {}), el('i', {})); bar.style.setProperty('--costs', share);
  box.replaceChildren(
    el('div', { class: 'card money' }, el('div', { class: 'big' }, el('span', {}, profit < 0 ? 'Loss' : 'Profit'), el('strong', {}, money(Math.abs(profit)))), el('div', {}, el('span', {}, 'Sales'), el('strong', {}, money(store.sales))), el('div', {}, el('span', {}, 'Costs'), el('strong', {}, money(store.costs))), bar),
    el('div', { class: 'card stock' }, el('div', { class: 'bar' }, el('h2', {}, 'Your listings'), el('button', { type: 'button', class: 'pill solid', onclick: () => edit() }, 'Add a product'), el('button', { type: 'button', class: 'pill', onclick: () => edit(null, true) }, 'Add a bundle')),
      store.items.length ? el('ul', { class: 'listings' }, store.items.map((i) => { const gain = priceOf(i) - costOf(i); return el('li', {}, picture(i), el('div', { class: 'what' }, el('b', {}, i.name), el('span', {}, `${i.stock} in stock`)), el('div', { class: 'sum' }, el('b', {}, money(priceOf(i))), el('span', {}, gain < 0 ? `loses ${money(-gain)} each` : `makes ${money(gain)} each`)), el('div', { class: 'acts' }, el('button', { type: 'button', class: 'pill', 'aria-label': `Edit ${i.name}`, 'data-edit': i.id, onclick: () => edit(i, isBundle(i)) }, 'Edit'), el('button', { type: 'button', class: 'pill', 'aria-label': `Delete ${i.name}`, onclick: () => { const undo = removeListing(store, i.id); keep(); draw(); toast(`Deleted ${i.name}`, 'Undo', () => { undo(); keep(); draw(); }); } }, 'Delete'))); })) : el('p', { class: 'quiet' }, 'Nothing for sale. Add a product to open the store again.')),
    el('div', { class: 'card stock' }, el('h2', {}, 'Orders'), store.orders.length ? el('ul', { class: 'orders' }, store.orders.map((o) => el('li', {}, el('b', {}, `Order ${o.number}`), el('span', {}, o.lines.map((l) => `${l.count} × ${l.name}`).join(', ')), el('span', { class: 'sum' }, `${money(o.paid)} paid${o.saved ? `, ${money(o.saved)} off` : ''}`)))) : el('p', { class: 'quiet' }, 'No orders yet. Switch to Shop and buy something.')));
}
function edit(i = null, bundle = false) {
  const kinds = Object.keys(KINDS), colors = Object.keys(COLORS), parts = bundle && choicesFor(store, i);
  const field = (id, label, value, more = {}) => el('div', { class: 'field' }, el('label', { for: `f-${id}` }, label), el(more.rows ? 'textarea' : 'input', { id: `f-${id}`, name: id, autocomplete: 'off', value: more.rows ? null : value, 'aria-describedby': `e-${id}`, ...more }, ...(more.rows ? [value] : [])), el('p', { class: 'wrong', id: `e-${id}` }));
  const worth = el('p', { class: 'worth', role: 'status' }), preview = el('div', { class: 'preview' }), holder = el('ul', { class: 'choices' });
  const picks = (name, legend, list, now, look) => el('fieldset', { class: `picks pick-${name}` }, el('legend', {}, legend), list.map((v) => el('label', {}, el('input', { type: 'radio', name, value: v, checked: v === now, 'aria-label': look === 'art' ? KINDS[v] : COLORS[v] }), look === 'art' ? drawing(v, '#7a5b44') : (() => { const dot = el('i', {}); dot.style.background = v; return dot; })())));
  const art = i?.art ?? kinds[0], color = i?.color ?? colors[0];
  const form = el('form', { novalidate: true }, el('h2', { id: 'panel-title' }, i ? `Edit ${i.name}` : bundle ? 'Add a bundle' : 'Add a product'),
    field('name', 'Name', i?.name ?? '', { maxlength: 60 }),
    bundle ? el('fieldset', { class: 'field' }, el('legend', {}, 'What’s inside'), holder, el('p', { class: 'wrong', id: 'e-parts' })) : el('div', { class: 'two' }, field('price', 'You sell it for ($)', i ? (i.price / 100).toFixed(2) : '', { inputmode: 'decimal' }), field('cost', 'It costs you ($)', i ? (i.cost / 100).toFixed(2) : '', { inputmode: 'decimal' })),
    worth, field('stock', 'How many you have', String(i?.stock ?? 1), { type: 'number', min: 1, max: 999, inputmode: 'numeric' }), field('about', 'Description', i?.about ?? '', { rows: 2, maxlength: 200 }),
    !bundle && el('div', { class: 'looks' }, preview, el('div', {}, picks('art', 'Picture', kinds, art, 'art'), picks('color', 'Color', colors.includes(color) ? colors : [color, ...colors], color))),
    el('div', { class: 'row-of' }, el('button', { class: 'pill solid' }, i ? 'Save changes' : 'Put it on sale'), el('button', { type: 'button', class: 'pill', onclick: () => panel.close() }, 'Cancel')));
  const values = () => ({ ...Object.fromEntries(new FormData(form)), ...(bundle && { parts }) });
  const refresh = () => {
    const v = values(), price = bundle ? priceOf({ parts }) : Number(v.price) * 100, cost = bundle ? costOf({ parts }) : Number(v.cost) * 100, known = bundle ? price > 0 : v.price && v.cost && Number.isFinite(price - cost);
    worth.textContent = known ? `${bundle ? `Sells for ${money(price)}. ` : ''}You ${price < cost ? 'lose' : 'make'} ${money(Math.abs(Math.round(price - cost)))} each time.` : '';
    if (!bundle) preview.replaceChildren(picture({ art: v.art, color: v.color }));
  };
  const drawParts = () => holder.replaceChildren(...parts.map((p, n) => el('li', {}, drawing(p.art, p.color), el('span', {}, p.name, el('small', {}, money(p.price))), stepper(p.count, 20, p.name, (next, s) => { p.count = next; drawParts(); refresh(); const b = holder.children[n].querySelectorAll('.stepper button'); (b[s].disabled ? b[1 - s] : b[s]).focus(); }))));
  if (bundle) drawParts();
  form.oninput = refresh;
  form.onsubmit = (e) => {
    e.preventDefault(); const { problems, item } = saveListing(store, values(), i?.id);
    form.querySelectorAll('.wrong').forEach((p) => { const id = p.id.slice(2); p.textContent = problems?.[id] ?? ''; form.elements[id]?.setAttribute?.('aria-invalid', !!problems?.[id]); });
    if (problems) return (form.elements[Object.keys(problems)[0]] ?? holder.querySelector('button:enabled'))?.focus();
    keep(); draw(); panel.close(); toast(i ? `Saved ${item.name}` : `${item.name} is on sale`); $(`[data-edit="${item.id}"]`)?.focus();
  };
  panel.replaceChildren(closer(panel), form); refresh(); panel.showModal(); form.elements.name.focus();
}

function draw() { drawGoods(); drawCart(); drawSeller(); }
function side(name) {
  const selling = name === 'sell'; $('#buyer').hidden = selling; $('#seller').hidden = !selling; $('#sell').setAttribute('aria-pressed', selling); $('#buy').setAttribute('aria-pressed', !selling); draw();
  const top = $('.sides').getBoundingClientRect().top; if (top < 80) scrollBy({ top: top - 100, behavior: moving() ? 'smooth' : 'auto' });
}
$('#buy').onclick = () => side('buy'); $('#sell').onclick = () => side('sell');
$('#reset').onclick = () => { const old = store; store = newStore(); keep(); draw(); toast('The store is back to how it started', 'Undo', () => { store = old; keep(); draw(); }); };
draw();

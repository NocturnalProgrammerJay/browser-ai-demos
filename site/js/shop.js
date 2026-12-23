// The store's rules, from the 2022 Java project. Money is kept in whole cents.
// One fix to the original: coupons come out of the seller's sales.
export const money = (cents) => `${cents < 0 ? '-' : ''}$${(Math.abs(cents) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const item = (id, name, art, color, cost, price, stock, about) => ({ id, name, art, color, cost, price, stock, about });
const part = (i, count) => ({ ref: i.id, name: i.name, art: i.art, color: i.color, cost: i.cost, price: i.price, count });

export function newStore() {
  const items = [
    item('000', 'T-Shirt', 'tee', '#e4572e', 1000, 1500, 7, 'It’s a T-shirt bro... calm down'),
    item('001', 'Headphones', 'headphones', '#4056a1', 4800, 7900, 6, 'Soft ear pads and all-day battery.'),
    item('002', 'Coffee Mug', 'mug', '#2a9d8f', 500, 1200, 14, 'Holds one large coffee, or two sensible ones.'),
    item('003', 'Backpack', 'backpack', '#c98a16', 3100, 5400, 5, 'Fits a laptop, a jacket and lunch.'),
    item('004', 'Desk Lamp', 'lamp', '#d1495b', 1900, 3400, 8, 'Bends to wherever you’re working.'),
    item('005', 'House Plant', 'plant', '#4f8a3c', 900, 2200, 3, 'Hard to kill. Water it on Sundays.'),
    item('006', 'Notebook', 'notebook', '#7b5ea7', 350, 900, 20, '120 dotted pages and a ribbon.'),
    item('007', 'Camera', 'camera', '#3d5a80', 10400, 14900, 2, 'Small enough for a coat pocket.'),
  ];
  const get = (id) => items.find((i) => i.id === id), bundle = (id, name, stock, about, parts) => ({ id, name, stock, about, parts });
  return {
    items: [...items, bundle('b000', 'Desk Set', 4, 'Everything for a new workspace.', [part(get('004'), 1), part(get('006'), 2), part(get('002'), 1)]), bundle('b001', 'Weekend Trip', 2, 'Pack once and go.', [part(get('003'), 1), part(get('007'), 1), part(get('000'), 2)])],
    cart: [], coupons: { five: false, ten: false }, sales: 47500, costs: 21100, orders: [], next: 8,
  };
}
export const isBundle = (i) => Array.isArray(i.parts);
export const priceOf = (i) => isBundle(i) ? i.parts.reduce((sum, p) => sum + p.price * p.count, 0) : i.price;
export const costOf = (i) => isBundle(i) ? i.parts.reduce((sum, p) => sum + p.cost * p.count, 0) : i.cost;
export const find = (store, id) => store.items.find((i) => i.id === id);
export const inCart = (store, id) => store.cart.find((l) => l.id === id)?.count ?? 0;

/** Changes how many are in the cart. Never more than the seller has. Returns the new count. */
export function setCount(store, id, count) {
  const i = find(store, id), n = i ? Math.max(0, Math.min(Math.floor(count) || 0, i.stock)) : 0, line = store.cart.find((l) => l.id === id);
  if (!n) store.cart = store.cart.filter((l) => l.id !== id); else if (line) line.count = n; else store.cart.push({ id, count: n });
  return n;
}
export function totals(store) {
  const lines = store.cart.map((l) => ({ ...l, item: find(store, l.id) })).filter((l) => l.item), full = lines.reduce((sum, l) => sum + priceOf(l.item) * l.count, 0);
  const total = Math.round(full * (store.coupons.five ? .95 : 1) * (store.coupons.ten ? .9 : 1)); // 5% and 10% stack, as in the original
  return { lines, full, total, saved: full - total, count: lines.reduce((sum, l) => sum + l.count, 0), cost: lines.reduce((sum, l) => sum + costOf(l.item) * l.count, 0) };
}
export function checkout(store) {
  const t = totals(store); if (!t.lines.length) return null;
  for (const l of t.lines) l.item.stock -= l.count;
  store.items = store.items.filter((i) => i.stock > 0); // Sold-out products leave the store
  store.sales += t.total; store.costs += t.cost;
  const order = { number: (store.orders[0]?.number ?? 0) + 1, lines: t.lines.map((l) => ({ name: l.item.name, count: l.count })), paid: t.total, saved: t.saved, profit: t.total - t.cost };
  store.orders = [order, ...store.orders].slice(0, 20); store.cart = []; store.coupons = { five: false, ten: false };
  return order;
}

const cents = (text) => { const t = String(text).trim().replace(/^\$/, '').replace(/,/g, ''); return /^\d{1,5}(\.\d{1,2})?$|^\.\d{1,2}$/.test(t) ? Math.round(Number(t) * 100) : NaN; };
/** Adds or updates a listing. Returns { problems } or { item }. */
export function saveListing(store, form, id) {
  const problems = {}, name = String(form.name ?? '').trim().slice(0, 60), about = String(form.about ?? '').trim().slice(0, 200), stock = Number(form.stock);
  if (!name) problems.name = 'Give it a name';
  if (!Number.isInteger(stock) || stock < 1 || stock > 999) problems.stock = 'Use a whole number from 1 to 999';
  let made;
  if (form.parts) {
    const parts = form.parts.filter((p) => p.count > 0);
    if (!parts.length) problems.parts = 'Choose at least one product';
    made = { name, about, stock, parts };
  } else {
    const price = cents(form.price), cost = cents(form.cost);
    if (!(price > 0)) problems.price = 'Use an amount like 15.00';
    if (!(cost >= 0)) problems.cost = 'Use an amount like 10.00';
    made = { name, about, stock, price, cost, art: form.art, color: form.color };
  }
  if (Object.keys(problems).length) return { problems };
  const old = id && find(store, id);
  if (old) { Object.assign(old, made); setCount(store, id, inCart(store, id)); return { item: old }; }
  const fresh = { id: `${form.parts ? 'b' : ''}${String(store.next++).padStart(3, '0')}`, ...made };
  store.items.unshift(fresh); return { item: fresh };
}
export function removeListing(store, id) {
  const at = store.items.findIndex((i) => i.id === id); if (at < 0) return () => {};
  const [gone] = store.items.splice(at, 1), had = inCart(store, id); store.cart = store.cart.filter((l) => l.id !== id);
  return () => { store.items.splice(at, 0, gone); setCount(store, id, had); };
}
export const choicesFor = (store, bundle) => {
  const parts = bundle?.parts ?? [], list = store.items.filter((i) => !isBundle(i)).map((i) => parts.find((p) => p.ref === i.id) ?? part(i, 0));
  return [...parts.filter((p) => !list.includes(p)), ...list].map((p) => ({ ...p }));
};

const NUMBERS = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, couple: 2, pair: 1 };
const plain = (t) => t.toLowerCase().replace(/\b(?:t|tee)[- ]?shirts?\b|\btees?\b/g, 'tshirt').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean).map((w) => w.length > 3 ? w.replace(/(?:(?<=ss|x|ch|sh)es|(?<!s)s)$/, '') : w);
const SKIP = new Set(['set', 'the', 'and', 'of', 'for', 'with', 'a', 'an']);
/** "two mugs and a lamp" → [{ item, count }]. Words it can't match come back in missed. */
export function readOrder(text, items) {
  const found = [], missed = [];
  for (const piece of text.split(/,|\.(?!\d)|&|\band\b|\bplus\b/i)) {
    const words = plain(piece); if (!words.length) continue;
    let best = null, top = 0;
    for (const i of items) {
      const name = plain(i.name), keys = name.filter((w) => !SKIP.has(w)), hits = keys.filter((w) => words.includes(w)).length;
      const score = hits + (hits === keys.length ? .5 : 0) + (name.every((w) => words.includes(w)) ? .25 : 0);
      if (hits && score > top) { best = i; top = score; }
    }
    const number = words.map((w) => NUMBERS[w] ?? (/^\d{1,3}$/.test(w) ? Number(w) : null)).filter((n) => n != null), count = number.length ? Math.max(...number) : 1;
    if (!best) { if (!words.every((w) => /^(?:please|thank|thanks|you|um|uh|okay|ok|that|it|all)$/.test(w))) missed.push(piece.trim()); } else if (count) { const same = found.find((f) => f.item === best); if (same) same.count += count; else found.push({ item: best, count }); }
  }
  return { found, missed };
}

/** Checks a saved store before using it. Anything odd means starting fresh. */
export function restore(text) {
  try {
    const s = JSON.parse(text), whole = (n) => Number.isInteger(n), good = (p) => typeof p.name === 'string' && whole(p.price) && whole(p.cost);
    const ok = whole(s.sales) && whole(s.costs) && whole(s.next) && Array.isArray(s.orders) && Array.isArray(s.cart) && s.items.every((i) => typeof i.id === 'string' && typeof i.name === 'string' && whole(i.stock) && (isBundle(i) ? i.parts.every((p) => good(p) && whole(p.count)) : good(i)));
    if (!ok) return null;
    s.coupons = { five: !!s.coupons?.five, ten: !!s.coupons?.ten }; for (const l of [...s.cart]) setCount(s, l.id, l.count);
    return s;
  } catch { return null; }
}

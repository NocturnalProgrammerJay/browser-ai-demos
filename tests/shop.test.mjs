import test from 'node:test';
import assert from 'node:assert/strict';
import { newStore, setCount, totals, checkout, saveListing, removeListing, restore, readOrder, priceOf, find, inCart, choicesFor, money } from '../site/js/shop.js';

test('starts with the original project’s figures', () => { const s = newStore(); assert.equal(money(s.sales - s.costs), '$264.00'); assert.equal(priceOf(find(s, '000')), 1500); });
test('the cart never holds more than the stock', () => { const s = newStore(); assert.equal(setCount(s, '000', 99), 7); assert.equal(setCount(s, '000', 0), 0); assert.equal(s.cart.length, 0); assert.equal(setCount(s, 'nope', 2), 0); });
test('both coupons stack', () => { const s = newStore(); setCount(s, '000', 2); s.coupons = { five: true, ten: true }; assert.equal(totals(s).total, 2565); });
test('an order with several products counts each one once', () => {
  const s = newStore(); setCount(s, '000', 2); setCount(s, '002', 1); setCount(s, 'b000', 1); const o = checkout(s);
  assert.equal(o.paid, 3000 + 1200 + 6400); assert.equal(s.sales, 47500 + o.paid); assert.equal(s.costs, 21100 + 2000 + 500 + 3100); assert.equal(o.profit, o.paid - 5600);
  assert.equal(find(s, '000').stock, 5); assert.equal(find(s, 'b000').stock, 3); assert.equal(s.cart.length, 0);
});
test('sold-out products leave the store, and an empty cart can’t be ordered', () => { const s = newStore(); setCount(s, '007', 2); checkout(s); assert.equal(find(s, '007'), undefined); assert.equal(checkout(s), null); });
test('listings are checked', () => {
  const s = newStore(), bad = saveListing(s, { name: ' ', price: '-4', cost: 'abc', stock: 1.5 });
  assert.deepEqual(Object.keys(bad.problems).sort(), ['cost', 'name', 'price', 'stock']); assert.equal(s.items.length, 10);
  assert.equal(saveListing(s, { name: 'Hat', price: '$1,200.5', cost: '0', stock: '3', art: 'tee', color: '#e4572e' }).item.price, 120050);
  assert.ok(saveListing(s, { name: 'Empty', stock: 1, parts: [] }).problems.parts);
});
test('lowering stock lowers the cart, and deleting can be undone', () => {
  const s = newStore(); setCount(s, '000', 6); saveListing(s, { name: 'T-Shirt', price: '15', cost: '10', stock: 4 }, '000'); assert.equal(inCart(s, '000'), 4);
  const undo = removeListing(s, '000'); assert.equal(find(s, '000'), undefined); assert.equal(inCart(s, '000'), 0); undo(); assert.equal(s.items[0].id, '000'); assert.equal(inCart(s, '000'), 4);
});
test('a bundle keeps its contents when a product is deleted', () => { const s = newStore(); removeListing(s, '004'); const list = choicesFor(s, find(s, 'b000')); assert.equal(list.find((p) => p.ref === '004').count, 1); assert.equal(priceOf(find(s, 'b000')), 6400); });
test('spoken orders', () => {
  const { items } = newStore(), read = (t) => { const r = readOrder(t, items); return r.found.map((f) => `${f.count} ${f.item.name}`).join(', ') + (r.missed.length ? ` | ${r.missed}` : ''); };
  assert.equal(read('Two mugs and a lamp.'), '2 Coffee Mug, 1 Desk Lamp');
  assert.equal(read('I want 3 T-shirts, please'), '3 T-Shirt');
  assert.equal(read('tee shirt and a desk set'), '1 T-Shirt, 1 Desk Set');
  assert.equal(read('the weekend trip bundle'), '1 Weekend Trip');
  assert.equal(read('a couple of notebooks & a spaceship'), '2 Notebook | a spaceship');
  assert.equal(read('a pair of headphones'), '1 Headphones');
  assert.equal(read('hello'), ' | hello');
});
test('a damaged saved store is ignored', () => { assert.equal(restore('{'), null); assert.equal(restore('{"items":[{}]}'), null); assert.equal(restore(null), null); const s = newStore(); s.cart = [{ id: '000', count: 500 }]; assert.equal(restore(JSON.stringify(s)).cart[0].count, 7); });

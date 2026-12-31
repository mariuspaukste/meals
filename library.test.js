// Checks how the library is split into items and put back. Run with: node library.test.js
const assert = require('assert');
const { itemsOf, changedIds, withItems } = require('./library.js');

const soup = { id: 'own-1', name: 'Суп', components: ['Лук'] };
const own = {
  meals: [soup], ideas: [{ time: 'midday', meals: ['own-1'] }],
  recipes: { porridge: { steps: ['Варить'], sources: [] } },
  stacks: { midday: ['own-1'] }, bought: ['лук'],
};
const items = itemsOf(own);
assert.deepStrictEqual(items, [
  { id: 'own-1', meal: soup, idea: own.ideas[0], recipe: null },
  { id: 'porridge', meal: null, idea: null, recipe: own.recipes.porridge },
], 'a built-in meal is shared by its recipe only');
assert(!JSON.stringify(items).includes('bought') && !JSON.stringify(items).includes('stacks'), 'stacks stay on the phone');

// Which meals have to be sent
assert.deepStrictEqual(changedIds(own, own), []);
assert.deepStrictEqual(changedIds(own, { ...own, stacks: {}, bought: [] }), [], 'stacks are never sent');
assert.deepStrictEqual(changedIds(own, { ...own, recipes: {} }), ['porridge']);
assert.deepStrictEqual(changedIds(own, { ...own, meals: [], ideas: [] }), ['own-1'], 'a deleted meal counts as changed');

// The shared library replaces the one on the phone, but unsent changes stay
assert.deepStrictEqual(itemsOf(withItems(own, items, [])), items);
const theirs = { id: 'own-9', meal: { ...soup, id: 'own-9' }, idea: { time: 'evening', meals: ['own-9'] }, recipe: null };
const pulled = withItems(own, [theirs], []);
assert.deepStrictEqual(itemsOf(pulled), [theirs], 'what others deleted is gone');
assert.deepStrictEqual(pulled.stacks, own.stacks, 'stacks are not touched');
assert.deepStrictEqual(itemsOf(withItems(own, [theirs], ['own-1'])).map(item => item.id), ['own-9', 'own-1'], 'my unsent meal stays');
assert.deepStrictEqual(itemsOf(withItems({ ...own, meals: [], ideas: [] }, items, ['own-1'])).map(item => item.id), ['porridge'], 'my unsent deletion stays');

console.log('All checks passed');

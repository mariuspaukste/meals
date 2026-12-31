// Checks the three stacks. Run with: node stacks.test.js
const assert = require('assert');
const { startStacks, nextStack, move, drop, toggle, keepKnown, shoppingList } = require('./stacks.js');

const stack = ['каша', 'омлет', 'блины', 'сырники'];

// Finished: to the bottom, out of the stack, or anywhere
assert.deepStrictEqual(move(stack, 0, 3), ['омлет', 'блины', 'сырники', 'каша'], 'top goes to the bottom');
assert.deepStrictEqual(move(stack, 0, 2), ['омлет', 'блины', 'каша', 'сырники'], 'top goes to the middle');
assert.deepStrictEqual(move(stack, 3, 0), ['сырники', 'каша', 'омлет', 'блины'], 'bottom goes to the top');
assert.deepStrictEqual(move(stack, 1, 99), ['каша', 'блины', 'сырники', 'омлет'], 'past the end is the end');
assert.deepStrictEqual(move(['каша'], 0, 1), ['каша']);
assert.deepStrictEqual(drop(stack, 0), ['омлет', 'блины', 'сырники']);

// A meal lies in a stack once: the first tap puts it at the bottom, the second takes it out
assert.deepStrictEqual(toggle(['каша'], 'омлет'), ['каша', 'омлет']);
assert.deepStrictEqual(toggle(['каша', 'омлет'], 'каша'), ['омлет']);
assert.deepStrictEqual(stack, ['каша', 'омлет', 'блины', 'сырники'], 'the old stack is not changed');

// Ideas saved before there were stacks go into the stack of their time
const stacks = startStacks([{ time: 'morning', meals: ['porridge', 'eggs'] }, { time: 'evening', meals: ['own-1'] }]);
assert.deepStrictEqual(stacks, { morning: ['porridge+eggs'], midday: [], evening: ['own-1'] });

// The app opens the next stack that is not empty
assert.strictEqual(nextStack(7, stacks), 'morning');
assert.strictEqual(nextStack(12, stacks), 'evening', 'the empty midday stack is skipped');
assert.strictEqual(nextStack(23, stacks), 'morning', 'late at night it is the next morning');
assert.strictEqual(nextStack(12, startStacks([])), 'midday', 'all empty: the time it is now');

// A deleted meal leaves every stack
assert.deepStrictEqual(keepKnown(stacks, ['porridge+eggs']), { morning: ['porridge+eggs'], midday: [], evening: [] });

// The shopping list: each component once, from all three stacks
const meals = [
  { id: 'a', name: 'Омлет', components: ['Яйца', 'Соль'] },
  { id: 'b', name: 'Блины', components: ['Мука', 'яйца'] },
  { id: 'c', name: 'Суп', components: ['Лук'] },
];
const ideas = [{ meals: ['a'] }, { meals: ['b'] }, { meals: ['c'] }];
assert.deepStrictEqual(shoppingList({ morning: ['a', 'a'], midday: [], evening: ['b'] }, ideas, meals), [
  { id: 'яйца', name: 'Яйца', meals: ['Омлет', 'Блины'] },
  { id: 'соль', name: 'Соль', meals: ['Омлет'] },
  { id: 'мука', name: 'Мука', meals: ['Блины'] },
], 'soup is only in the library, so no onion');

// Copies saved by an older version, unknown keys and missing stacks are cleaned
assert.deepStrictEqual(keepKnown({ morning: ['a', 'b', 'a', 'gone'] }, ['a', 'b']), { morning: ['a', 'b'], midday: [], evening: [] });

console.log('All checks passed');

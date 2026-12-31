// Checks the ideas and adding a meal. Run with: node meals.test.js
const assert = require('assert');
const { TIMES, MEALS, IDEAS, ideaKey, mealsOf, splitComponents, newMeal } = require('./meals.js');

// The built-in breakfast
assert.strictEqual(IDEAS.length, 1, 'porridge and eggs are one breakfast');
assert.deepStrictEqual(mealsOf(IDEAS[0]).map(meal => meal.name), ['Каша', 'Яйца']);
assert.strictEqual(ideaKey(IDEAS[0]), 'porridge+eggs');

for (const idea of IDEAS) {
  assert(TIMES.some(time => time.id === idea.time), `unknown time of day: ${idea.time}`);
  assert.strictEqual(mealsOf(idea).length, idea.meals.length, `an idea uses a meal that is not listed: ${idea.meals}`);
}

// Typed components: commas or lines, no empty ones, no doubles
assert.deepStrictEqual(splitComponents('гречка, грибы\n лук ,, \nЛук'), ['Гречка', 'Грибы', 'Лук']);
assert.deepStrictEqual(splitComponents('  \n '), []);

// Adding a meal gives the meal and an idea for its time of day
const added = newMeal('own-1', ' гречка с грибами ', 'evening', 'гречка, грибы');
assert.deepStrictEqual(added.meal, { id: 'own-1', name: 'Гречка с грибами', components: ['Гречка', 'Грибы'] });
assert.deepStrictEqual(added.idea, { time: 'evening', meals: ['own-1'] });
assert.deepStrictEqual(mealsOf(added.idea, [...MEALS, added.meal]), [added.meal]);
assert.strictEqual(newMeal('own-2', ' ', 'evening', 'гречка'), null, 'a meal needs a name');
assert.strictEqual(newMeal('own-2', 'Суп', 'evening', ' , '), null, 'a meal needs a component');

console.log('All checks passed');

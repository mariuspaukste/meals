// Checks the ideas, the suggested time of day and adding a meal. Run with: node meals.test.js
const assert = require('assert');
const { TIMES, MEALS, IDEAS, ideasFor, mealsOf, nextTime, splitComponents, newMeal } = require('./meals.js');

// Which time of day comes next
assert.deepStrictEqual(nextTime(7), { time: 'morning', day: 'today' }, 'breakfast is still ahead at 7');
assert.deepStrictEqual(nextTime(11), { time: 'morning', day: 'tomorrow' }, 'morning is over at 11');
assert.deepStrictEqual(nextTime(14), { time: 'morning', day: 'tomorrow' }, 'empty midday and evening are skipped');
assert.strictEqual(nextTime(9, []), null, 'no ideas, nothing to suggest');

// The built-in breakfast
const breakfasts = ideasFor('morning');
assert.strictEqual(breakfasts.length, 1, 'porridge and eggs are one breakfast');
assert.deepStrictEqual(mealsOf(breakfasts[0]).map(meal => meal.name), ['Каша', 'Яйца']);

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
assert.deepStrictEqual(nextTime(14, [...IDEAS, added.idea]), { time: 'evening', day: 'today' });
assert.strictEqual(newMeal('own-2', ' ', 'evening', 'гречка'), null, 'a meal needs a name');
assert.strictEqual(newMeal('own-2', 'Суп', 'evening', ' , '), null, 'a meal needs a component');

console.log('All checks passed');

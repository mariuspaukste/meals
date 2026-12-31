// Checks the ideas and which time of day is suggested. Run with: node meals.test.js
const assert = require('assert');
const { TIMES, IDEAS, ideasFor, mealsOf, nextTime } = require('./meals.js');

assert.deepStrictEqual(nextTime(7), { time: 'morning', day: 'today' }, 'breakfast is still ahead at 7');
assert.deepStrictEqual(nextTime(11), { time: 'morning', day: 'tomorrow' }, 'morning is over at 11');
assert.deepStrictEqual(nextTime(14), { time: 'morning', day: 'tomorrow' }, 'empty midday and evening are skipped');
assert.strictEqual(nextTime(9, []), null, 'no ideas, nothing to suggest');

const breakfasts = ideasFor('morning');
assert.strictEqual(breakfasts.length, 1, 'porridge and eggs are one breakfast');
assert.deepStrictEqual(mealsOf(breakfasts[0]).map(meal => meal.name), ['Porridge', 'Eggs']);

for (const idea of IDEAS) {
  assert(TIMES.some(time => time.id === idea.time), `unknown time of day: ${idea.time}`);
  assert(mealsOf(idea).every(Boolean), `an idea uses a meal that is not listed: ${idea.meals}`);
}

console.log('All checks passed');

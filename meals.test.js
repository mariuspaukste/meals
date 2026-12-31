// Checks which meal time is suggested. Run with: node meals.test.js
const assert = require('assert');
const { mealsFor, nextTime } = require('./meals.js');

assert.deepStrictEqual(nextTime(7), { time: 'morning', day: 'today' }, 'breakfast is still ahead at 7');
assert.deepStrictEqual(nextTime(11), { time: 'morning', day: 'tomorrow' }, 'morning is over at 11');
assert.deepStrictEqual(nextTime(14), { time: 'morning', day: 'tomorrow' }, 'empty midday and evening are skipped');
assert.strictEqual(nextTime(9, []), null, 'no meals, nothing to suggest');
assert.deepStrictEqual(mealsFor('morning').map(meal => meal.id), ['porridge', 'eggs']);

console.log('All checks passed');

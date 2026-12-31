// Checks the drawing made without any AI. Run with: node guess.test.js
const assert = require('assert');
const { guessLook } = require('./guess.js');
const { cleanLook, drawDish, SHAPES } = require('./drawings.js');

const item = (look, name) => look.items.find(one => one.name === name);

const buckwheat = guessLook('Гречка с грибами', ['Гречневая крупа', 'Грибы', 'Репчатый лук', 'Соль']);
assert.strictEqual(buckwheat.base.kind, 'grains');
assert.strictEqual(item(buckwheat, 'Грибы').shape, 'mushroom');
assert.strictEqual(item(buckwheat, 'Репчатый лук').shape, 'ring', 'the second word counts too');
assert.strictEqual(item(buckwheat, 'Соль').show, false);
assert.strictEqual(item(buckwheat, 'Гречневая крупа').show, false, 'it is the base');

const borscht = guessLook('Борщ', ['Свёкла', 'Картофель', 'Сметана', 'Вода']);
assert.deepStrictEqual([borscht.vessel, borscht.base.kind], ['bowl', 'liquid']);
assert.strictEqual(borscht.base.color, '#a81c3a', 'beetroot makes it red');
assert.strictEqual(item(borscht, 'Сметана').shape, 'blob');
assert.strictEqual(guessLook('Куриный суп', ['Курица', 'Морковь']).base.kind, 'liquid');

const cutlets = guessLook('Котлеты', ['Фарш', 'Помидоры']);
assert.deepStrictEqual([cutlets.vessel, cutlets.base.kind], ['plate', 'none']);
assert.strictEqual(guessLook('Салат', ['Солёные огурцы']).items[0].shape, 'ring', '"солёные" is not salt');
assert.strictEqual(guessLook('Плов', ['Рис', 'Перец чёрный']).items[1].show, false, 'black pepper is a spice');
assert.strictEqual(guessLook('Рагу', ['Перец']).items[0].show, true);

// Something is always drawn, also for unknown food and for nothing but salt
for (const names of [['Драконий хвост', 'Zzz'], ['Соль'], ['Вода', 'Мука']]) {
  const look = guessLook('Что-то', names);
  assert.deepStrictEqual(cleanLook(look, names), look, 'the guess passes the same check as AI looks');
  assert(look.items.some(one => one.show) || look.base.kind !== 'none', names.join());
  assert(look.items.every(one => SHAPES.includes(one.shape)));
  assert(!/NaN|undefined/.test(drawDish(look)));
}
assert.deepStrictEqual(guessLook('А', ['Zzz']), guessLook('А', ['Zzz']), 'always the same drawing');

console.log('All checks passed');

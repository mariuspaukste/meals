// Checks how recipe text becomes short steps. Run with: node recipes.test.js
const assert = require('assert');
const { ownSteps, shortSteps, parseRecipe } = require('./recipes.js');

// Own steps: one per line, typed numbers are dropped
assert.deepStrictEqual(ownSteps('1. Сварить гречку\n\n 2) Обжарить грибы \n10 минут на огне'),
  ['Сварить гречку', 'Обжарить грибы', '10 минут на огне']);

// Long text: one or two sentences in a step, even with no space after the dot
assert.deepStrictEqual(
  shortSteps('Посолить. Накрыть крышкой и жарить до готовности на слабом огне примерно десять минут.Добавить лук и всё перемешать.'),
  ['Посолить. Накрыть крышкой и жарить до готовности на слабом огне примерно десять минут.', 'Добавить лук и всё перемешать.']);
assert.deepStrictEqual(shortSteps('Взять 2 ст. ложки муки.'), ['Взять 2 ст. ложки муки.'], 'a shortened word does not end a step');

const text = `{{Рецепт\n| Порций = 2\n}}
== Ингредиенты ==
''Для теста'':
* мука \t2\tстакана
* [[Рецепт:Соль|соль]]<ref>книга</ref>

== Приготовление ==
Смешать '''муку''' с солью и постепенно добавить воду, чтобы тесто стало мягким.
# Поставить [[тесто]] в тепло.

== Примечания ==
* Это не шаг.`;
assert.deepStrictEqual(parseRecipe('Рецепт:Лепёшки', text), {
  title: 'Лепёшки',
  link: 'https://ru.wikibooks.org/wiki/' + encodeURIComponent('Рецепт:Лепёшки'),
  components: ['мука 2 стакана', 'соль'],
  steps: ['Смешать муку с солью и постепенно добавить воду, чтобы тесто стало мягким.', 'Поставить тесто в тепло.'],
});
assert.strictEqual(parseRecipe('Рецепт:Борщ', '== История ==\nСтарый суп.'), null, 'pages without steps are skipped');

// Real pages name and nest their headings in different ways
const parts = (needs, cook) => parseRecipe('Рецепт:Чир', `${needs}\n* мука\n* соль;\n\n${cook}\n# Всыпать муку в молоко.\n# Посолить.\n== Ссылки ==\n* сайт`);
for (const [needs, cook] of [
  ['==Список продуктов==', '==Приготовление=='],
  ['== Чир 1 ==\n=== Состав ===', '=== Приготовление ==='],
  ['=== Ингредиенты: ===', '=== Приготовление: ==='],
  ["== Приготовление ==\n'''Ингредиенты на две порции:'''", "'''Время приготовления:''' 25 минут.\n\n'''<i>Способ приготовления </i>:'''\n\nПравила такие:"],
]) {
  const recipe = parts(needs, cook);
  assert(recipe, `not read: ${needs}`);
  assert.deepStrictEqual(recipe.components, ['мука', 'соль'], needs);
  assert.deepStrictEqual(recipe.steps, ['Всыпать муку в молоко.', 'Посолить.'], needs);
}

console.log('All checks passed');

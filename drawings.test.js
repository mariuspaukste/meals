// Checks how the AI's description becomes a safe drawing. Run with: node drawings.test.js
const assert = require('assert');
const { SHAPES, readLook, cleanLook, drawDish, drawIcon } = require('./drawings.js');

const names = ['Гречка', 'Грибы', 'Соль'];
const answer = `Вот описание: \`\`\`json
{"vessel":"bowl","base":{"kind":"grains","color":"#8a5a34"},"items":[
{"name":"гречка","shape":"grain","color":"#8a5a34","show":false},
{"name":"Грибы","shape":"mushroom","color":"#C9A27A","show":true}]}
\`\`\``;
const look = readLook(answer, names);
assert.deepStrictEqual(look.base, { kind: 'grains', color: '#8a5a34' });
assert.deepStrictEqual(look.items.map(item => item.name), names, 'every component has a drawing, in order');
assert.strictEqual(look.items[1].shape, 'mushroom');
assert.strictEqual(look.items[1].color, '#c9a27a');
assert(SHAPES.includes(look.items[2].shape) && look.items[2].show === false, 'a forgotten component gets a plain one');
assert.strictEqual(readLook('Не знаю', names), null);
assert.strictEqual(readLook('{"vessel": broken}', names), null);

// Drawings of others come from the shared library, so nothing in them is trusted
const bad = '"/><script>alert(1)</script>';
const cleaned = cleanLook({ vessel: bad, base: { kind: bad, color: bad }, items: [{ name: bad, shape: bad, color: bad, show: bad }] }, [bad]);
const drawn = drawDish(cleaned) + drawIcon(cleaned.items[0]);
assert(!drawn.includes('script') && !drawn.includes('alert'), 'only known shapes and colours reach the page');
assert.doesNotThrow(() => cleanLook(null, names));
assert.doesNotThrow(() => cleanLook({ items: 'x', base: 5 }, names));

// Every shape can be drawn, and the same look always gives the same drawing
for (const shape of SHAPES) {
  const icon = drawIcon({ name: 'x', shape, color: '#aa3300' });
  assert(icon.length > 60 && !/NaN|undefined/.test(icon), shape);
}
assert(!/NaN|undefined/.test(drawDish(look)));
assert.strictEqual(drawDish(look), drawDish(look));

// The AI sometimes puts the base on top of itself
const twice = cleanLook({ ...look, items: [{ name: 'Гречка', shape: 'grain', color: '#8a5a34', show: true }] }, ['Гречка']);
assert.strictEqual(twice.items[0].show, false, 'grain on grain is not drawn twice');

console.log('All checks passed');

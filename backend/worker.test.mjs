// Checks the backend with a real SQLite database and a pretend AI. Run with: node backend/worker.test.mjs
import assert from 'node:assert';
import { DatabaseSync } from 'node:sqlite';
import worker from './worker.js';

const KEY = 'k'.repeat(43);

function fakeEnv(key = KEY) {
  const database = new DatabaseSync(':memory:');
  const statement = (sql, values = []) => ({
    bind: (...bound) => statement(sql, bound),
    run: async () => ({ meta: { changes: Number(database.prepare(sql).run(...values).changes) } }),
    all: async () => ({ results: database.prepare(sql).all(...values) }),
    first: async () => database.prepare(sql).get(...values) ?? null,
  });
  const asked = [];
  const env = {
    SECRET_KEY: key, DB: { prepare: sql => statement(sql) }, asked,
    AI: { run: async (model, input) => {
      if (env.broken) throw new Error('daily limit used');
      asked.push({ model, input });
      if (model.includes('flux')) return { image: Buffer.from('picture' + asked.length).toString('base64') };
      return { choices: [{ message: { content: env.says } }] };
    } },
  };
  return env;
}

const call = (env, method, path, body, key = KEY) => worker.fetch(new Request('https://meals.test' + path, {
  method, body: body && JSON.stringify(body),
  headers: { Origin: 'https://mariuspaukste.github.io', ...(key && { Authorization: 'Bearer ' + key }) },
}), env);

// Only the key opens the backend
let env = fakeEnv();
for (const key of ['', 'wrong', KEY + 'k', KEY.slice(1)]) {
  assert.strictEqual((await call(env, 'GET', '/library', null, key)).status, 401, `opened with "${key}"`);
}
assert.strictEqual((await call(env, 'POST', '/picture', { key: 'a', text: 'a', style: 'a' }, '')).status, 401);
assert.strictEqual(env.asked.length, 0, 'no AI is used without the key');
assert.strictEqual((await call(fakeEnv(''), 'GET', '/library', null, '')).status, 500, 'no key set: closed, not open');
assert.strictEqual((await call(fakeEnv('short'), 'GET', '/library', null, 'short')).status, 500, 'a weak key is refused');

// The browser may ask first which requests are allowed
const before = await call(env, 'OPTIONS', '/library', null, '');
assert.strictEqual(before.status, 204);
assert.strictEqual(before.headers.get('Access-Control-Allow-Origin'), 'https://mariuspaukste.github.io');

// The library: every meal is kept on its own, so two people can change different meals
const soup = { id: 'own-1', meal: { id: 'own-1', name: 'Суп', components: ['Лук'] }, idea: null, recipe: null };
const list = async () => (await (await call(env, 'GET', '/library')).json()).items;
assert.deepStrictEqual(await list(), []);
assert.strictEqual((await call(env, 'PUT', '/library/own-1', soup)).status, 200);
assert.strictEqual((await call(env, 'PUT', '/library/own-2', { ...soup, id: 'own-2' })).status, 200);
const better = { ...soup, recipe: { steps: ['Варить'], sources: [] } };
await call(env, 'PUT', '/library/own-1', better);
assert.deepStrictEqual(await list(), [better, { ...soup, id: 'own-2' }], 'the order stays when a meal changes');
assert.strictEqual((await call(env, 'DELETE', '/library/own-2')).status, 200);
assert.strictEqual((await call(env, 'DELETE', '/library/own-2')).status, 200, 'deleting twice is fine');
assert.deepStrictEqual(await list(), [better]);
assert.strictEqual((await call(env, 'PUT', '/library/own-1', { ...soup, id: 'other' })).status, 400, 'the ids must agree');
assert.strictEqual((await call(env, 'PUT', '/library/own-1', { ...soup, meal: 'x'.repeat(60000) })).status, 413);
assert.strictEqual((await call(env, 'PUT', '/library/own-1', soup, '')).status, 401);

// Pictures: drawn once, then taken from the database, and drawn again on request
const wish = { key: 'component:грибы', text: 'Грибы', style: 'food photo' };
const first = await call(env, 'POST', '/picture', wish);
const bytes = await first.text();
assert.strictEqual(atob(bytes).slice(0, 7), 'picture', 'sent as base64: decoding here would take too long for the free plan');
const drawn = env.asked.length;
assert.strictEqual(await (await call(env, 'POST', '/picture', wish)).text(), bytes);
assert.strictEqual(env.asked.length, drawn, 'the second time no AI is used');
assert.notStrictEqual(await (await call(env, 'POST', '/picture', { ...wish, redo: true })).text(), bytes);

// A recipe comes back as two clean lists, however the AI marks them
const recipe = async () => call(env, 'POST', '/recipe', { name: 'Гречка' });
const clean = { components: ['Гречка', 'Лук'], steps: ['Промыть гречку', 'Варить 15 минут'] };
for (const says of [
  'ПРОДУКТЫ:\nГречка\nЛук\nШАГИ:\nПромыть гречку\nВарить 15 минут',
  '**Продукты:**\n- Гречка\n- Лук\n\n**Шаги:**\n1. Промыть гречку\n2) Варить 15 минут\n',
]) {
  env.says = says;
  assert.deepStrictEqual(await (await recipe()).json(), clean);
}
assert(!JSON.stringify(env.asked.at(-1).input).includes('undefined'));
env.says = 'Не знаю такого блюда.';
assert.strictEqual((await recipe()).status, 502, 'no lists, no recipe');
assert.strictEqual((await call(env, 'POST', '/recipe', { name: '' })).status, 400);
env.broken = true;
const failed = await call(env, 'POST', '/picture', { ...wish, key: 'component:лук' });
assert.strictEqual(failed.status, 502);
assert.deepStrictEqual(await failed.json(), { error: 'daily limit used' }, 'the reason is passed on');
assert.strictEqual((await call(env, 'GET', '/nothing')).status, 404);
console.log('All checks passed');

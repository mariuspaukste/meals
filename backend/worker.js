// The backend: keeps one library of meals for everyone who has the key, and asks the AI for recipes and looks.
// Runs on Cloudflare Workers with D1 (database) and Workers AI. Set up: see README.md.
// Every request needs the secret key. Without a long key set, the backend stays closed.

const APP = 'https://mariuspaukste.github.io';
const TEXT_MODEL = '@cf/zai-org/glm-4.7-flash';
const VERSION = 5;
const SHORTEST_KEY = 32;
const LONGEST_ITEM = 50_000; // letters in one meal with its recipe

const HEADERS = {
  'Access-Control-Allow-Origin': APP,
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Allow-Methods': 'GET, PUT, POST, DELETE',
  'Access-Control-Max-Age': '86400',
  'Cache-Control': 'no-store',
};

const json = (body, status = 200) => Response.json(body, { status, headers: HEADERS });
const problem = (status, text) => json({ error: text }, status);

export default {
  async fetch(request, env) {
    // Open to all, to see which version runs. It tells nothing else.
    if (new URL(request.url).pathname === '/version') return json({ version: VERSION });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: HEADERS });
    if ((env.SECRET_KEY || '').length < SHORTEST_KEY) return problem(500, 'SECRET_KEY is missing or too short');
    if (!await hasKey(request, env.SECRET_KEY)) return problem(401, 'wrong key');
    try {
      await makeTables(env.DB);
      const { pathname } = new URL(request.url);
      const id = pathname.match(/^\/library\/([\w-]{1,80})$/)?.[1];
      if (id && request.method === 'PUT') return await saveItem(id, await request.json(), env);
      if (id && request.method === 'DELETE') return await deleteItem(id, env);
      switch (`${request.method} ${pathname}`) {
        case 'GET /library': return await readLibrary(env);
        case 'POST /write': return await answerRules(await request.json(), env);
        case 'POST /recipe': return await recipe(await request.json(), env);
        default: return problem(404, 'not found');
      }
    } catch (error) {
      console.error(error);
      return problem(502, String(error.message || error).slice(0, 300));
    }
  },
};

// Compares digests, which take the same time whether the key is almost right or all wrong.
async function hasKey(request, key) {
  const given = (request.headers.get('Authorization') || '').replace(/^Bearer /, '');
  const digest = async text => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
  const [a, b] = await Promise.all([digest(given), digest(key)]);
  return a.reduce((difference, byte, i) => difference | (byte ^ b[i]), 0) === 0;
}

const tablesMade = new WeakSet();
async function makeTables(db) {
  if (tablesMade.has(db)) return;
  await db.prepare('CREATE TABLE IF NOT EXISTS library (id TEXT PRIMARY KEY, item TEXT NOT NULL)').run();
  tablesMade.add(db);
}

async function readLibrary(env) {
  const { results } = await env.DB.prepare('SELECT item FROM library ORDER BY rowid').all();
  return json({ items: results.map(row => JSON.parse(row.item)) });
}

// When two people change the same meal, the later change stays.
async function saveItem(id, item, env) {
  if (item?.id !== id) return problem(400, 'the ids must agree');
  const text = JSON.stringify(item);
  if (text.length > LONGEST_ITEM) return problem(413, 'too long');
  await env.DB.prepare('INSERT INTO library (id, item) VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET item = excluded.item').bind(id, text).run();
  return json({ saved: id });
}

async function deleteItem(id, env) {
  await env.DB.prepare('DELETE FROM library WHERE id = ?').bind(id).run();
  return json({ deleted: id });
}

const isText = (value, most) => typeof value === 'string' && value.trim() !== '' && value.length <= most;

// Any rules may be sent, because only people with the key get here. The app uses it for looks.
async function answerRules({ rules, text }, env) {
  if (!isText(rules, 6000) || !isText(text, 2000)) return problem(400, 'rules and text are needed');
  return json({ text: await write(env, rules, text) });
}

const RECIPE_RULES = `Ты пишешь простые домашние рецепты на русском языке.
Продукты: от 2 до 10, каждый с новой строки, только название, без количества.
Шаги: от 3 до 8, каждый с новой строки, одно простое действие, не больше 15 слов.
Указывай время и огонь. Для мяса, птицы, рыбы и яиц напиши, как понять, что они готовы.
Если даны продукты или шаги автора, сохрани их и дополни. Все продукты из шагов должны быть в списке.
Ответь точно так, без вступления и номеров:
ПРОДУКТЫ:
...
ШАГИ:
...`;

async function recipe({ name, components, steps }, env) {
  if (!isText(name, 200)) return problem(400, 'name is needed');
  const given = list => (Array.isArray(list) && list.length ? list.join('; ') : 'нет');
  const about = `Блюдо: ${name}\nПродукты автора: ${given(components)}\nШаги автора: ${given(steps)}`;
  const answer = await write(env, RECIPE_RULES, about.slice(0, 6000));
  const [, productsText, stepsText] = answer.match(/ПРОДУКТЫ[^\n]*\n([\s\S]*?)\n[^\n\p{L}]*ШАГИ[^\n]*\n([\s\S]*)/iu) || [];
  if (!productsText || !stepsText) return problem(502, 'no recipe');
  return json({ components: cleanLines(productsText).slice(0, 15), steps: cleanLines(stepsText).slice(0, 12) });
}

const cleanLines = text => text.split('\n')
  .map(line => line.replace(/\*\*/g, '').replace(/^[\s*•-]*(\d+[.)])?\s*/, '').trim()).filter(Boolean);

async function write(env, rules, text) {
  const answer = await env.AI.run(TEXT_MODEL, {
    messages: [{ role: 'system', content: rules }, { role: 'user', content: text }],
    max_completion_tokens: 2000,
    chat_template_kwargs: { enable_thinking: false },
  });
  return (answer.choices?.[0]?.message?.content ?? answer.response ?? '').trim();
}

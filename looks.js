// Asks an AI how each meal looks, one meal at a time. drawings.js does the drawing.
// With a backend its AI answers. Without one the free Pollinations text service does.

async function askLook({ name, components }) {
  const text = `Meal: ${name}\nComponents: ${components.join('; ')}`;
  let answer;
  if (connected()) {
    answer = (await (await ask('POST', '/write', { rules: LOOK_RULES, text })).json()).text;
  } else {
    const reply = await fetch('https://text.pollinations.ai/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: [{ role: 'system', content: LOOK_RULES }, { role: 'user', content: text }] }),
    });
    if (!reply.ok) throw new Error('код ' + reply.status);
    answer = await reply.text();
  }
  const look = readLook(answer, components);
  if (!look) throw new Error('ИИ ответил непонятно');
  return look;
}

// Finds looks for meals that have none. keep(meal, look) saves one.
// tell(state, left, why) reports 'drawing', 'done' or 'failed'.
let looking = false;
async function findLooks(getMeals, keep, tell) {
  if (looking) return; // the running one takes new meals too
  looking = true;
  const failed = new Set();
  let why = '';
  const missing = () => getMeals().filter(meal => !meal.look && !failed.has(meal.id));
  for (let left = missing(); left.length; left = missing()) {
    tell('drawing', left.length);
    try {
      keep(left[0], await askLook(left[0]));
    } catch (error) {
      failed.add(left[0].id);
      why = error.message;
    }
  }
  looking = false;
  tell(failed.size ? 'failed' : 'done', 0, why);
}

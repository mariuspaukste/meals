// Makes pictures of meals and components, one at a time, and keeps them in store.js.
// Uses the free Pollinations service: no key, but only one picture every 45 seconds.
// With a backend, its AI draws instead, with no waiting. Finished pictures are shared there.
// Trap: the picture model does not understand Russian, so names are translated first.

const WAIT_SECONDS = 45;

// The same component in two meals has the same key, so it is drawn once.
const mealKey = meal => 'meal:' + meal.name.toLowerCase();
const componentKey = name => 'component:' + name.toLowerCase();

function picturesNeeded(meal) {
  return [
    { key: mealKey(meal), text: `${meal.name} (${meal.components.join(', ')})`,
      style: 'a finished dish on one plate, seen from above, centered, plain dark red background, appetizing food photo' },
    ...meal.components.map(name => ({ key: componentKey(name), text: name,
      style: 'a single food ingredient, small pile, seen from above, centered, plain cream background, food photo' })),
  ];
}

async function toEnglish(text) {
  const ask = 'Translate this food to English, reply with the translation only: ' + text;
  const answer = await fetch('https://text.pollinations.ai/' + encodeURIComponent(ask));
  if (!answer.ok) return text;
  return (await answer.text()).trim().slice(0, 300) || text;
}

// Returns a picture, or null when the free limit says to wait.
const redrawn = new Set(); // keys to draw anew, not take from the backend
async function drawPicture({ key, text, style }) {
  if (connected()) {
    const answer = await ask('POST', '/picture', { key, text, style, redo: redrawn.has(key) });
    redrawn.delete(key);
    return answer.blob();
  }
  const prompt = `${await toEnglish(text)}, ${style}`;
  const seed = Math.floor(Math.random() * 1e6);
  const address = 'https://image.pollinations.ai/prompt/' + encodeURIComponent(prompt);
  const answer = await fetch(`${address}?width=512&height=512&seed=${seed}`);
  if (answer.status === 402 || answer.status === 429) return null;
  const picture = answer.ok && await answer.blob();
  if (!picture || !picture.type.startsWith('image/')) throw new Error('no picture');
  return picture;
}

const pause = seconds => new Promise(done => setTimeout(done, seconds * 1000));

// Draws what is missing. tell(state, left) reports 'drawing', 'done' or 'failed'.
let running = false;
let again = false;
async function drawMissing(getMeals, tell) {
  if (running) { again = true; return; }
  running = true;
  const failed = new Set();
  try {
    do {
      again = false;
      let missing = await findMissing(getMeals(), failed);
      while (missing.length) {
        tell('drawing', missing.length);
        const next = missing[0];
        try {
          const picture = await drawPicture(next);
          if (picture) await savePicture(next.key, picture);
        } catch {
          failed.add(next.key);
        }
        missing = await findMissing(getMeals(), failed);
        if (missing.length) {
          tell('drawing', missing.length);
          await pause(connected() ? 0 : WAIT_SECONDS);
        }
      }
    } while (again);
    tell(failed.size ? 'failed' : 'done', 0);
  } catch {
    tell('failed', 0);
  } finally {
    running = false;
  }
}

async function findMissing(meals, failed) {
  const missing = [];
  const seen = new Set(failed);
  for (const needed of meals.flatMap(picturesNeeded)) {
    if (seen.has(needed.key)) continue;
    seen.add(needed.key);
    if (!await loadPicture(needed.key)) missing.push(needed);
  }
  // Whole meals first: they matter most and take the longest wait.
  return missing.sort((a, b) => b.key.startsWith('meal:') - a.key.startsWith('meal:'));
}

// Three stacks, one for each time of day: what to cook next, in order and without dates.
// A stack is a list of idea keys, first one on top. Every function returns a new list.

// In the browser meals.js is loaded first. Tests load it here.
if (typeof module !== 'undefined') Object.assign(globalThis, require('./meals.js'));

function startStacks(ideas) {
  return Object.fromEntries(TIMES.map(time =>
    [time.id, ideas.filter(idea => idea.time === time.id).map(ideaKey)]));
}

// The stack to open: the next one today that has something, or the first one tomorrow.
function nextStack(hour, stacks) {
  const later = TIMES.filter(time => hour < time.until);
  const filled = [...later, ...TIMES].find(time => stacks[time.id].length);
  return (filled || later[0] || TIMES[0]).id;
}

function drop(stack, at) {
  return stack.filter((_, i) => i !== at);
}

function move(stack, from, to) {
  const rest = drop(stack, from);
  return [...rest.slice(0, to), stack[from], ...rest.slice(to)];
}

// Puts an idea at the bottom, or takes it out when it is there. So it lies in a stack only once.
function toggle(stack, key) {
  return stack.includes(key) ? stack.filter(one => one !== key) : [...stack, key];
}

// Removes ideas that no longer exist, and copies left by older versions.
function keepKnown(stacks, keys) {
  return Object.fromEntries(TIMES.map(time =>
    [time.id, [...new Set(stacks[time.id] || [])].filter(key => keys.includes(key))]));
}

// Every component the stacks need, once, with the meals that need it.
function shoppingList(stacks, ideas, meals) {
  const list = new Map();
  for (const key of TIMES.flatMap(time => stacks[time.id])) {
    for (const meal of mealsOf(ideas.find(idea => ideaKey(idea) === key), meals)) {
      for (const name of meal.components) {
        const id = name.toLowerCase();
        if (!list.has(id)) list.set(id, { id, name, meals: new Set() });
        list.get(id).meals.add(meal.name);
      }
    }
  }
  return [...list.values()].map(item => ({ ...item, meals: [...item.meals] }));
}

if (typeof module !== 'undefined') module.exports = { startStacks, nextStack, move, drop, toggle, keepKnown, shoppingList };

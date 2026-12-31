// Splits the library into items to share, one for each meal, and puts items back.
// An item is { id, meal, idea, recipe }. Built-in meals are shared only by their recipe.
// Trap: stacks and shopping ticks are personal. They must never get into an item.

function itemsOf(own) {
  const ids = new Set([...own.meals.map(meal => meal.id), ...Object.keys(own.recipes)]);
  return [...ids].map(id => ({
    id,
    meal: own.meals.find(meal => meal.id === id) || null,
    idea: own.ideas.find(idea => idea.meals[0] === id) || null,
    recipe: own.recipes[id] || null,
  }));
}

// Ids of the meals that were added, changed or deleted between two states.
function changedIds(before, after) {
  const texts = own => new Map(itemsOf(own).map(item => [item.id, JSON.stringify(item)]));
  const [old, now] = [texts(before), texts(after)];
  return [...new Set([...old.keys(), ...now.keys()])].filter(id => old.get(id) !== now.get(id));
}

// The phone's data with the shared items in it. Meals in unsent keep the phone's version.
function withItems(own, shared, unsent) {
  const mine = itemsOf(own).filter(item => unsent.includes(item.id));
  const items = [...shared.filter(item => !unsent.includes(item.id)), ...mine];
  return {
    ...own,
    meals: items.map(item => item.meal).filter(Boolean),
    ideas: items.map(item => item.idea).filter(Boolean),
    recipes: Object.fromEntries(items.filter(item => item.recipe).map(item => [item.id, item.recipe])),
  };
}

if (typeof module !== 'undefined') module.exports = { itemsOf, changedIds, withItems };

// The meals, the ideas that combine them, and the rules for showing and adding them.
// A meal is one thing you make. An idea is what you eat together at one time of day.
// Meals added in the app are kept on the phone in the same shape: see store.js.
// Trap: ideaKey is saved in the stacks, so never change the id of a meal.

const TIMES = [
  { id: 'morning', name: 'Утро', until: 11 },
  { id: 'midday', name: 'День', until: 16 },
  { id: 'evening', name: 'Вечер', until: 22 },
];

const MEALS = [
  { id: 'porridge', name: 'Каша',
    components: ['Овсянка', 'Молоко или вода', 'Орехи', 'Семечки', 'Гранат'] },
  { id: 'eggs', name: 'Яйца',
    components: ['Яйца', 'Сливочное или растительное масло', 'Соль'] },
];

const IDEAS = [
  { time: 'morning', meals: ['porridge', 'eggs'] },
];

// The name an idea has in a stack.
function ideaKey(idea) {
  return idea.meals.join('+');
}

// The full meals of an idea, in the order the idea lists them.
function mealsOf(idea, meals = MEALS) {
  return idea.meals.map(id => meals.find(meal => meal.id === id)).filter(Boolean);
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// 'гречка, грибы' or one per line. Empty ones and doubles are dropped.
function splitComponents(text) {
  const names = text.split(/[,\n]/).map(part => capitalize(part.trim())).filter(Boolean);
  return [...new Set(names)];
}

// A meal and the idea that shows it, or null when the name or components are missing.
function newMeal(id, name, time, componentsText) {
  const components = splitComponents(componentsText);
  if (!name.trim() || !components.length) return null;
  return {
    meal: { id, name: capitalize(name.trim()), components },
    idea: { time, meals: [id] },
  };
}

if (typeof module !== 'undefined') {
  module.exports = { TIMES, MEALS, IDEAS, ideaKey, mealsOf, splitComponents, newMeal };
}

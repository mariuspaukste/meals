// The meals, the ideas that combine them, and the rule for which ideas to show.
// A meal is one thing you make. An idea is what you eat together at one time of day.
// Trap: a time of day may have no ideas yet, so nextTime skips empty ones.

const TIMES = [
  { id: 'morning', name: 'Morning', until: 11 },
  { id: 'midday', name: 'Midday', until: 16 },
  { id: 'evening', name: 'Evening', until: 22 },
];

const MEALS = [
  { id: 'porridge', name: 'Porridge',
    components: ['Oats', 'Milk or water', 'Nuts', 'Seeds', 'Pomegranate'] },
  { id: 'eggs', name: 'Eggs',
    components: ['Eggs', 'Butter or oil', 'Salt'] },
];

const IDEAS = [
  { time: 'morning', meals: ['porridge', 'eggs'] },
];

function ideasFor(time, ideas = IDEAS) {
  return ideas.filter(idea => idea.time === time);
}

// The full meals of an idea, in the order the idea lists them.
function mealsOf(idea) {
  return idea.meals.map(id => MEALS.find(meal => meal.id === id));
}

// The next time of day that has an idea, and whether it is today or tomorrow.
function nextTime(hour, ideas = IDEAS) {
  const hasIdeas = time => ideasFor(time.id, ideas).length > 0;
  const today = TIMES.find(time => hour < time.until && hasIdeas(time));
  if (today) return { time: today.id, day: 'today' };
  const tomorrow = TIMES.find(hasIdeas);
  return tomorrow ? { time: tomorrow.id, day: 'tomorrow' } : null;
}

if (typeof module !== 'undefined') module.exports = { TIMES, MEALS, IDEAS, ideasFor, mealsOf, nextTime };

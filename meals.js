// The meal list, and the rule for which meals to show. Add a meal by adding an entry to MEALS.
// Trap: a time of day may have no meals yet, so nextTime skips empty ones.

const TIMES = [
  { id: 'morning', name: 'Morning', until: 11 },
  { id: 'midday', name: 'Midday', until: 16 },
  { id: 'evening', name: 'Evening', until: 22 },
];

const MEALS = [
  { id: 'porridge', name: 'Porridge', time: 'morning',
    components: ['Oats', 'Milk or water', 'Nuts', 'Seeds', 'Pomegranate'] },
  { id: 'eggs', name: 'Eggs', time: 'morning',
    components: ['Eggs', 'Butter or oil', 'Salt'] },
];

function mealsFor(time, meals = MEALS) {
  return meals.filter(meal => meal.time === time);
}

// The next time of day that has a meal, and whether it is today or tomorrow.
function nextTime(hour, meals = MEALS) {
  const hasMeals = time => mealsFor(time.id, meals).length > 0;
  const today = TIMES.find(time => hour < time.until && hasMeals(time));
  if (today) return { time: today.id, day: 'today' };
  const tomorrow = TIMES.find(hasMeals);
  return tomorrow ? { time: tomorrow.id, day: 'tomorrow' } : null;
}

if (typeof module !== 'undefined') module.exports = { TIMES, MEALS, mealsFor, nextTime };

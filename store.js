// Keeps the owner's meals, recipes, stacks and shopping ticks on this phone.
// Trap: Safari and the Home Screen app have separate storage, so they do not share meals.

const OWN_KEY = 'meals.own';

function loadOwn() {
  try {
    const own = JSON.parse(localStorage.getItem(OWN_KEY));
    if (own && Array.isArray(own.meals) && Array.isArray(own.ideas)) return { recipes: {}, bought: [], ...own };
  } catch {}
  return { meals: [], ideas: [], recipes: {}, bought: [] };
}

// Returns false when the phone refuses to save. Changed meals are marked to be sent.
let afterSave = () => {};
function saveOwn(own, fromBackend = false) {
  try {
    const changed = connected() && !fromBackend ? changedIds(loadOwn(), own) : [];
    localStorage.setItem(OWN_KEY, JSON.stringify(own));
    if (changed.length) {
      setUnsent([...unsent, ...changed]);
      afterSave();
    }
    return true;
  } catch {
    return false;
  }
}

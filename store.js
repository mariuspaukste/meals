// Keeps the owner's meals, recipes and all pictures on this phone.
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

function openPictures() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('meals', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('pictures');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function pictureStore(mode, action) {
  const db = await openPictures();
  return new Promise((resolve, reject) => {
    const change = db.transaction('pictures', mode);
    const request = action(change.objectStore('pictures'));
    change.oncomplete = () => { db.close(); resolve(request.result); };
    change.onerror = change.onabort = () => { db.close(); reject(change.error); };
  });
}

const loadPicture = key => pictureStore('readonly', store => store.get(key));
const savePicture = (key, blob) => pictureStore('readwrite', store => store.put(blob, key));
const deletePicture = key => pictureStore('readwrite', store => store.delete(key));

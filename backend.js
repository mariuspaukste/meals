// Connects to the backend: shares the library, and asks its AI for recipes and looks.
// Without an address and a key everything stays in this browser.
// The key is kept only in this browser and is sent only to the address the owner typed.

const BACKEND_KEY = 'meals.backend';
const UNSENT_KEY = 'meals.unsent'; // ids of meals changed here and not sent yet

const readSaved = (key, empty) => {
  try { return JSON.parse(localStorage.getItem(key)) || empty; } catch { return empty; }
};
let backend = readSaved(BACKEND_KEY, null);
let unsent = readSaved(UNSENT_KEY, []);

// Another tab may connect, disconnect or send meals.
addEventListener('storage', event => {
  if (event.key === BACKEND_KEY) backend = readSaved(BACKEND_KEY, null);
  if (event.key === UNSENT_KEY) unsent = readSaved(UNSENT_KEY, []);
});

const connected = () => Boolean(backend);

function setUnsent(ids) {
  unsent = [...new Set(ids)];
  localStorage.setItem(UNSENT_KEY, JSON.stringify(unsent));
}

function newSecretKey() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

async function ask(method, path, body, to = backend) {
  const answer = await fetch(to.address + path, {
    method,
    headers: { Authorization: 'Bearer ' + to.key, ...(body && { 'Content-Type': 'application/json' }) },
    body: body && JSON.stringify(body),
  });
  if (!answer.ok) {
    const { error } = await answer.json().catch(() => ({}));
    throw Object.assign(new Error(error || 'код ' + answer.status), { status: answer.status });
  }
  return answer;
}

// Checks the address and key, then marks the whole library on this phone to be sent.
async function connect(address, key, own) {
  const to = { address: 'https://' + address.trim().replace(/^https?:\/\//, '').replace(/\/+$/, ''), key: key.trim() };
  await ask('GET', '/library', undefined, to);
  localStorage.setItem(BACKEND_KEY, JSON.stringify(to));
  backend = to;
  setUnsent(itemsOf(own).map(item => item.id));
}

function disconnect() {
  localStorage.removeItem(BACKEND_KEY);
  backend = null;
  setUnsent([]);
}

// Sends unsent meals, then takes the shared library. Runs one at a time.
let syncing = null;
function syncLibrary(getOwn, take) {
  if (!connected()) return Promise.resolve();
  syncing = (syncing || Promise.resolve()).catch(() => {}).then(async () => {
    for (const id of [...unsent]) {
      const item = itemsOf(getOwn()).find(one => one.id === id);
      const sent = JSON.stringify(item);
      await (item ? ask('PUT', '/library/' + id, item) : ask('DELETE', '/library/' + id));
      const now = JSON.stringify(itemsOf(getOwn()).find(one => one.id === id));
      if (now === sent) setUnsent(unsent.filter(one => one !== id)); // else changed again meanwhile
    }
    const { items } = await (await ask('GET', '/library')).json();
    take(withItems(getOwn(), items, unsent));
  });
  return syncing;
}

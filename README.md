# Meals

Keeps three stacks of meals, for morning, midday and evening, and shows what the next one needs. The app is in Russian. You can add your own meals, and they are drawn for you. This is a prototype, made to find out what the app should be.

No build step. After changing a `.js` file, raise its `?v=` number in `index.html`, or phones keep the old file for a while:

- `index.html` is the screen.
- `meals.js` holds the meals and ideas, `MEALS` says what each meal needs, and `IDEAS` says which meals go together and when. Test it with `node meals.test.js`.
- `stacks.js` holds the rules for the stacks. Test it with `node stacks.test.js`.
- `library.js` splits the library into items to share. Test it with `node library.test.js`.
- `backend.js` connects to the backend.
- `store.js` keeps added meals, stacks and ticks on the phone.
- `recipes.js` finds recipes in the Russian Wikibooks and splits them into short steps. Test it with `node recipes.test.js`.
- `drawings.js` draws meals and components as SVG in one style, from a short description. Test it with `node drawings.test.js`.
- `guess.js` makes that description without any AI, from the names of the components. Teach it a food by adding a line. Test it with `node guess.test.js`.
- `looks.js` asks an AI for that description.
- `logo.svg` is the logo. The `icon-*.png` files are made from it, so redo them if it changes.

## Backend

Optional. Without it everything stays in the browser. With it, everyone who has the secret key shares one library, with AI for recipes and drawings. Stacks and the shopping list always stay in the browser.

`backend/worker.js` runs on Cloudflare Workers, with a D1 database and Workers AI. Test it with `node backend/worker.test.mjs`.

1. In the app open Библиотека, Сделать общей, and make a new key.
2. In Cloudflare open Workers & Pages, Create application, GitHub, choose this repo and deploy. Keep the name `meals`.
3. In the Worker's settings add a secret named `SECRET_KEY` with that key.
4. In the app type the Worker's address and the key.

Every push to `main` deploys it again. To see which version runs, open `/version` at the Worker's address. To take access away from everyone, change `SECRET_KEY`.

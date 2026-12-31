# Meals

Suggests the next meal for the time of day and lists what it needs. The app is in Russian. You can add your own meals, and pictures are made for them. This is a prototype, made to find out what the app should be.

No build step. After changing a `.js` file, raise its `?v=` number in `index.html`, or phones keep the old file for a while:

- `index.html` is the screen and the drawn dishes.
- `meals.js` holds the meals and ideas, and picks the next time of day. `MEALS` says what each meal needs, and `IDEAS` says which meals go together and when. Test it with `node meals.test.js`.
- `store.js` keeps added meals and pictures on the phone.
- `recipes.js` finds recipes in the Russian Wikibooks and splits them into short steps. Test it with `node recipes.test.js`.
- `pictures.js` makes pictures with the free Pollinations service, one every 45 seconds.
- `logo.svg` is the logo. The `icon-*.png` files are made from it, so redo them if it changes.

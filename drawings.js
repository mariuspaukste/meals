// Draws meals and components as SVG, all in one style.
// The AI only describes a meal (a "look"): bowl or plate, base, and a shape and colour for each component.
// Trap: looks also come from the shared library. Draw them only after cleanLook, which lets
// through nothing but known shapes and plain colours.

// Mixes a colour with black (below 0) or white (above 0).
function shade(color, by) {
  const target = by < 0 ? 0 : 255;
  return '#' + [1, 3, 5].map(at => {
    const part = parseInt(color.slice(at, at + 2), 16);
    return Math.round(part + (target - part) * Math.abs(by)).toString(16).padStart(2, '0');
  }).join('');
}

// Spreads small pieces evenly over a patch of the dish.
function scatter(count, cx, cy, radius, draw) {
  return Array.from({ length: count }, (_, i) => {
    const angle = i * 2.4;
    const r = radius * Math.sqrt((i + .5) / count);
    return draw((cx + r * Math.cos(angle)).toFixed(1), (cy + r * Math.sin(angle)).toFixed(1), i * 47 % 360);
  }).join('');
}

// How many pieces lie in one patch, and one piece around 0,0 in its colour, darker and lighter.
const PIECES = {
  ball: [16, (c, d, l) => `<circle r="9" fill="${c}"/><circle cx="-2.5" cy="-3" r="2.6" fill="${l}"/>`],
  leaf: [9, (c, d) => `<path d="M-15 0Q-4-12 15 0Q-4 12-15 0Z" fill="${c}"/><path d="M-10 0H9" stroke="${d}" stroke-width="2"/>`],
  seed: [30, c => `<ellipse rx="5" ry="2.8" fill="${c}"/>`],
  grain: [55, (c, d) => `<ellipse rx="4.6" ry="3.2" fill="${c}"/><ellipse rx="1.6" ry="1" fill="${d}"/>`],
  ring: [5, (c, d, l) => `<circle r="17" fill="${c}"/><circle r="13.5" fill="${l}"/><circle r="6" fill="none" stroke="${c}" stroke-width="2.5"/>`],
  cube: [9, (c, d, l) => `<rect x="-9" y="-9" width="18" height="18" rx="4" fill="${c}"/><path d="M-5-5H5" stroke="${l}" stroke-width="3" stroke-linecap="round"/>`],
  strip: [7, (c, d, l) => `<path d="M-17 3Q-6-9 2 1T17-3" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round"/><path d="M-13 0Q-6-7 0-1" fill="none" stroke="${l}" stroke-width="2" stroke-linecap="round"/>`],
  mushroom: [6, (c, d, l) => `<path d="M-5 0H5L6 14Q0 18-6 14Z" fill="${l}"/><path d="M-17 2Q-15-15 0-15T17 2Q0 8-17 2Z" fill="${c}"/><path d="M-9-7Q-5-11 0-11" fill="none" stroke="${l}" stroke-width="2.5" stroke-linecap="round"/>`],
  wedge: [6, (c, d, l) => `<path d="M-17-5H17A17 17 0 0 1-17-5Z" fill="${c}"/><path d="M-11-2H11A11 11 0 0 1-11-2Z" fill="${l}"/><circle cx="-4" cy="2" r="1.6" fill="${d}"/><circle cx="4" cy="2" r="1.6" fill="${d}"/>`],
  herb: [12, (c, d) => `<path d="M0 11V-3" stroke="${d}" stroke-width="2.4"/><circle cy="-7" r="5" fill="${c}"/><circle cx="-6" cy="-1" r="4.6" fill="${c}"/><circle cx="6" cy="-1" r="4.6" fill="${c}"/>`],
  patty: [3, (c, d, l) => `<ellipse cy="3" rx="27" ry="23" fill="${d}"/><ellipse rx="27" ry="22" fill="${c}"/><path d="M-13-7Q-4-14 7-11M-9 6Q2 11 13 4" fill="none" stroke="${l}" stroke-width="3" stroke-linecap="round"/>`],
  blob: [1, (c, d, l) => `<path d="M-30-6C-32-28-8-34 4-26C22-32 36-14 29 1C34 20 16 32 0 26C-18 33-34 14-30-6Z" fill="${c}"/><path d="M-16-8Q-10-19 3-17" fill="none" stroke="${l}" stroke-width="5" stroke-linecap="round"/>`],
  egg: [1, () => '<path d="M-34-4C-38-28-12-38 4-30C24-36 38-14 32 2C37 24 18 36 0 30C-20 37-36 16-34-4Z" fill="#ffffff"/><circle r="15" fill="#ffae00"/><ellipse cx="-5" cy="-6" rx="5" ry="3.4" fill="#ffe08a"/>'],
  drop: [4, (c, d, l) => `<path d="M0-17Q13 0 13 6A13 13 0 0 1-13 6Q-13 0 0-17Z" fill="${c}"/><path d="M-7 7Q-6 13 0 14" fill="none" stroke="${l}" stroke-width="3" stroke-linecap="round"/>`],
  pile: [1, (c, d, l) => `<path d="M-32 17Q-14 12-7-9Q0-23 8-8Q15 12 32 17Q0 26-32 17Z" fill="${c}"/><path d="M-6 4Q-2-9 2-12" fill="none" stroke="${l}" stroke-width="4" stroke-linecap="round"/><path d="M-32 17Q0 26 32 17" fill="none" stroke="${d}" stroke-width="3"/>`],
};
const SHAPES = Object.keys(PIECES);
const BASES = ['smooth', 'grains', 'liquid', 'none'];

// One patch of pieces. size makes the pieces bigger or smaller.
function patch({ shape, color }, cx, cy, radius, size = 1, share = 1) {
  const [count, piece] = PIECES[shape];
  const drawing = piece(color, shade(color, -.25), shade(color, .5));
  const amount = Math.max(1, Math.round(count * share));
  const tilt = turn => (amount === 1 || shape === 'mushroom' ? 0 : shape === 'strip' ? turn % 70 - 35 : turn);
  return scatter(amount, cx, cy, amount === 1 ? 0 : radius, (x, y, turn) =>
    `<g transform="translate(${x} ${y}) rotate(${tilt(turn)}) scale(${size})">${drawing}</g>`);
}

function drawBase({ kind, color }) {
  const [dark, light] = [shade(color, -.14), shade(color, .3)];
  if (kind === 'none') return '';
  const full = `<circle cx="150" cy="153" r="117" fill="${color}"/>`;
  if (kind === 'grains') {
    return full + scatter(170, 150, 153, 111, (x, y, turn) =>
      `<ellipse cx="${x}" cy="${y}" rx="5" ry="3.4" fill="${turn % 2 ? dark : light}" transform="rotate(${turn} ${x} ${y})"/>`);
  }
  if (kind === 'liquid') {
    return `${full}<circle cx="150" cy="153" r="104" fill="${shade(color, .1)}"/>`
      + scatter(12, 150, 153, 92, (x, y) => `<circle cx="${x}" cy="${y}" r="5" fill="none" stroke="${light}" stroke-width="2.5"/>`);
  }
  return `${full}<path d="M60 130q35-32 75-12t70-8M70 190q40 24 85 4t70 6" fill="none" stroke="${dark}" stroke-width="7" stroke-linecap="round"/>`;
}

const SHADOW = '<circle cx="156" cy="160" r="136" fill="#000" opacity=".22"/>';
const BOWL = `${SHADOW}<circle cx="150" cy="150" r="138" fill="#2f6f8f"/><circle cx="150" cy="150" r="124" fill="#22566f"/>`;
const PLATE = `${SHADOW}<circle cx="150" cy="150" r="138" fill="#2f6f8f"/><circle cx="150" cy="150" r="106" fill="#3f86a8"/>`;

// Expects a look from cleanLook. The first five visible components lie around the middle.
function drawDish(look) {
  const shown = look.items.filter(item => item.show).slice(0, 5);
  const away = [0, 0, 54, 60, 64, 68][shown.length];
  const radius = [0, 74, 44, 38, 34, 30][shown.length];
  const size = [0, 1.7, 1.25, 1.1, 1, .9][shown.length];
  const toppings = shown.map((item, i) => {
    const angle = -2.3 + i * 2 * Math.PI / shown.length;
    return patch(item, 150 + away * Math.cos(angle), 152 + away * Math.sin(angle), radius, size);
  });
  return (look.vessel === 'plate' ? PLATE : BOWL) + drawBase(look.base) + toppings.join('');
}

// One component on a light round, for a 100 by 100 picture.
function drawIcon(item) {
  const single = PIECES[item.shape][0] <= 4;
  const pieces = single ? patch(item, 50, 50, 0, 1.15, .01) : patch(item, 50, 50, 26, 1.05, .4);
  return `<circle cx="50" cy="50" r="50" fill="#f3e2c0"/>${pieces}`;
}

const PLAIN = { shape: 'pile', color: '#e9dcc3', show: false };
const isColor = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
const oneOf = (value, list) => (list.includes(value) ? value : list[0]);

// Keeps only what drawDish knows, with exactly one item for each component.
function cleanLook(look, names) {
  const given = Array.isArray(look?.items) ? look.items : [];
  const isBase = shape => shape === 'grain' && look?.base?.kind === 'grains';
  const items = names.map(name => {
    const item = given.find(one => String(one?.name).toLowerCase() === name.toLowerCase());
    if (!item) return { name, ...PLAIN };
    return {
      name,
      shape: SHAPES.includes(item.shape) ? item.shape : PLAIN.shape,
      color: isColor(item.color) ? item.color.toLowerCase() : PLAIN.color,
      show: item.show === true && !isBase(item.shape),
    };
  });
  return {
    vessel: oneOf(look?.vessel, ['bowl', 'plate']),
    base: { kind: oneOf(look?.base?.kind, BASES), color: isColor(look?.base?.color) ? look.base.color.toLowerCase() : '#f3e2c0' },
    items,
  };
}

// Finds the look in the AI's answer, or gives null.
function readLook(answer, names) {
  try {
    const look = JSON.parse(answer.slice(answer.indexOf('{'), answer.lastIndexOf('}') + 1));
    return Array.isArray(look.items) ? cleanLook(look, names) : null;
  } catch {
    return null;
  }
}

const LOOK_RULES = `You describe how a finished meal looks from above, for a simple drawing. Reply with JSON only:
{"vessel":"bowl","base":{"kind":"grains","color":"#8a5a34"},"items":[{"name":"...","shape":"...","color":"#rrggbb","show":true}]}
vessel: "bowl" for soup, porridge, grains, salad, pasta; "plate" for the rest.
base: what fills the vessel. kind "liquid" (soup), "grains" (rice, buckwheat), "smooth" (porridge, puree, sauce), "none" (separate pieces on a plate). color: its real cooked colour.
items: one for every component given, with the name copied exactly.
shape, choose the closest: ${SHAPES.join(', ')}.
ball: berries, peas, cherry tomatoes. leaf: nuts. seed: seeds. grain: rice, buckwheat, oats. ring: round slices of cucumber, onion, carrot, sausage. cube: cheese, potato, tofu. strip: meat, fish, pasta, cabbage, pepper. mushroom: mushrooms. wedge: lemon, tomato, apple. herb: greens. patty: cutlet, pancake, bread. blob: sour cream, whole potato, whole vegetable. egg: eggs. drop: water, milk, oil. pile: salt, sugar, flour, spices.
color: the real colour of the cooked component, clear and warm, different from the base.
show: true only if it can be seen as separate pieces on the finished meal. false for the base itself and for salt, water, oil, flour, spices.`;

// The two meals drawn by hand, which gave the style.
const DISHES = {
  porridge: () => `
    <circle cx="156" cy="160" r="136" fill="#000" opacity=".22"/>
    <circle cx="150" cy="150" r="138" fill="#2f6f8f"/><circle cx="150" cy="150" r="124" fill="#22566f"/>
    <circle cx="150" cy="153" r="117" fill="#f3e2c0"/>
    <path d="M60 130q35-32 75-12t70-8M70 190q40 24 85 4t70 6" fill="none" stroke="#dfc797" stroke-width="7" stroke-linecap="round"/>
    ${scatter(24, 108, 112, 46, (x, y) => `<circle cx="${x}" cy="${y}" r="8" fill="#c4163f"/><circle cx="${x - 2}" cy="${y - 3}" r="2.4" fill="#ff9db0"/>`)}
    ${scatter(9, 200, 132, 40, (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M-15 0Q-4-12 15 0Q-4 12-15 0Z" fill="#a5642c"/><path d="M-10 0H9" stroke="#7a441a" stroke-width="2"/></g>`)}
    ${scatter(38, 146, 214, 38, (x, y, a) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="2.8" fill="${a % 2 ? '#3b2a1c' : '#7d8f45'}" transform="rotate(${a} ${x} ${y})"/>`)}`,
  eggs: () => `
    <circle cx="156" cy="160" r="136" fill="#000" opacity=".22"/>
    <circle cx="150" cy="150" r="138" fill="#2f6f8f"/><circle cx="150" cy="150" r="106" fill="#3f86a8"/>
    <path d="M62 128c-8-42 34-66 66-52 34-8 58 22 46 52 8 36-24 54-52 44-32 10-58-14-60-44Z" fill="#fff"/>
    <path d="M132 206c-10-34 18-60 48-54 30-10 58 14 50 44 6 32-24 48-48 40-24 8-46-8-50-30Z" fill="#fffaf0"/>
    <circle cx="118" cy="124" r="27" fill="#ffae00"/><ellipse cx="109" cy="114" rx="9" ry="6" fill="#ffe08a"/>
    <circle cx="182" cy="196" r="25" fill="#ffae00"/><ellipse cx="174" cy="187" rx="8" ry="5" fill="#ffe08a"/>`,
};

if (typeof module !== 'undefined') module.exports = { SHAPES, LOOK_RULES, readLook, cleanLook, drawDish, drawIcon };

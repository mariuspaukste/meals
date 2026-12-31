// Draws a meal without any AI, from the words in its name and components.
// Used at once for every new meal, and kept when no AI answers.
// To teach it a food, add a line: beginnings of words, shape, colour, and 'hidden' if it is not seen on the plate.
// Trap: the first line that fits wins, so special cases stand above general ones.

if (typeof module !== 'undefined') Object.assign(globalThis, require('./drawings.js'));

const FOODS = [
  ['перец черн|перец молот|черный перец|молотый перец|душистый перец', 'pile', '#6b5648', 'hidden'],
  ['сливочное масло|масло слив', 'cube', '#f5d76e', 'hidden'],
  ['масл|уксус|соев', 'drop', '#e8b93a', 'hidden'],
  ['лимонный сок|сок', 'drop', '#f2c230', 'hidden'],
  ['вод|бульон', 'drop', '#9fd0e6', 'hidden'],
  ['молок|сливк|кефир', 'drop', '#ffffff', 'hidden'],
  ['соль|сахар|мук|крахмал|разрыхл|дрожж|сода|ванил', 'pile', '#ffffff', 'hidden'],
  ['спец|припр|паприк|куркум|кориц|тмин|карри|мускат', 'pile', '#c9772f', 'hidden'],
  ['мед', 'drop', '#e39a1f', 'hidden'],
  ['греч', 'grain', '#8a5a34'], ['рис', 'grain', '#fffdf6'], ['булгур|кускус|пшен|перлов|киноа|кукурузная круп', 'grain', '#e2b75a'],
  ['овсян|геркулес', 'grain', '#d9b981'], ['чечевиц', 'grain', '#b5622e'],
  ['гриб|шампин|лисич|вешен|опят', 'mushroom', '#c9966b'],
  ['зеленый лук|лук-порей', 'herb', '#6fa84a'], ['лук', 'ring', '#d9a9cf'], ['чеснок', 'leaf', '#cdb483'],
  ['морков', 'ring', '#ef7d22'], ['огур', 'ring', '#6fa84a'], ['кабач|цукин', 'ring', '#8fbf55'], ['баклаж', 'ring', '#6a3f7a'],
  ['свекл', 'cube', '#9a1c44'], ['карто|батат', 'cube', '#f0cf7a'], ['тыкв', 'cube', '#f0922b'],
  ['сыр|фет|брынз|моцарел|тофу', 'cube', '#fbe08a'], ['творог', 'blob', '#ffffff'], ['сметан|йогурт|майонез', 'blob', '#ffffff'],
  ['томатн|кетчуп|соус', 'blob', '#c8372a'], ['помидор|томат|черри', 'wedge', '#d8432f'],
  ['лимон|лайм', 'wedge', '#f2d230'], ['апельс|мандар', 'wedge', '#f39a2b'], ['яблок|груш', 'wedge', '#9cc24a'], ['авокад', 'wedge', '#7ba24a'],
  ['банан', 'ring', '#f3d66b'], ['перец|перц|паприк', 'strip', '#d8432f'], ['капуст|кимчи', 'strip', '#b9d58a'], ['броккол', 'herb', '#3f8a3a'],
  ['яйц|яич', 'egg', '#ffffff'],
  ['курин|куриц|индейк|цыпл', 'strip', '#d9a05a'], ['фарш|котлет|тефтел|биточ', 'patty', '#a05a34'],
  ['говяд|свин|баран|телят|мяс|печен', 'strip', '#8f4a2a'], ['ветчин|бекон|грудинк', 'strip', '#e08a8a'], ['колбас|сосис|сардел', 'ring', '#c96a5a'],
  ['лосос|семг|форел', 'strip', '#f08a5a'], ['рыб|треск|тунец|минтай|хек|сельд', 'strip', '#d8cdb8'], ['кревет|краб|мид|кальмар', 'strip', '#f2a07a'],
  ['макарон|спагет|паст|лапш|вермиш|фетуч', 'strip', '#f0cf6a'],
  ['хлеб|батон|лаваш|тост|булк', 'patty', '#c98a4a'], ['блин|олад|сырник', 'patty', '#e0a24f'],
  ['горох|горош', 'ball', '#7fb04a'], ['фасол|боб', 'ball', '#9a4432'], ['нут', 'ball', '#dcb56a'], ['кукуруз', 'ball', '#f3c93a'],
  ['гранат|клюкв|брусник|клубник|малин|вишн', 'ball', '#c4163f'], ['черник|голубик|смородин|виноград|изюм', 'ball', '#4a3a78'], ['олив|маслин', 'ball', '#5a5f3a'],
  ['орех|миндал|кешью|фундук|арахис', 'leaf', '#a5642c'], ['семеч|семен|кунжут|чиа|лен', 'seed', '#5c4a34'],
  ['укроп|петруш|зелен|кинз|базил|шпинат|салат|руккол|щавел|мят|лавр', 'herb', '#4f9a3d'],
  ['шоколад|какао', 'cube', '#5a3422'],
];
const SOUPS = 'суп|борщ|щи|уха|солянк|рассольник|окрошк|бульон|рамен|свекольник|харчо|похлеб';
const SMOOTH = 'каш|пюре|хумус|ризот|смузи|крем';
const UNKNOWN = [['cube', '#d9a05a'], ['ball', '#b9c25a'], ['strip', '#c9772f'], ['patty', '#c98a4a']];

const plainWords = text => ` ${text.toLowerCase().replace(/ё/g, 'е').replace(/[^а-яa-z-]+/g, ' ')}`;
const hasWord = (text, beginnings) => beginnings.split('|').some(start => plainWords(text).includes(' ' + start));

function guessItem(name) {
  // 'соленые огурцы' is about cucumbers, so describing words are left out.
  const about = plainWords(name).replace(/ (солен|маринован|сушен|вялен|молочн|рисов|мясн|медов)[а-я]*(?= [а-я])/g, '');
  const food = FOODS.find(([beginnings]) => hasWord(about, beginnings));
  if (food) return { name, shape: food[1], color: food[2], show: food[3] !== 'hidden' };
  const sum = [...name].reduce((total, letter) => total + letter.codePointAt(0), 0);
  const [shape, color] = UNKNOWN[sum % UNKNOWN.length];
  return { name, shape, color, show: true };
}

function guessBase(mealName, items) {
  const all = [mealName, ...items.map(item => item.name)].join(' ');
  if (hasWord(mealName, SOUPS)) {
    const color = hasWord(all, 'свекл|борщ') ? '#a81c3a' : hasWord(all, 'томат|помидор|харчо|солянк') ? '#d9622b' : hasWord(all, 'щавел|шпинат') ? '#8fa84a' : '#e3b04b';
    return { kind: 'liquid', color };
  }
  const grain = items.find(item => item.shape === 'grain');
  if (hasWord(mealName, SMOOTH)) return { kind: 'smooth', color: grain && !hasWord(grain.name, 'рис') ? grain.color : '#f3e2c0' };
  if (grain) return { kind: 'grains', color: grain.color };
  return { kind: 'none', color: '#ffffff' };
}

function guessLook(mealName, components) {
  const items = components.map(guessItem);
  const base = guessBase(mealName, items);
  if (base.kind !== 'none') items.forEach(item => { if (item.shape === 'grain') item.show = false; });
  if (base.kind === 'none' && !items.some(item => item.show)) base.kind = 'smooth', base.color = '#f3e2c0';
  return { vessel: base.kind === 'none' && !hasWord(mealName, 'салат') ? 'plate' : 'bowl', base, items };
}

if (typeof module !== 'undefined') module.exports = { guessLook };

// Finds recipes in the Russian Wikibooks cookbook and turns their text into short steps.
// The texts are free to use under CC BY-SA, which asks to name the source: keep the link with the steps.
// Trap: some pages have no steps, only history or old books. parseRecipe returns null for them.

const WIKIBOOKS = 'https://ru.wikibooks.org';
const SHORT_STEP = 50; // a step shorter than this is joined with the next sentence
const MOST_VARIANTS = 6;

function ownSteps(text) {
  return text.split('\n').map(line => line.replace(/^\s*\d+[.)]\s*/, '').trim()).filter(Boolean);
}

function shortSteps(paragraph) {
  const sentences = paragraph.replace(/([.!?])\s*(?=[А-ЯЁ])/g, '$1\n').split('\n');
  const steps = [];
  let step = '';
  for (const sentence of sentences) {
    step = step ? `${step} ${sentence.trim()}` : sentence.trim();
    if (step.length >= SHORT_STEP) {
      steps.push(step);
      step = '';
    }
  }
  if (step) steps.push(step);
  return steps;
}

// Leaves plain words: no notes, templates, links or bold marks.
function plainText(wikitext) {
  return wikitext
    .replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>|<[^>]+>/g, '')
    .replace(/\{\{[^{}]*\}\}/g, '')
    .replace(/\[\[(?:Файл|File|Изображение):[^\]]*\]\]/g, '')
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1')
    .replace(/'{2,}/g, '')
    .replace(/&nbsp;|[ \t]+/g, ' ');
}

const NEEDS = /^(Ингредиенты|Состав|Продукты|Список продуктов)/i;
const COOKING = /^(Приготовление|Способ приготовления)/i;

// Every line with its heading level: 2 for == a ==, 3 for === a ===, 5 for a bold line, 0 for text.
function readLines(wikitext) {
  return wikitext.replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>|<[^>]+>/g, '').split('\n').map(line => {
    const heading = line.match(/^(={2,4})\s*(.*?)\s*=+\s*$/);
    if (heading) return { level: heading[1].length, text: plainText(heading[2]).trim() };
    const bold = line.match(/^\s*'''([^']+)'''\s*:?\s*$/);
    if (bold) return { level: 5, text: bold[1].trim() };
    return { level: 0, text: plainText(line).trim() };
  });
}

// The lines under the first matching heading after start, up to a heading that is not below it.
function section(lines, name, start = 0) {
  const at = lines.findIndex((line, i) => i >= start && line.level && name.test(line.text));
  if (at < 0) return { at, texts: [] };
  const rest = lines.slice(at + 1);
  const end = rest.findIndex(line => line.level && line.level <= lines[at].level);
  const inside = end < 0 ? rest : rest.slice(0, end);
  return { at, texts: inside.filter(line => !line.level && line.text).map(line => line.text) };
}

function parseRecipe(title, wikitext) {
  const unmark = text => text.replace(/^[*#:;\s]+/, '').replace(/;$/, '');
  const lines = readLines(wikitext);
  const needs = section(lines, NEEDS);
  if (needs.at < 0) return null;
  const components = needs.texts.filter(text => text.startsWith('*')).map(unmark).filter(Boolean);
  const steps = section(lines, COOKING, needs.at).texts
    .filter(text => !text.endsWith(':')).map(unmark).filter(Boolean).flatMap(shortSteps);
  if (!components.length || !steps.length) return null;
  return {
    title: title.replace('Рецепт:', ''),
    link: `${WIKIBOOKS}/wiki/${encodeURIComponent(title)}`,
    components,
    steps,
  };
}

async function searchWikibooks(words) {
  const query = new URLSearchParams({
    action: 'query', generator: 'search', gsrsearch: `${words} insource:"Приготовление"`, gsrnamespace: 104, gsrlimit: 20,
    prop: 'revisions', rvprop: 'content', rvslots: 'main', format: 'json', formatversion: 2, origin: '*',
  });
  const answer = await fetch(`${WIKIBOOKS}/w/api.php?${query}`);
  if (!answer.ok) throw new Error('no answer');
  const pages = (await answer.json()).query?.pages || [];
  return pages.sort((a, b) => a.index - b.index)
    .map(page => parseRecipe(page.title, page.revisions?.[0].slots.main.content || ''))
    .filter(Boolean);
}

// By the meal's name first, then by its components when that finds little.
async function findRecipes(meal) {
  const found = await searchWikibooks(meal.name);
  if (found.length < 3) {
    const more = await searchWikibooks(meal.components.map(name => `"${name.replace(/"/g, '')}"`).join(' OR '));
    found.push(...more.filter(recipe => !found.some(old => old.link === recipe.link)));
  }
  return found.slice(0, MOST_VARIANTS);
}

if (typeof module !== 'undefined') module.exports = { ownSteps, shortSteps, parseRecipe };

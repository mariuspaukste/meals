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

// The lines between a heading and the next heading of the same level.
function section(wikitext, name) {
  const found = wikitext.match(new RegExp(`(?:^|\\n)==\\s*(?:${name})\\s*==([\\s\\S]*?)(?=\\n==[^=]|$)`));
  return found ? plainText(found[1]).split('\n').map(line => line.trim()).filter(line => line && !line.startsWith('=')) : [];
}

function parseRecipe(title, wikitext) {
  const unmark = line => line.replace(/^[*#:;\s]+/, '');
  const components = section(wikitext, 'Ингредиенты').filter(line => line.startsWith('*')).map(unmark).filter(Boolean);
  const steps = section(wikitext, 'Приготовление|Способ приготовления').map(unmark).filter(Boolean).flatMap(shortSteps);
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
    action: 'query', generator: 'search', gsrsearch: words, gsrnamespace: 104, gsrlimit: 20,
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

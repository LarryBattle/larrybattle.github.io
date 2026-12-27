// Reads a recipe that was typed or pasted. Unknown foods are kept as written and never guessed at.
import { FOODS, DIETS } from './foods.js';
import { describe, slug, lineText } from './recipes.js';
import { clean } from '../../shared/share.js';
const GLYPH = { '¼': .25, '½': .5, '¾': .75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': .125, '⅜': .375, '⅝': .625, '⅞': .875 };
const UNIT = [[/^(cups?|c)\b\.?/i, 'c'], [/^(tablespoons?|tbsps?|tbs|tb)\b\.?/i, 'tb'], [/^(teaspoons?|tsps?|ts)\b\.?/i, 'ts'], [/^(kilograms?|kgs?)\b\.?/i, 'kg'], [/^(grams?|gr?)\b\.?/i, 'g'], [/^(pounds?|lbs?)\b\.?/i, 'lb'], [/^(ounces?|oz)\b\.?/i, 'oz'], [/^(milliliters?|millilitres?|mls?)\b\.?/i, 'ml'], [/^(liters?|litres?|l)\b\.?/i, 'l']];
const COUNT = /^(cans?|tins?|slices?|cloves?|sticks?|stalks?|sheets?|pieces?|bunch(?:es)?|heads?|packets?|packs?|pinch(?:es)?|handfuls?|jars?|sprigs?|fillets?)\b\.?/i;
const singular = s => s.replace(/(ch|sh)es$/i, '$1').replace(/s$/i, '');
export function readAmount(s) {
  let m; const g = '¼½¾⅓⅔⅛⅜⅝⅞';
  if (m = new RegExp(`^(\\d+)?\\s*([${g}])`).exec(s)) return [(+m[1] || 0) + GLYPH[m[2]], s.slice(m[0].length)];
  if (m = /^(\d+)\s+(\d+)\s*[\/⁄]\s*(\d+)/.exec(s)) return [+m[3] ? +m[1] + m[2] / m[3] : 0, s.slice(m[0].length)];
  if (m = /^(\d+)\s*[\/⁄]\s*(\d+)/.exec(s)) return [+m[2] ? m[1] / m[2] : 0, s.slice(m[0].length)];
  if (m = /^\d+(?:[.,]\d+)?/.exec(s)) return [+m[0].replace(',', '.'), s.slice(m[0].length)];
  if (m = /^(an?|one)\s+/i.exec(s)) return [1, s.slice(m[0].length)];
  return [0, s];
}
// Longest name first, so "brown rice" wins over "rice" and "peanut butter" over "butter".
const NAMES = Object.values(FOODS).flatMap(f => [f.name, f.pl, f.label, ...f.alias].filter(Boolean).map(n => [n.toLowerCase(), f.name])).sort((a, b) => b[0].length - a[0].length);
const DROP = /\b(fresh|freshly|large|small|medium|big|ripe|raw|organic|plain|chopped|diced|sliced|minced|grated|shredded|crushed|peeled|cubed|boneless|skinless|lean|ground(?= (?:black )?pepper| cumin| cinnamon| ginger)|finely|thinly|roughly|unsalted|salted|extra[- ]virgin|low[- ]sodium|cooked(?= (?:shrimp|prawns))|of)\b/gi;
/** Only an exact name counts. "almond milk" is not milk, so it stays unknown. */
export function matchFood(name) {
  for (const n of [name, name.replace(DROP, ' ')].map(x => x.toLowerCase().replace(/\s+/g, ' ').trim())) for (const v of [n, singular(n)]) { const hit = NAMES.find(x => x[0] === v); if (hit) return hit[1]; }
  return null;
}
export function readLine(raw) {
  let s = clean.str(raw, 160).replace(/^[\s\-*•▢☐]+/, '').trim(); if (!s) return null;
  let [q, rest] = readAmount(s); if (q) { const m = /^\s*(?:-|–|to)\s*/.exec(rest); if (m) { const [q2, r2] = readAmount(rest.slice(m[0].length)); if (q2) { q = q2; rest = r2; } } }
  rest = rest.trim().replace(/^\([^)]*\)\s*/, ''); let u = 'ea', unit = '';
  if (q) { for (const [re, k] of UNIT) if (re.test(rest)) { u = k; rest = rest.replace(re, ''); break; } if (u === 'ea') { const m = COUNT.exec(rest); if (m) { unit = singular(m[0].replace('.', '').toLowerCase()); rest = rest.slice(m[0].length); } } }
  rest = rest.trim().replace(/^of\s+/i, ''); const cut = rest.search(/,|\(/); let name = (cut < 0 ? rest : rest.slice(0, cut)).trim(), note = cut < 0 ? '' : rest.slice(cut).replace(/^,\s*/, '').trim();
  if (!name) { name = s; note = ''; q = 0; u = 'ea'; unit = ''; }
  q = Math.min(9999, q); let food = matchFood((/^(can|tin)$/.test(unit) ? 'canned ' : '') + name) ?? matchFood(name);
  if (food && u === 'ea') { const f = FOODS[food], own = f.u ?? ''; if (!q || !f.one || (unit && unit !== own && !(unit === 'tin' && own === 'can')) || (own && !unit && own !== 'can')) return { food, text: name, q: unit ? q : q, u: 'ea', unit: unit || '', note, vague: true }; }
  return food ? { food, q, u, note } : { text: name.slice(0, 80), q, u, unit, note };
}
/** Splits pasted text into the form's fields. */
export function readRecipe(text) {
  const lines = text.slice(0, 20000).split(/\r?\n/).map(l => l.trim()).filter(Boolean), out = { name: '', serves: 0, minutes: 0, ingredients: [], steps: [] }; let mode = '';
  for (const l of lines) {
    const h = l.toLowerCase().replace(/[:#*]/g, '').trim(); let m;
    if (/^(ingredients|what you need|you will need)$/.test(h)) { mode = 'i'; continue; } if (/^(method|instructions|directions|steps|preparation|what to do|how to make it)$/.test(h)) { mode = 's'; continue; } if (/^(notes?|nutrition|tips?)$/.test(h)) { mode = 'x'; continue; }
    if (mode !== 's' && (m = /^(?:serves|servings|yield|makes)\s*:?\s*(\d+)|^(\d+)\s+servings?$/i.exec(l))) { out.serves = +(m[1] ?? m[2]); continue; }
    if (mode !== 's' && (m = /^(?:(?:total|cook|cooking|prep)\s*)?time\s*:?\s*(?:(\d+)\s*h(?:ou)?rs?)?\s*(?:(\d+)\s*m)?/i.exec(l)) && (m[1] || m[2])) { out.minutes = Math.max(out.minutes, (+m[1] || 0) * 60 + (+m[2] || 0)); continue; }
    if (!out.name && !mode) { out.name = l.replace(/^#+\s*/, '').slice(0, 80); continue; }
    if (mode === 'x') continue;
    if (mode === 's') out.steps.push(l.replace(/^(?:step\s*)?\d+\s*[.):]\s*|^[-*•]\s*/i, ''));
    else if (mode === 'i' || /^[-*•]?\s*(\d|[¼½¾⅓⅔⅛]|an? )/i.test(l) && !/^\d+[.)]\s/.test(l)) out.ingredients.push(l.replace(/^[-*•]\s*/, ''));
    else out.steps.push(l.replace(/^(?:step\s*)?\d+\s*[.):]\s*/i, ''));
  }
  return { ...out, ingredients: out.ingredients.join('\n'), steps: out.steps.filter(Boolean).join('\n') };
}
/** Checks any own recipe, from the form, a backup or a link. Contents are always worked out again here. */
export function ownRecipe(x, { trustSuits = false } = {}) {
  const items = clean.list(x?.lines, 60, l => readLine(l)); const steps = clean.list(x?.steps, 40, s => clean.str(s, 500).trim()), name = clean.str(x?.name, 80).trim(); if (!name || !items.length) return null;
  const id = /^own-[a-z0-9-]{1,70}$/.test(x.id ?? '') ? x.id : 'own-' + (slug(name).slice(0, 50) || 'meal');
  return describe({ id, own: true, name, slots: clean.list(x.slots, 4, k => 'blds'.includes(k) && k?.length === 1 ? k : null).filter((k, i, a) => a.indexOf(k) === i), serves: clean.int(x.serves, 1, 50, 2), minutes: clean.int(x.minutes, 1, 1440, 30), wait: 0, ahead: clean.str(x.ahead, 300), shape: 'pot', color: '#d9a35f', items, lines: clean.list(x.lines, 60, l => clean.str(l, 160).trim()), steps, suits: trustSuits ? clean.list(x.suits, 20, d => Object.hasOwn(DIETS, d) ? d : null) : [] });
}
/** The plain fields that are saved or shared. suits is a personal check, so it is left out of links. */
export const plainRecipe = (r, forLink = false) => ({ id: r.id, name: r.name, slots: [...r.slots], serves: r.serves, minutes: r.minutes, ahead: r.ahead, lines: [...r.lines], steps: [...r.steps], ...(forLink ? {} : { suits: [...r.suits] }) });
export const copyLines = r => r.items.map(i => lineText(i));

// Turns the recipe text into objects and works out tags, estimates and amounts from the food table.
import { FOODS, DIETS } from './foods.js';
import TEXT from './recipe-text.js';
export const SLOTS = [
  { key: 'b', name: 'Breakfast', kind: 'b' }, { key: 's1', name: 'Morning snack', kind: 's' }, { key: 'l', name: 'Lunch', kind: 'l' },
  { key: 's2', name: 'Afternoon snack', kind: 's' }, { key: 'd', name: 'Dinner', kind: 'd' }, { key: 's3', name: 'Evening snack', kind: 's' },
];
export const slotName = k => SLOTS.find(s => s.key === k)?.name ?? '';
export const KINDS = { b: 'Breakfast', l: 'Lunch', d: 'Dinner', s: 'Snack' };
export const UNITS = { g: 1, kg: 1000, oz: 28.35, lb: 453.6 };          // weights, in grams
export const SPOONS = { ts: 1, tb: 3, c: 48, ml: 48 / 237, l: 48000 / 237 }; // volumes, in teaspoons
export const slug = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Weight of an amount of a known food, or null when it cannot be worked out. */
export function grams({ food, q, u }) {
  const f = FOODS[food]; if (!f || !q) return null;
  if (UNITS[u]) return q * UNITS[u];
  if (SPOONS[u]) return f.cup ? q * SPOONS[u] / 48 * f.cup : null;
  return f.one ? q * f.one : null;
}
/** Tags, allergens and estimates all come from the ingredients. */
export function describe(r) {
  const has = new Set(), checks = [], unknown = []; let kcal = 0, p = 0, c = 0, f = 0, solid = r.items.length > 0;
  for (const it of r.items) {
    const food = FOODS[it.food]; if (!food) { unknown.push(it.text); solid = false; continue; }
    food.has.forEach(x => has.add(x)); if (food.check.length) checks.push({ food: food.label ?? food.name, may: food.check });
    const g = grams(it); if (g == null) { solid = false; continue; }
    kcal += g * food.kcal / 100; p += g * food.p / 100; c += g * food.c / 100; f += g * food.f / 100;
  }
  const n = r.serves;
  return Object.assign(r, { has, checks, unknown, est: solid ? { kcal: Math.round(kcal / n / 10) * 10, p: Math.round(p / n), c: Math.round(c / n), f: Math.round(f / n) } : null });
}
/** True when nothing in the recipe breaks any of the limits. Own recipes also need the person's own word. */
export const fits = (r, diets) => diets.every(d => DIETS[d] && !DIETS[d].no.some(x => r.has.has(x)) && (!r.own || r.suits.includes(d)));
/** Ingredients whose label matters for these limits: [{ food, may: ['dairy'] }] */
export const labelChecks = (r, diets) => { const no = new Set(diets.flatMap(d => DIETS[d]?.no ?? [])); return r.checks.map(x => ({ food: x.food, may: x.may.filter(m => no.has(m)) })).filter(x => x.may.length); };
export const goodFor = r => Object.keys(DIETS).filter(d => fits(r, [d]));

export function parseLine(text) {
  const m = /^(.+?) ([\d.]+) (g|ts|tb|c|ea)(?:, (.*))?$/.exec(text.trim());
  if (!m || !FOODS[m[1]]) throw Error('Bad ingredient: ' + text);
  return { food: m[1], q: +m[2], u: m[3], note: m[4] ?? '' };
}
export const RECIPES = TEXT.trim().split(/\n\n(?=# )/).map(block => {
  const [head, items, ...rest] = block.split('\n'), [name, slots, serves, minutes, art, isNew] = head.slice(2).split(' | ');
  const [shape, color = ''] = art.split(' ');
  return describe({
    id: slug(name), name, slots: [...slots], serves: +serves, minutes: +minutes, shape, color: color && '#' + color, added: isNew === 'new', items: items.split('; ').map(parseLine),
    steps: rest.filter(l => l.startsWith('- ')).map(l => l.slice(2)), ahead: rest.find(l => l.startsWith('> '))?.slice(2) ?? '', wait: +(rest.find(l => l.startsWith('~ '))?.slice(2) ?? 0),
  });
});
export const BY_ID = Object.fromEntries(RECIPES.map(r => [r.id, r]));

// ---------- Showing amounts ----------
const FR = [[0, ''], [.125, '⅛'], [.25, '¼'], [1 / 3, '⅓'], [.5, '½'], [2 / 3, '⅔'], [.75, '¾'], [1, '']];
/** 1.5 to '1½'. steps limits which fractions may be used; up rounds to at least the amount. */
export function nice(x, steps = [0, .25, 1 / 3, .5, 2 / 3, .75, 1], up = false) {
  let whole = Math.floor(x + 1e-6), part = Math.max(0, x - whole);
  const s = up ? steps.find(v => v >= part - .01) ?? 1 : steps.reduce((a, b) => Math.abs(b - part) < Math.abs(a - part) ? b : a);
  if (s === 1) { whole++; return String(whole); }
  const sign = FR.find(v => Math.abs(v[0] - s) < .01)[1]; return whole ? whole + sign : sign || '0';
}
const roundTo = (x, n, up) => (up ? Math.ceil(x / n - .01) : Math.round(x / n)) * n;
const plural = (n, one, many = one + 's') => /^[⅛¼⅓½⅔¾1]$/.test(n) ? one : many;
function weight(g, units, up) {
  if (units === 'metric') return g >= 1000 ? `${+(roundTo(g, 50, up) / 1000).toFixed(2)} kg` : `${Math.max(1, roundTo(g, g < 50 ? 1 : g < 200 ? 5 : 10, up))} g`;
  const oz = g / 28.35; return oz >= 15.5 ? `${nice(oz / 16, [0, .25, .5, .75, 1], up)} lb` : `${Math.max(1, roundTo(oz, 1, up))} oz`;
}
function volume(ts, units, food, up) {
  if (ts < .1) return 'a pinch of'; if (ts < 2.9) return `${nice(Math.max(ts, .125), [0, .125, .25, .5, .75, 1], up)} tsp`;
  if (ts < 11.5) return `${nice(ts / 3, [0, .5, 1], up)} tbsp`;
  if (units === 'metric') { if (food && food.buy !== 'liq' && !food.free && food.cup) return weight(ts / 48 * food.cup, units, up); const ml = ts / 48 * 237; return ml >= 1000 ? `${+(roundTo(ml, 50, up) / 1000).toFixed(2)} L` : `${roundTo(ml, 10, up)} ml`; }
  const n = nice(ts / 48, undefined, up); return `${n} ${plural(n, 'cup')}`;
}
/** Amount and name as a cook would write them: { amount: '2 cans', name: 'black beans' }. */
export function amount(it, scale, units, up = false) {
  const food = FOODS[it.food], q = it.q * scale; let name = food ? food.label ?? food.name : it.text;
  if (!it.q) return { amount: '', name };
  if (UNITS[it.u]) return { amount: weight(q * UNITS[it.u], units, up), name };
  if (SPOONS[it.u]) return { amount: volume(q * SPOONS[it.u], units, food, up), name };
  const n = nice(q, up ? [0, 1] : [0, .25, 1 / 3, .5, 2 / 3, .75, 1], up);
  if (food?.u) { if (food.u === 'can') name = name.replace('canned ', ''); return { amount: `${n} ${plural(n, food.u)}`, name: name + (food.size ? ` (${food.size})` : '') }; }
  if (it.unit) return { amount: `${n} ${it.unit}`, name };
  return { amount: n, name: food ? plural(n, name, food.pl) : name };
}
export const lineText = (it, scale = 1, units = 'us') => { const a = amount(it, scale, units); return [a.amount, a.name].filter(Boolean).join(' ') + (it.note ? ', ' + it.note : ''); };
/** The amount to buy for a total weight of one food, rounded up. */
export function buyText(food, g, units) {
  const f = FOODS[food], u = f.buy;
  if (u === 'ea') return amount({ food, q: Math.max(.5, g / f.one - .04), u: 'ea' }, 1, units, true).amount;
  return u === 'wt' ? weight(g, units, true) : volume(g / f.cup * 48, units, f, true).replace('a pinch of', 'a pinch');
}
export const minutesText = r => (r.minutes >= 60 ? `${Math.floor(r.minutes / 60)} hr${r.minutes % 60 ? ` ${r.minutes % 60} min` : ''}` : `${r.minutes} min`) + (r.wait ? r.wait >= 480 && /overnight/i.test(r.steps.join()) ? ' + overnight' : ` + ${r.wait / 60} hr wait` : '');
/** Timers named in a step: 'for 20 to 25 minutes' gives 20 minutes. */
export function timers(step) {
  const out = []; const re = /\b(\d+)(?: to (\d+))? (second|minute|hour)s?\b/g; for (let m; (m = re.exec(step));) { if (/(within|than|in) $/.test(step.slice(0, m.index))) { re.lastIndex = m.index + m[1].length; continue; } const k = { second: 1, minute: 60, hour: 3600 }[m[3]], s = m[1] * k; if (s >= 20 && s <= 86400) out.push({ label: m[0], seconds: s }); }
  return out;
}
/** Short safety notes that follow from the ingredients. */
export function notes(r) {
  const out = [], has = n => r.items.some(i => i.food === n);
  if (r.has.has('honey')) out.push('Honey is not safe for babies under 12 months.');
  if (['grapes', 'mixed nuts', 'popcorn kernels', 'cherry tomatoes'].some(has)) out.push('For small children, quarter grapes and small tomatoes lengthways and leave out whole nuts and popcorn.');
  if (r.items.some(i => FOODS[i.food]?.thaw)) out.push('Wash your hands, board and knife after touching raw meat or fish.');
  return out;
}
export const thaws = r => r.items.map(i => FOODS[i.food]).filter(f => f?.thaw).map(f => f.name);

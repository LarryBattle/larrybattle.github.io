// "use up the spinach", "chicken under 30 minutes", "vegan dinner"
import { FOODS, DIETS } from './foods.js';
import { KINDS, goodFor } from './recipes.js';
const SKIP = new Set('a an the with and or use up using some my for of in something meal meals recipe recipes left leftover have i want need to make that is are ideas idea me food quick'.split(' '));
const stem = w => w.length > 3 ? w.replace(/ies$/, 'y').replace(/(tomato|potato|mango)es$/, '$1').replace(/([^s])s$/, '$1') : w;
const words = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter(Boolean).map(stem);
const cache = new WeakMap();
function indexOf(r) {
  if (cache.has(r)) return cache.get(r);
  const foods = r.items.flatMap(i => i.food ? [FOODS[i.food].name, ...FOODS[i.food].alias.filter(a => !/^(oil|pepper|vegetables)$/.test(a))] : [i.text]);
  const x = { name: words(r.name), food: new Set(foods.flatMap(words)), tag: new Set([...goodFor(r).flatMap(d => words(DIETS[d].name)), ...r.slots.flatMap(k => words(KINDS[k])), ...(r.own ? ['own', 'mine'] : [])]) };
  cache.set(r, x); return x;
}
function distance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return 9; let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; } return row[b.length];
}
const FREE = /\b(dairy|gluten|nut|egg|soy|sesame)[ -]?free\b/g;
export function search(recipes, text = '', { kind = '', diets = [], maxTime = 0, only = null } = {}, fits = () => true) {
  let q = text.toLowerCase(), limit = maxTime; const need = [...diets];
  q = q.replace(/(?:under|below|less than|within|max|in)?\s*(\d+)\s*(?:min(?:ute)?s?)\b/g, (_, n) => { limit = limit ? Math.min(limit, +n) : +n; return ' '; });
  q = q.replace(FREE, (_, d) => { need.push(d); return ' '; }).replace(/\bno pork\b/g, () => { need.push('pork'); return ' '; });
  let tokens = words(q).filter(w => !SKIP.has(w)); const base = recipes.filter(r => (!kind || r.slots.includes(kind)) && (!limit || r.minutes <= limit) && fits(r, need) && (!only || only(r)));
  if (!tokens.length) return { found: base, fixed: '', limit };
  const run = list => base.map(r => {
    const x = indexOf(r); let score = 0;
    for (const t of list) { const n = x.name.includes(t) ? 5 : x.food.has(t) ? 4 : x.tag.has(t) ? 3 : t.length > 2 && x.name.some(w => w.startsWith(t)) ? 3 : t.length > 2 && [...x.food].some(w => w.startsWith(t)) ? 2 : 0; if (!n) return null; score += n; } return { r, score };
  }).filter(Boolean).sort((a, b) => b.score - a.score || a.r.minutes - b.r.minutes).map(x => x.r);
  let found = run(tokens), fixed = '';
  if (!found.length) {
    const all = new Set(recipes.flatMap(r => { const x = indexOf(r); return [...x.name, ...x.food, ...x.tag]; }));
    const next = tokens.map(t => { if (all.has(t) || t.length < 4) return t; const max = t.length > 6 ? 2 : 1; let best = t, low = max + 1; for (const w of all) { const n = distance(t, w, max); if (n < low) { low = n; best = w; } } return best; });
    if (next.join() !== tokens.join()) { found = run(next); if (found.length) fixed = next.join(' '); }
  }
  return { found, fixed, limit };
}
/** Food names in free text such as "spinach, half a cabbage". */
export function foodsIn(text) {
  const out = new Set(), parts = text.toLowerCase().split(/[,;\n]| and /).map(words).filter(w => w.length);
  for (const w of parts) { let best = null, size = 0; for (const f of Object.values(FOODS)) { if (f.free || f.shop) continue; for (const n of [f.name, ...f.alias]) { const k = words(n); if (k.length > size && k.every(x => w.includes(x))) { best = f.name; size = k.length; } } } if (best) out.add(best); }
  return [...out];
}

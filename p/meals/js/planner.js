// Filling a plan, swapping meals and adding up the shopping. No Vue here, so it can be tested alone.
import { addDays } from '../../shared/dates.js';
import { FOODS, SECTIONS } from './foods.js';
import { SLOTS, SPOONS, UNITS, fits, grams, buyText, nice } from './recipes.js';
export const DAYS = 7;
const kindOf = key => key[0];
const mainOf = r => ['chicken breast', 'cooked chicken', 'ground chicken', 'beef strips', 'ground beef', 'pork shoulder', 'white fish', 'salmon', 'canned tuna', 'cooked shrimp', 'turkey slices', 'firm tofu', 'canned black beans', 'canned chickpeas', 'red lentils', 'brown lentils'].find(n => r.items.some(i => i.food === n))?.replace(/^(cooked|ground|canned) /, '').replace(/ breast$/, '');
/** Dinners that are fine to chill and reheat once for the next day's lunch. */
export const reheats = r => r.slots.includes('d') && r.slots.includes('l') && !r.items.some(i => i.food === 'cooked rice');
export const usesUp = (r, foods) => foods.filter(n => r.items.some(i => i.food === n || i.text === n));
/** Every recipe allowed in a slot. Limits, dislikes and time are never relaxed. */
export const pool = (recipes, key, s) => recipes.filter(r => r.slots.includes(kindOf(key)) && !s.dislikes.includes(r.id) && (!s.maxTime || r.minutes <= s.maxTime) && fits(r, s.diets));

function pick(list, rng, weight) {
  const w = list.map(weight); let n = rng() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < list.length; i++) if ((n -= w[i]) < 0) return list[i]; return list.at(-1);
}
function fillOnce(recipes, s, rng) {
  const days = Array.from({ length: DAYS }, () => ({})), used = new Map(), pools = {};
  for (const { key } of SLOTS) if (s.slots.includes(key)) pools[key] = pool(recipes, key, s);
  const left = new Set(s.useUp), fresh = new Map(); // how many meals already use each fresh food
  const perishable = r => r.items.map(i => i.food).filter(n => FOODS[n] && SECTIONS.indexOf(FOODS[n].section) < 4);
  for (let d = 0; d < DAYS; d++) for (const { key } of SLOTS) {
    if (!pools[key]) continue;
    const before = days[d - 1]?.d;
    if (key === 'l' && s.leftovers && d % 2 && before && reheats(recipes.find(r => r.id === before.id))) { days[d].l = { id: before.id, left: true }; continue; }
    if (!pools[key].length) { days[d][key] = null; continue; }
    // Breakfasts and snacks come round again after four kinds, which keeps the shopping list short.
    const mine = [...new Set(days.slice(0, d).map(x => x[key]?.id).filter(Boolean))], again = 'bs'.includes(kindOf(key)) && mine.length >= 4 && ![...left].some(n => pools[key].some(r => r.items.some(i => i.food === n)));
    const choices = again ? pools[key].filter(r => mine.includes(r.id) && days[d - 1]?.[key]?.id !== r.id) : pools[key];
    const least = Math.min(...pools[key].map(r => used.get(r.id) ?? 0)), today = Object.values(days[d]).map(e => e?.id), wantLeft = key === 'd' && s.leftovers && d % 2 === 0 && d < DAYS - 1 && s.slots.includes('l');
    const near = new Set([before?.id, days[d].l?.id, days[d - 1]?.l?.id].map(id => id && mainOf(recipes.find(r => r.id === id))));
    const r = pick(choices, rng, r => {
      let w = 1; const n = used.get(r.id) ?? 0;
      if (n > least) w *= .001 / n; if (today.includes(r.id)) w *= 1e-4; if (s.recent.includes(r.id)) w *= .08;
      if (s.favorites.includes(r.id)) w *= 4; if (wantLeft && !reheats(r)) w *= .1;
      if ('ld'.includes(kindOf(key)) && mainOf(r) && near.has(mainOf(r))) w *= .15;
      for (const f of perishable(r)) { const uses = fresh.get(f) ?? 0; w *= uses > 2 ? .35 : uses ? 1.5 : 1; } if (!d && r.ahead) w *= 1e-3; // no time left to do the day-before part
      const use = r.items.filter(i => left.has(i.food ?? i.text)).length; if (use) w *= 40 * use; else if (usesUp(r, s.useUp).length) w *= 2;
      return w;
    });
    r.items.forEach(i => left.delete(i.food ?? i.text)); perishable(r).forEach(n => fresh.set(n, (fresh.get(n) ?? 0) + 1)); used.set(r.id, (used.get(r.id) ?? 0) + 1); days[d][key] = { id: r.id };
  }
  return days;
}
/** Settings the planner needs, with safe defaults. */
export const rules = o => ({ diets: [], dislikes: [], favorites: [], recent: [], useUp: [], slots: ['b', 'l', 's2', 'd'], maxTime: 0, leftovers: false, aim: null, size: 1, ...o });
export const dayEstimate = (day, find) => { let kcal = 0, p = 0, full = true, any = false; for (const e of Object.values(day)) if (e) { const x = find(e.id)?.est; if (x) { kcal += x.kcal; p += x.p; any = true; } else full = false; } return any ? { kcal, p, full } : null; };
/** A filled plan. With a private aim it tries many drafts and keeps the closest one. */
export function draft(recipes, options, rng = Math.random) {
  const s = rules(options), aim = s.aim && (s.aim.kcal || s.aim.p) ? s.aim : null; if (!aim) return fillOnce(recipes, s, rng);
  const map = new Map(recipes.map(r => [r.id, r])), find = id => map.get(id); let best, low = Infinity;
  for (let i = 0; i < 40; i++) { const days = fillOnce(recipes, s, rng); let miss = 0; for (const d of days) { const e = dayEstimate(d, find) ?? { kcal: 0, p: 0 }; if (aim.kcal) miss += Math.max(0, aim.kcal - e.kcal * s.size) / aim.kcal; if (aim.p) miss += Math.max(0, aim.p - e.p * s.size) / aim.p; } if (miss < low) { low = miss; best = days; } }
  return best;
}
/** Another meal for one place in the plan, avoiding what the plan already has where it can. */
export function another(recipes, options, days, d, key, rng = Math.random, seen = []) {
  const s = rules(options), now = days[d][key]?.id, inPlan = new Set(days.flatMap(x => Object.values(x)).map(e => e?.id));
  let list = pool(recipes, key, s).filter(r => r.id !== now); if (!list.length) return null;
  for (const test of [r => d || !r.ahead, r => !seen.includes(r.id), r => !inPlan.has(r.id)]) { const next = list.filter(test); if (next.length) list = next; }
  return pick(list, rng, r => s.favorites.includes(r.id) ? 3 : 1);
}
/** Puts a meal in a place. When tomorrow's lunch was leftovers of it, that lunch follows. */
export function place(days, d, key, id, recipes, options, rng = Math.random) {
  days[d][key] = id ? { id } : null;
  const next = days[d + 1]?.l; if (key !== 'd' || !next?.left) return;
  const r = recipes.find(x => x.id === id);
  if (r && reheats(r)) days[d + 1].l = { id, left: true };
  else { days[d + 1].l = null; const other = another(recipes, options, days, d + 1, 'l', rng); days[d + 1].l = other && { id: other.id }; }
}
/** Portions to cook: the table, plus tomorrow's leftovers. Leftovers themselves need no cooking. */
export function portions(plan, d, key) { const e = plan.days[d]?.[key]; if (!e || e.left) return 0; const all = plan.people * (plan.size || 1); return (e.n || all) + (key === 'd' && plan.days[d + 1]?.l?.left ? plan.days[d + 1].l.n || all : 0); }

/** Adds up amounts across meals: [{ key, name, section, need, text, meals }] */
export function shopping(plan, find, units, fromDay = 0) {
  const map = new Map();
  plan.days.forEach((day, d) => d >= fromDay && Object.keys(day).forEach(key => {
    const n = portions(plan, d, key), r = n && find(day[key].id); if (r) addTo(map, r, n / r.serves);
  }));
  return finish(map, units);
}
export function addTo(map, r, scale) {
  for (const it of r.items) {
    let name = it.food, g = grams(it), food = FOODS[name]; if (food?.free) continue;
    if (food?.shop) { g = g == null ? null : g * food.shop[1]; name = food.shop[0]; food = FOODS[name]; }
    const key = food ? name : 'x:' + it.text.toLowerCase(), row = map.get(key) ?? map.set(key, { key, food, name: food ? food.label ?? name : it.text, section: food?.section ?? 'Other', g: 0, loose: {}, meals: new Set() }).get(key);
    row.meals.add(r.name);
    if (food && g != null) row.g += g * scale; else {
      const [kind, q] = !it.q ? ['some', 1] : UNITS[it.u] ? ['g', it.q * UNITS[it.u]] : SPOONS[it.u] ? ['ts', it.q * SPOONS[it.u]] : [it.unit || 'ea', it.q]; row.loose[kind] = (row.loose[kind] ?? 0) + q * scale;
    }
  }
  return map;
}
function looseText(kind, q, units) {
  if (kind === 'some') return 'some';
  if (kind === 'g') return units === 'metric' ? `${Math.ceil(q)} g` : q >= 453 ? `${nice(q / 453.6, [0, .25, .5, .75, 1], true)} lb` : `${Math.ceil(q / 28.35 - .02)} oz`;
  if (kind === 'ts') return q < 3 ? `${nice(q, [0, .25, .5, .75, 1], true)} tsp` : q < 12 ? `${nice(q / 3, [0, .5, 1], true)} tbsp` : units === 'metric' ? `${Math.ceil(q / 48 * 237 / 10) * 10} ml` : `${nice(q / 48, undefined, true)} cups`;
  return Math.ceil(q - .01) + (kind === 'ea' ? '' : ' ' + kind);
}
export function finish(map, units) {
  return [...map.values()].map(r => {
    const parts = Object.entries(r.loose).filter(([k]) => k !== 'some' || (!r.g && Object.keys(r.loose).length === 1)).map(([k, q]) => looseText(k, q, units)); if (r.g) parts.unshift(buyText(r.key, r.g, units));
    const f = r.food, many = f?.buy === 'ea' && !f.u && r.g / f.one > 1.04;
    return { key: r.key, name: (f?.u === 'can' ? `${r.name.replace('canned ', '')} (${f.size})` : many ? f.pl : r.name), section: r.section, need: r.g + Object.values(r.loose).reduce((a, b) => a + b, 0), text: parts.join(' + '), meals: [...r.meals] };
  }).sort((a, b) => SECTIONS.indexOf(a.section) - SECTIONS.indexOf(b.section) || a.name.localeCompare(b.name));
}
/** What to do today for tomorrow: [{ meal, text }] */
export function prepFor(day, find, thaws, minutes) {
  const out = []; for (const [key, e] of Object.entries(day ?? {})) { const r = e && !e.left && find(e.id); if (!r) continue; if (r.ahead) out.push({ id: r.id, meal: r.name, text: r.ahead }); else { const t = thaws(r); if (t.length) out.push({ id: r.id, meal: r.name, text: `Using frozen ${t.join(' and ')}? Move it to the fridge now, on a plate on the bottom shelf.` }); } }
  return out;
}
/** The plan that covers a day, the one after it, and so on. */
export const planFor = (plans, date) => plans.find(p => date >= p.start && date < addDays(p.start, DAYS));

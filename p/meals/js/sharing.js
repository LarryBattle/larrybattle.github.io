// What goes into links, and the strict reading of links from other people.
import { clean } from '../../shared/share.js';
import { isDay } from '../../shared/dates.js';
import { SECTIONS } from './foods.js';
import { BY_ID, SLOTS } from './recipes.js';
import { DAYS } from './planner.js';
import { ownRecipe, plainRecipe } from './paste.js';
import { own, cleanEntry } from './state.js';
const KEYS = SLOTS.map(s => s.key);
const ownPlain = id => { const r = own.value.find(x => x.id === id); return r && plainRecipe(r, true); };
/** Portions are one number, so the link does not say who eats how much. Limits and estimates never go in. */
export const planPayload = plan => {
  const ids = new Set(plan.days.flatMap(d => Object.values(d).map(e => e?.id).filter(id => id && !Object.hasOwn(BY_ID, id))));
  return { start: plan.start, n: +(plan.people * (plan.size || 1)).toFixed(2), days: plan.days.map(d => KEYS.filter(k => k in d).map(k => { const e = d[k]; return e ? [k, e.text ? '' : e.id, e.left ? 1 : 0, e.text ?? '', e.n ?? 0] : [k]; })), own: [...ids].map(ownPlain).filter(Boolean) };
};
export const recipePayload = (r, n) => r.own ? { own: plainRecipe(r, true), n } : { id: r.id, n };
export const listPayload = (title, items) => ({ title, items: items.map(i => [i.name, i.text, SECTIONS.indexOf(i.section), i.got ? 1 : 0]) });

export function readShared({ kind, payload: p }) {
  if (kind === 'recipe') { const r = Object.hasOwn(BY_ID, p?.id ?? '') ? BY_ID[p.id] : ownRecipe(p?.own); return r && { kind, r, n: clean.num(p.n, .25, 60, r.serves) }; }
  if (kind === 'list') { const items = clean.list(p?.items, 300, x => { const name = clean.str(x?.[0], 100).trim(); return name ? { name, text: clean.str(x[1], 60), section: SECTIONS[clean.int(x[2], 0, SECTIONS.length - 1, SECTIONS.length - 1)], got: x[3] === 1 } : null; }); return items.length ? { kind, title: clean.str(p.title, 80) || 'Shopping list', items } : null; }
  if (kind === 'plan') {
    if (!isDay(p?.start) || !Array.isArray(p.days)) return null; const mine = Object.fromEntries(clean.list(p.own, 42, x => ownRecipe(x)).map(r => [r.id, r])), find = id => (Object.hasOwn(BY_ID, id) ? BY_ID[id] : undefined) ?? (Object.hasOwn(mine, id) ? mine[id] : undefined);
    const days = Array.from({ length: DAYS }, (_, d) => { const out = {}; for (const x of clean.list(p.days[d], 6, x => Array.isArray(x) && KEYS.includes(x[0]) ? x : null)) { const e = cleanEntry({ id: x[1], left: x[2] === 1, text: x[3], n: x[4] }); out[x[0]] = e?.id && !find(e.id) ? null : e; } return Object.fromEntries(KEYS.filter(k => k in out).map(k => [k, out[k]])); });
    if (!days.some(d => Object.values(d).some(Boolean))) return null;
    return { kind, plan: { start: p.start, people: clean.num(p.n, .5, 40, 2), size: 1, days, got: {}, extra: [] }, find, own: Object.values(mine) };
  }
  return null;
}

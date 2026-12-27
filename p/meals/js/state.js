// Everything the app remembers, and the actions that change it.
import { ref, computed } from '../../shared/vue.js';
import { createStore } from '../../shared/store.js';
import { clean } from '../../shared/share.js';
import { today, addDays, isDay } from '../../shared/dates.js';
import { say } from '../../shared/ui.js';
import { DIETS, FOODS } from './foods.js';
import { RECIPES, BY_ID, SLOTS, grams } from './recipes.js';
import { DAYS, draft, another, place, planFor, portions, addTo } from './planner.js';
import { ownRecipe, plainRecipe } from './paste.js';
import { foodsIn } from './search.js';

export const SLOT_KEYS = SLOTS.map(s => s.key);
const defaults = {
  set: { diets: [], people: 2, size: 1, slots: ['b', 'l', 's2', 'd'], maxTime: 0, leftovers: true, units: /^en-US|^en$/i.test(navigator.language || 'en-US') ? 'us' : 'metric', est: true, aimKcal: 0, aimP: 0 },
  plans: [], fav: [], no: [], own: [], home: {}, useUp: '', shared: {}, cook: { id: '', step: 0, n: 0 }, timers: [], ownDraft: null, lastPlan: '',
};
const SIZES = [1, 1.25, 1.5, 2], TIMES = [0, 15, 20, 30, 45, 60];
export { SIZES, TIMES };
const keyList = (v, max) => clean.list(v, max, x => /^[a-z0-9-]{1,90}$/.test(x) ? x : null);
const tickMap = v => Object.fromEntries(Object.entries(v && typeof v === 'object' && !Array.isArray(v) ? v : {}).slice(0, 400).filter(([k]) => !['__proto__', 'constructor', 'prototype'].includes(k)).map(([k, x]) => [clean.str(k, 100), x === true || (Number.isFinite(x) && Math.max(0, x))]).filter(x => x[0] && x[1] !== false));
export function cleanEntry(e) {
  if (!e || typeof e !== 'object') return null; const n = clean.num(e.n, 0, 60, 0), more = n ? { n } : {};
  if (/^[a-z0-9-]{1,90}$/.test(e.id ?? '')) return { id: e.id, ...(e.left === true ? { left: true } : {}), ...more };
  const text = clean.str(e.text, 80).trim(); return text ? { text } : null;
}
export function cleanPlan(p) {
  if (!isDay(p?.start) || !Array.isArray(p.days)) return null;
  const days = Array.from({ length: DAYS }, (_, d) => Object.fromEntries(SLOT_KEYS.filter(k => p.days[d] && Object.hasOwn(p.days[d], k)).map(k => [k, cleanEntry(p.days[d][k])])));
  return { start: p.start, people: clean.num(p.people, .5, 40, 2), size: clean.one(p.size, SIZES), days, got: tickMap(p.got), extra: clean.list(p.extra, 60, x => { const text = clean.str(x?.text, 80).trim(); return text ? { text, got: x.got === true } : null; }) };
}
/** Used for imported backups, so a hand-edited file cannot break the app. */
function check(d) {
  const s = d.set ?? {}, out = {
    set: { diets: clean.list(s.diets, 20, x => Object.hasOwn(DIETS, x) ? x : null), people: clean.int(s.people, 1, 20, 2), size: clean.one(s.size, SIZES), slots: SLOT_KEYS.filter(k => Array.isArray(s.slots) && s.slots.includes(k)), maxTime: clean.one(s.maxTime, TIMES), leftovers: clean.bool(s.leftovers), units: clean.one(s.units, ['us', 'metric']), est: clean.bool(s.est), aimKcal: clean.int(s.aimKcal, 0, 8000, 0), aimP: clean.int(s.aimP, 0, 400, 0) },
    plans: clean.list(d.plans, 60, cleanPlan).sort((a, b) => a.start < b.start ? -1 : 1), fav: keyList(d.fav, 500), no: keyList(d.no, 500),
    own: clean.list(d.own, 300, x => { const r = ownRecipe(x, { trustSuits: true }); return r && plainRecipe(r); }), home: tickMap(d.home), useUp: clean.str(d.useUp, 200), shared: {}, cook: structuredClone(defaults.cook), timers: [], ownDraft: null, lastPlan: isDay(d.lastPlan) ? d.lastPlan : '',
  };
  if (!out.set.slots.length) out.set.slots = [...defaults.set.slots]; return out;
}
export const store = createStore({ key: 'lb.meals', app: 'meals', defaults, check });
export const data = store.data;
// The calendar day, kept fresh when the page stays open past midnight.
export const now = ref(today()), clock = ref(Date.now());
const tick = () => { const t = today(); if (t !== now.value) now.value = t; }; setInterval(tick, 20000); document.addEventListener('visibilitychange', tick); addEventListener('focus', tick);

export const own = computed(() => data.own.map(x => ownRecipe(x, { trustSuits: true })).filter(Boolean));
export const all = computed(() => [...own.value, ...RECIPES]);
const ownById = computed(() => Object.fromEntries(own.value.map(r => [r.id, r])));
export const find = id => (Object.hasOwn(BY_ID, id) ? BY_ID[id] : undefined) ?? (Object.hasOwn(ownById.value, id) ? ownById.value[id] : undefined);
export const entryName = e => !e ? 'Nothing planned' : e.text ?? find(e.id)?.name ?? 'A meal that was deleted';

export const current = computed(() => planFor(data.plans, now.value));
export const nextStart = computed(() => { let d = now.value; while (planFor(data.plans, d)) d = addDays(planFor(data.plans, d).start, DAYS); return d; });
const recentIds = start => [...new Set(data.plans.filter(p => p.start < start && p.start >= addDays(start, -21)).flatMap(p => p.days.flatMap(d => Object.values(d).map(e => e?.id).filter(Boolean))))];
export const useUpFoods = computed(() => foodsIn(data.useUp));
export const options = (start = now.value) => { const s = data.set; return { diets: s.diets, slots: s.slots, maxTime: s.maxTime, leftovers: s.leftovers, size: s.size, dislikes: data.no, favorites: data.fav, recent: recentIds(start), useUp: useUpFoods.value, aim: { kcal: s.aimKcal, p: s.aimP } }; };
const copy = x => JSON.parse(JSON.stringify(x));
export const overlapping = start => data.plans.filter(p => p.start < addDays(start, DAYS) && addDays(p.start, DAYS) > start);
export function addPlan(plan, text = 'Your week is ready.') {
  const before = copy(data.plans), lost = overlapping(plan.start);
  data.plans = [...data.plans.filter(p => !lost.includes(p)), plan].sort((a, b) => a.start < b.start ? -1 : 1).slice(-52);
  say(lost.length ? text + ' It replaced the old plan.' : text, lost.length ? () => { data.plans = before; } : null);
}
export function makePlan(start) {
  const days = draft(all.value, options(start)); addPlan({ start, people: data.set.people, size: data.set.size, days, got: {}, extra: [] });
}
const seen = {}; // meals already tried in each place, for this visit only
/** Swaps one meal for another that fits the limits. Returns the new recipe or null. */
export function swap(plan, d, key) {
  const before = copy(plan.days), k = plan.start + d + key, was = plan.days[d][key], past = seen[k] ?? (seen[k] = []); if (was?.id) past.push(was.id);
  const r = another(all.value, options(plan.start), plan.days, d, key, Math.random, past.slice(-30)); if (!r) { say('No other meal fits your limits here.'); return null; }
  place(plan.days, d, key, r.id, all.value, options(plan.start)); say(`Now: ${r.name}`, () => { plan.days = before; }); return r;
}
export function put(plan, d, key, entry) {
  const before = copy(plan.days); if (entry?.id) place(plan.days, d, key, entry.id, all.value, options(plan.start)); else { place(plan.days, d, key, null, all.value, options(plan.start)); plan.days[d][key] = entry; }
  say(entry ? `Now: ${entryName(entry)}` : 'Meal removed.', () => { plan.days = before; });
}
export const toggleIn = (list, id) => { const i = list.indexOf(id); if (i < 0) list.push(id); else list.splice(i, 1); return i < 0; };
export function like(id) { if (toggleIn(data.fav, id)) { const i = data.no.indexOf(id); if (i >= 0) data.no.splice(i, 1); } }
export function dislike(id) { if (toggleIn(data.no, id)) { const i = data.fav.indexOf(id); if (i >= 0) data.fav.splice(i, 1); say('It will not be suggested again.', () => dislike(id)); } }
export function saveOwn(r) {
  const x = plainRecipe(r); let id = x.id, n = 2; const at = data.own.findIndex(o => o.id === id);
  if (at >= 0 && !r.editing) { while (data.own.some(o => o.id === id)) id = `${x.id.slice(0, 60)}-${n++}`; x.id = id; }
  if (at >= 0 && r.editing) data.own.splice(at, 1, x); else data.own.unshift(x); return x.id;
}
export function removeOwn(id) { const before = copy(data.own); data.own = data.own.filter(r => r.id !== id); say('Recipe deleted.', () => { data.own = before; }); }
/** Portions this place in the plan needs cooked. */
export const cookFor = (plan, d, key) => portions(plan, d, key);
export { addTo, grams, FOODS };
// ---------- Timers: saved as end times, so a refresh does not lose them ----------
let audio, beat = 0;
export function startTimer(label, seconds, meal) {
  try { audio ??= new AudioContext(); audio.resume(); } catch { }
  data.timers.push({ id: Date.now() + Math.random(), label, meal, end: Date.now() + seconds * 1000, rang: false }); run();
}
export const stopTimer = id => { data.timers = data.timers.filter(t => t.id !== id); };
function ring() { try { for (let i = 0; i < 6; i++) { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * .35; o.frequency.value = i % 2 ? 880 : 660; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.3, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .28); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .3); } } catch { } }
function run() { clearInterval(beat); if (!data.timers.length) return; const step = () => { clock.value = Date.now(); for (const t of data.timers) if (!t.rang && t.end <= clock.value) { t.rang = true; if (audio) ring(); } if (!data.timers.length) clearInterval(beat); }; beat = setInterval(step, 500); step(); }
data.timers = data.timers.filter(t => Date.now() - t.end < 36e5); run();
export const countdown = t => { const s = Math.max(0, Math.ceil((t.end - clock.value) / 1000)), h = Math.floor(s / 3600), p = n => String(n).padStart(2, '0'); return h ? `${h}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}` : `${Math.floor(s / 60)}:${p(s % 60)}`; };

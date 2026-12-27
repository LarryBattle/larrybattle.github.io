// What is saved on this device, and the rules for a set of orders.
import { createStore } from '../../shared/store.js';
import { session as pickSkills, review, seeded, card } from '../../shared/srs.js';
import { today, isDay } from '../../shared/dates.js';
import { clean } from '../../shared/share.js';
import { SKILLS, TOPICS, topicById, skillState, learned } from './skills.js';
import { make, cleanOrder, cleanWork, newWork, check, hint } from './orders.js';
import { RECIPES, SCALES } from './recipes.js';

const defaults = {
  cards: {}, finished: 0, daily: null, practice: null, shared: null, lessons: {}, recipe: {}, openAll: false,
  board: { items: [{ id: 1, shape: 'bar', on: [true, true, true, false] , d: 4 }, { id: 2, shape: 'bar', on: [true, true, true, true, true, true, false, false], d: 8 }], line: 1, ticks: 4, labels: true },
  draft: { title: '', by: '', sign: false, topic: '', orders: [{ type: 'build', a: { n: 13, d: 8 }, shape: 'bar', who: 0 }] },
};
/* ---------- checking imported data ---------- */
const MARKS = ['first', 'helped', 'shown'];
export function cleanSet(s) {
  if (!s || typeof s !== 'object') return null; const orders = clean.list(s.orders, 10, cleanOrder); if (!orders.length && !topicById(s.topic)) return null;
  const i = clean.int(s.i, 0, orders.length, 0), now = orders[i];
  return { src: clean.one(s.src, ['daily', 'practice', 'shared'], 'daily'), date: isDay(s.date) ? s.date : today(), topic: topicById(s.topic) ? s.topic : '', key: clean.str(s.key, 80), title: clean.str(s.title, 80), by: clean.str(s.by, 30), orders, i, marks: clean.list(s.marks, orders.length, m => clean.one(m, MARKS)), tries: clean.int(s.tries, 0, 99, 0), hints: clean.int(s.hints, 0, 2, 0), solved: s.solved === true, shown: s.shown === true, slip: s.slip === true, opened: clean.list(s.opened, 10, x => RECIPES.some(r => r.id === x) ? x : null), work: now ? cleanWork(now, s.work) : {} };
}
export function cleanBoardItem(x) {
  const d = clean.int(x?.d, 1, 24, 0); if (!d || !Array.isArray(x.on) || !x.on.length || x.on.length % d || x.on.length / d > 3) return null;
  return { id: clean.int(x.id, 1, 1e9, 1), shape: x.shape === 'round' ? 'round' : 'bar', d, on: x.on.map(v => v === true) };
}
function checkAll(d) {
  const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, out = structuredClone(defaults);
  for (const k of SKILLS) { const c = obj(d.cards)[k]; if (c && typeof c === 'object') { const day = v => isDay(v) ? v : ''; out.cards[k] = { ...card(), box: clean.int(c.box, 0, 6, 0), due: day(c.due), last: day(c.last), seen: clean.int(c.seen, 0, 1e6, 0), right: clean.int(c.right, 0, 1e6, 0), missed: clean.int(c.missed, 0, 1e6, 0) }; } }
  out.finished = clean.int(d.finished, 0, 1e7, 0); out.openAll = d.openAll === true;
  for (const k of ['daily', 'practice', 'shared']) out[k] = cleanSet(d[k]);
  for (const t of TOPICS) { const l = obj(d.lessons)[t.id]; if (l) out.lessons[t.id] = { at: clean.int(l.at, 0, 9, 0), done: l.done === true }; }
  for (const r of RECIPES) { const x = obj(d.recipe)[r.id]; if (x && typeof x === 'object') { const t = {}; for (const s of SCALES) t[s.id] = clean.list(obj(x.text)[s.id], r.items.length, v => clean.str(v, 20) || ' ').map(v => v.trim()); out.recipe[r.id] = { scale: clean.one(x.scale, SCALES.map(s => s.id), 'half'), text: t }; } }
  const b = obj(d.board); out.board = { items: clean.list(b.items, 8, cleanBoardItem).map((x, i) => ({ ...x, id: i + 1 })), line: clean.int(b.line, 1, 3, 1), ticks: clean.int(b.ticks, 1, 24, 4), labels: b.labels !== false };
  const f = obj(d.draft); out.draft = { title: clean.str(f.title, 80), by: clean.str(f.by, 30), sign: f.sign === true, topic: topicById(f.topic) ? f.topic : '', orders: clean.list(f.orders, 6, cleanOrder) };
  return out;
}
// The old three pages saved nothing, so there is no older data to bring in.
export const store = createStore({ key: 'lb.fractions2', app: 'fractions2', defaults, check: checkAll });
export const data = store.data;

/* ---------- sets of orders ---------- */
const start = (orders, more) => ({ src: 'daily', date: today(), topic: '', key: '', title: '', by: '', orders, i: 0, marks: [], tries: 0, hints: 0, solved: false, shown: false, slip: false, opened: [], work: orders.length ? newWork(orders[0]) : {}, ...more });
const levelOf = skill => data.cards[skill]?.box ?? 0;
const face = o => JSON.stringify([o.type, o.a, o.b, o.ask]);
/** Orders for these skills, with no question asked twice. */
function fresh(skills, r, first = []) {
  const used = new Set(first.map(face)), out = [...first];
  for (const s of skills) { let o, n = 0; do o = make(s, levelOf(s), r); while (used.has(face(o)) && ++n < 30); used.add(face(o)); out.push(cleanOrder(o)); }
  return out;
}
/** Five orders for a day: due skills, then weak ones, then something new from the top of the path. */
export function dailyOrders(cards, date, extra = '') {
  const r = seeded(`bakery ${date} ${extra}`);
  if (!Object.values(cards).some(c => c.seen)) return fresh(['parts.name', 'parts.idea', 'build.part', 'build.more'], r, [cleanOrder({ type: 'build', a: { n: 3, d: 4 }, shape: 'bar', who: 0 })]);
  const shaky = SKILLS.filter(s => skillState(cards[s]) === 'shaky').length;
  const ids = pickSkills(cards, SKILLS, { size: 5, fresh: shaky > 2 ? 0 : 2, today: date, random: r }).sort((a, b) => SKILLS.indexOf(a) - SKILLS.indexOf(b));
  return fresh(ids, r);
}
const untouched = s => !s.i && !s.tries && !s.hints && !s.solved && JSON.stringify(s.work) === JSON.stringify(newWork(s.orders[0]));
export const finishedSet = s => s.i >= s.orders.length;
/** Makes today's orders. A set someone is in the middle of is never thrown away without asking. */
export function openShop(force = false) {
  const d = data.daily, now = today();
  if (force || !d?.orders?.length || (d.date !== now && (finishedSet(d) || untouched(d)))) data.daily = start(dailyOrders(data.cards, now));
}
export function startPractice(topic = '') {
  const t = topicById(topic), r = Math.random;
  if (t) { const ids = t.skills.map(s => s[0]), first = ids.filter(s => skillState(data.cards[s]) === 'shaky'); data.practice = start(fresh([...first, ...Array(5).fill(0).map((_, i) => ids[i % ids.length])].slice(0, 5).sort((a, b) => ids.indexOf(a) - ids.indexOf(b)), r), { src: 'practice', topic }); }
  else data.practice = start(dailyOrders(data.cards, today(), Math.random()), { src: 'practice' });
}
/** Reads a shared order set. Every field is checked; the person's own data is not touched. */
export function readShared(payload, key) {
  const s = cleanSet({ ...(payload && typeof payload === 'object' ? payload : {}), src: 'shared', i: 0, marks: [], work: null, key }); if (!s) return false;
  s.orders = s.orders.slice(0, 6); if (data.shared?.key !== key) data.shared = { ...s, date: today() }; return true;
}
export const oneOrder = order => start([order], { src: 'lesson' });

/** Checks the current order and records it. Returns the result for the page to show. */
export function serve(s) {
  const o = s.orders[s.i], res = check(o, s.work); if (s.solved || res.status === 'again') return res;
  s.tries++; if (res.status === 'wrong') { s.slip = true; return res; }
  finish(s, s.tries === 1 && s.hints < 2 ? 'first' : 'helped'); return res;
}
export function finish(s, mark) {
  const o = s.orders[s.i]; s.solved = true; s.marks.push(mark); if (mark === 'shown') s.shown = true;
  if (s.src !== 'daily' && s.src !== 'practice') return;
  const before = RECIPES.filter(r => isOpen(r)).map(r => r.id); review(data.cards, o.skill, mark === 'first', today()); data.finished++;
  s.opened.push(...RECIPES.filter(r => isOpen(r) && !before.includes(r.id)).map(r => r.id));
}
export function askHint(s) { s.hints = Math.min(2, s.hints + 1); const h = hint(s.orders[s.i], s.work, s.hints); if (h.set) Object.assign(s.work, h.set); return h; }
export function next(s) { s.i++; Object.assign(s, { tries: 0, hints: 0, solved: false, shown: false, slip: false }); s.work = s.orders[s.i] ? newWork(s.orders[s.i]) : {}; }
export const isOpen = r => data.openAll || !r.opens || learned(data.cards, topicById(r.opens));

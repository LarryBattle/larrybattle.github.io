// Chooses what to ask, and when to suggest moving up or stopping.
import * as srs from '../../shared/srs.js';
import { addMonths, addDays, today as now } from '../../shared/dates.js';
import { idsAt, kindOf, KINDS, DATE_IDS } from './levels.js';
import { build, newSeed } from './questions.js';
export const PER_DAY = 8;
export const makeRef = (id, y = new Date().getFullYear(), seed = newSeed()) => /^cal/.test(id) ? { id, seed, y } : { id, seed };
/** Ids for a sitting: missed kinds first, then due ones, then new ones from the current level, then the rest. */
export function pickIds(progress, { level, set = true, dates = false, today = now(), size = PER_DAY }) {
  const asks = set ? ['read', 'words', 'set'] : ['read', 'words'], pool = [];
  for (let l = level; l >= 1; l--) pool.push(...idsAt(l, asks));
  const all = dates ? [...pool, ...DATE_IDS] : pool, seen = id => progress[id]?.seen;
  const fresh = pool.filter(id => !seen(id)), old = all.filter(seen).sort((a, b) => progress[a].box - progress[b].box || (progress[a].last < progress[b].last ? -1 : 1));
  const list = [...new Set([...srs.weak(progress, all, 4), ...srs.due(progress, all, today).slice(0, 5), ...fresh.slice(0, 3)])].slice(0, size);
  for (const id of [...old, ...fresh]) if (list.length < size && !list.includes(id)) list.push(id);
  if (dates && !list.some(id => DATE_IDS.includes(id))) list.splice(-1, 1, DATE_IDS.find(id => !seen(id)) ?? DATE_IDS[Math.floor(Math.random() * DATE_IDS.length)]);
  const once = [...list]; for (let i = 0; list.length < size; i++) list.push(once[i % once.length]);
  // Never the same way of asking the same kind twice in a row, when that can be avoided.
  for (let i = 1; i < list.length; i++) if (list[i] === list[i - 1]) { const j = list.findIndex((x, n) => n > i && x !== list[i]); if (j > 0) [list[i], list[j]] = [list[j], list[i]]; }
  return list;
}
/** Turns ids into refs without repeating a time where there is a choice. */
export function refsFor(ids) {
  const used = new Set();
  return ids.map(id => { let ref, key; for (let i = 0; i < 30; i++) { ref = makeRef(id); const q = build(ref); key = q.t ?? q.prompt; if (!used.has(key)) break; } used.add(key); return ref; });
}
export function daily(progress, options) {
  const ids = pickIds(progress, options);
  // The very first question is the plainest one: read a clock, three answers.
  if (!Object.keys(progress).length) { const i = ids.findIndex(x => x.endsWith('.read')); if (i > 0) ids.unshift(...ids.splice(i, 1)); }
  return refsFor(ids);
}
/** The monthly check covers the hard kinds once each. */
export const CHECK_IDS = ['qto.read', 'minto.read', 'fiveto.words', 'minpast.read', 'half.read', 'minto.set', 'arrive.sum', 'gap.sum'];
export const checkup = () => refsFor(CHECK_IDS);
const CORE = ['qpast.read', 'qto.read', 'fivepast.read', 'fiveto.read', 'minpast.read', 'minto.read'];
/** Reads a clock easily: every core kind was right again after at least a week. */
export const fluent = progress => CORE.every(id => srs.isStrong(progress[id]));
export const nextCheck = (today = now()) => addMonths(today, 1);
export { addDays };
/** 'up', 'down' or ''. Looks at the last ten first tries at this level. */
export function suggest(recent, level) {
  const r = recent[level] ?? [], right = r.filter(Boolean).length;
  return r.length >= 8 && right >= r.length - 1 && level < 6 ? 'up' : r.length >= 8 && right <= r.length * .4 && level > 1 ? 'down' : '';
}
export function record(data, id, ok, today = now()) {
  if (id === 'own') return; srs.review(data.progress, id, ok, today);
  const l = KINDS[kindOf(id)]?.level; if (l) data.recent[l] = [...(data.recent[l] ?? []), ok ? 1 : 0].slice(-10);
}

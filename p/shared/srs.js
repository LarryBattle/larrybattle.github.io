// Spaced repetition. progress is a plain object { [id]: card } that apps keep in their store.
import { addDays, today as now } from './dates.js';
/** Days until the next review, by box. */
export const STEPS = [0, 1, 3, 7, 16, 35, 90];
export const TOP = STEPS.length - 1;
export const card = () => ({ box: 0, due: '', seen: 0, right: 0, missed: 0, last: '' });
/** Record an answer. Early extra practice never pushes the next review further away. */
export function review(progress, id, correct, today = now()) {
  progress[id] ??= card(); // read back below, so changes go through Vue's proxy
  const c = progress[id], early = c.due && c.due > today;
  c.seen++; c.last = today;
  if (correct) { c.right++; if (!early) { c.box = Math.min(TOP, c.box + 1); c.due = addDays(today, STEPS[c.box]); } }
  else { c.missed++; c.box = Math.max(0, c.box - 2); c.due = addDays(today, 1); }
  return c;
}
export const isDue = (c, today = now()) => !!c && !!c.due && c.due <= today;
export const isStrong = c => !!c && c.box >= 4;
export const level = c => !c || !c.seen ? 'new' : c.box >= 4 ? 'strong' : c.box >= 2 || !c.missed ? 'learning' : 'weak';
export const due = (progress, ids, today = now()) => ids.filter(id => isDue(progress[id], today)).sort((a, b) => progress[a].due < progress[b].due ? -1 : progress[a].due > progress[b].due ? 1 : 0);
/** Most-missed first. Items already strong are left out. */
export const weak = (progress, ids, n = 5) => ids.filter(id => progress[id]?.missed && !isStrong(progress[id]))
  .sort((a, b) => score(progress[b]) - score(progress[a])).slice(0, n);
const score = c => c.missed / c.seen + (TOP - c.box) / 10;
/** Ids for one sitting: due first, then weak, then a few new ones, then the least recently seen. */
export function session(progress, ids, { size = 10, fresh = 3, today = now(), random = Math.random } = {}) {
  const out = new Set(), add = (list, max = size) => { let n = 0; for (const id of list) { if (out.size >= size || n >= max) break; if (!out.has(id)) { out.add(id); n++; } } };
  const isNew = ids.filter(id => !progress[id]?.seen), room = Math.min(fresh, isNew.length);
  add(due(progress, ids, today), size - room); add(weak(progress, ids, size), Math.max(0, size - room - out.size));
  add(isNew, fresh);
  add(ids.filter(id => progress[id]?.seen).sort((a, b) => progress[a].last < progress[b].last ? -1 : 1));
  add(isNew);
  return shuffle([...out], random);
}
export function shuffle(list, random = Math.random) { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
/** Repeatable random numbers from any text, for daily puzzles and challenge links. */
export function seeded(text) {
  let h = 1779033703 ^ String(text).length; for (const ch of String(text)) { h = Math.imul(h ^ ch.codePointAt(0), 3432918353); h = h << 13 | h >>> 19; }
  return () => { h |= 0; h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

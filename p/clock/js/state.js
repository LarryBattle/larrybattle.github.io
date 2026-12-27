// Everything the app remembers, and the check that imported files go through.
import { createStore } from '../../shared/store.js';
import { clean } from '../../shared/share.js';
import { isDay } from '../../shared/dates.js';
import { ALL_IDS, ASKS, DATE_TOPICS } from './levels.js';
import { cleanRef } from './questions.js';
import { fluent } from './plan.js';

/** One question in progress. */
export const newWork = (ref = null) => ({ ref, tries: 0, done: false, ok: false, given: [], draft: '', hands: -1 });
const EXAMPLE = [['Wake up', 420], ['School starts', 510], ['Lunch', 720], ['Home time', 915], ['Dinner', 1080], ['Bedtime', 1200]];
export const defaults = {
  level: 1, progress: {}, recent: {},
  today: { date: '', check: false, refs: [], results: [], work: newWork() },
  practice: { level: 1, how: 'mix', tried: 0, right: 0, work: newWork() },
  dates: { topic: 'all', tried: 0, right: 0, work: newWork() },
  clock: { t: 225, fine: false, labels: true, colors: true, names: false, halves: false, digital: false, words: false, question: 'What time is it?' },
  day: { items: EXAMPLE.map(([name, at], i) => ({ id: 'e' + i, name, at })), example: true, readOn: '', read: [], work: newWork() },
  sheet: { level: 1, kind: 'read', count: 12, seed: 1, title: 'What time is it?', key: true },
  settings: { answer: 'choose', set: true, dates: false, past: 'past', weekStart: 0, rate: 0.9, colors: true, labels: false },
  check: { next: '', last: '' },
};
const { int, str, bool, one, list, num } = clean;
const work = w => { const ref = cleanRef(w?.ref); return ref ? { ref, tries: int(w.tries, 0, 9), done: bool(w.done), ok: bool(w.ok), given: list(w.given, 4, x => typeof x === 'number' || typeof x === 'string' ? x : null), draft: str(w.draft, 60), hands: int(w.hands, -1, 719) } : newWork(); };
export const cleanSheet = s => ({ level: int(s?.level, 1, 6), kind: one(s?.kind, ['read', 'draw', 'mix']), count: one(s?.count, [6, 9, 12], 12), seed: int(s?.seed, 0, 1e9), title: str(s?.title, 60).trim() || 'What time is it?', key: bool(s?.key) });
/** Rebuilds the data from known fields only, so a damaged or hostile file cannot break the app. */
export function check(d) {
  const progress = {}, recent = {}, count = v => int(v, 0, 1e6);
  for (const id of ALL_IDS) { const c = d.progress?.[id]; if (c && typeof c === 'object') progress[id] = { box: int(c.box, 0, 6), due: isDay(c.due) ? c.due : '', seen: count(c.seen), right: count(c.right), missed: count(c.missed), last: isDay(c.last) ? c.last : '' }; }
  for (let l = 1; l <= 6; l++) if (Array.isArray(d.recent?.[l])) recent[l] = d.recent[l].slice(-10).map(x => x ? 1 : 0);
  const t = d.today ?? {}, refs = list(t.refs, 8, cleanRef), results = list(t.results, refs.length, x => x === 1 ? 1 : 0), whole = refs.length === 8 && isDay(t.date);
  const ids = new Set(), items = list(d.day?.items, 12, x => { const name = str(x?.name, 30).trim(), id = str(x?.id, 20); if (!name || !id || ids.has(id) || !Number.isInteger(x.at) || x.at < 0 || x.at > 1439) return null; ids.add(id); return { id, name, at: x.at }; });
  const c = d.clock ?? {}, s = d.settings ?? {};
  return {
    level: int(d.level, 1, 6), progress, recent,
    today: whole ? { date: t.date, check: bool(t.check), refs, results, work: work(t.work) } : structuredClone(defaults.today),
    practice: { level: int(d.practice?.level, 1, 6), how: one(d.practice?.how, ['mix', ...ASKS]), tried: count(d.practice?.tried), right: count(d.practice?.right), work: work(d.practice?.work) },
    dates: { topic: one(d.dates?.topic, ['all', ...DATE_TOPICS.map(x => x.id)]), tried: count(d.dates?.tried), right: count(d.dates?.right), work: work(d.dates?.work) },
    clock: { t: int(c.t, 0, 719), fine: bool(c.fine), labels: bool(c.labels), colors: bool(c.colors), names: bool(c.names), halves: bool(c.halves), digital: bool(c.digital), words: bool(c.words), question: str(c.question, 80) },
    day: { items, example: bool(d.day?.example), readOn: isDay(d.day?.readOn) ? d.day.readOn : '', read: list(d.day?.read, 12, x => ids.has(x) ? x : null), work: work(d.day?.work) },
    sheet: cleanSheet(d.sheet),
    settings: { answer: one(s.answer, ['choose', 'type']), set: bool(s.set), dates: bool(s.dates), past: one(s.past, ['past', 'after']), weekStart: one(s.weekStart, [0, 1]), rate: num(s.rate, .5, 1.3, .9), colors: bool(s.colors), labels: bool(s.labels) },
    check: { next: isDay(d.check?.next) && fluent(progress) ? d.check.next : '', last: isDay(d.check?.last) ? d.check.last : '' },
  };
}
export const store = createStore({ key: 'lb.clock', app: 'clock', defaults, check });
// Saved data from an older visit goes through the same check.
Object.assign(store.data, check(JSON.parse(JSON.stringify(store.data))));

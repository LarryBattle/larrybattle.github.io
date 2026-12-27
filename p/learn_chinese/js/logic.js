// Grading and planning. No page code here, so it can be tested on its own.
import { shuffle, seeded, review, due, weak, card } from '../../shared/srs.js';
import { addDays, diffDays, today as now, isDay } from '../../shared/dates.js';
import { clean } from '../../shared/share.js';
import { item, lesson, LESSONS, CARDS, PATTERNS, DRILLS } from './content.js';
export const ROLES = {
  s: 'The person or thing the clause is about comes before its verb.',
  t: 'Words for when something happens go before the verb.',
  p: 'Where, or to whom, goes before the verb here.',
  v: 'The verb follows its subject and everything that sets the scene.',
  o: 'The object comes after its verb.',
  d: 'Words like this go right before the verb or adjective they describe.',
  q: 'This little word closes the sentence.',
  c: 'This links two parts, so it goes where the second part starts.',
  e: 'A number, amount or “this/that” goes right before its noun.',
  l: 'A description goes before the noun it describes.',
  a: 'The adjective comes after what it describes.',
  b: 'This is the thing the pattern is about, so it follows the pattern word.',
  b2: 'The doer comes right after the passive word.',
  m: 'The size of the difference comes after the adjective.',
  m2: 'This goes before the main verb.',
  h: 'How long, or how many times, comes right after the verb.',
  g: 'This opens the sentence.',
  f: 'The topic is named first, before you comment on it.',
  t2: 'This is the example that 甚至 brings in, so it comes right after it.',
  e2: 'Where or with whom it ends up comes after the verb.',
  k2: 'This finishes the pattern, so it comes at the end.',
};
export const reason = (word, l) => l?.keys[word.w] ?? ROLES[word.role] ?? 'This word belongs somewhere else.';
/** Which positions of a are part of the longest run shared with b, in order. */
export function common(a, b) {
  const n = a.length, m = b.length, t = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const keep = []; let i = 0, j = 0; while (i < n && j < m) if (a[i] === b[j]) { keep.push([i, j]); i++; j++; } else if (t[i + 1][j] >= t[i][j + 1]) i++; else j++;
  return keep;
}
/**
 * Marks an answer. picked is a list of word objects.
 * { ok, alt, wrong:[{ at, word, why, after }], extra:[{ at, word, why }], missing:[word] }
 */
export function gradeOrder(q, picked) {
  const got = picked.map(w => w.w), main = q.words.map(w => w.w), orders = [main, ...(q.alts ?? [])];
  if (orders.some(o => o.join('|') === got.join('|'))) return { ok: true, alt: got.join('|') !== main.join('|'), wrong: [], extra: [], missing: [] };
  const extra = [], used = new Set(), rest = [...main];
  picked.forEach((w, at) => { const i = rest.indexOf(w.w); if (i >= 0) rest.splice(i, 1); else extra.push({ at, word: w, why: q.extras?.find(x => x.w === w.w)?.why ?? 'This word isn’t needed.' }); });
  const out = new Set(extra.map(x => x.at)), kept = picked.map((w, at) => ({ w, at })).filter(x => !out.has(x.at)), line = kept.map(x => x.w.w);
  let best = null, target = main; for (const o of orders) { const c = common(line, o); if (!best || c.length > best.length) { best = c; target = o; } }
  const good = new Map(best); for (const j of good.values()) used.add(j);
  const L = q.lesson ? lesson(q.lesson) : null, free = target.map((w, j) => j).filter(j => !used.has(j));
  const wrong = kept.flatMap((x, i) => { if (good.has(i)) return []; const f = free.findIndex(j => target[j] === x.w.w), j = f >= 0 ? free.splice(f, 1)[0] : target.indexOf(x.w.w); return [{ at: x.at, word: x.w, why: reason(q.words.find(w => w.w === x.w.w) ?? x.w, L), after: j > 0 ? target[j - 1] : '' }]; });
  return { ok: false, alt: false, wrong, extra, missing: rest.map(w => q.words.find(x => x.w === w)) };
}
/** Words for the tray, in an order that is never already an answer. */
export function tray(q, seed = q.id) {
  const base = [...q.words, ...(q.extras ?? [])].map((w, i) => ({ ...w, i })), random = seeded(seed), orders = [q.words.map(w => w.w), ...(q.alts ?? [])].map(o => o.join('|'));
  let out; for (let n = 0; n < 30; n++) { out = shuffle(base, random); const line = out.map(w => w.w).filter((w, i) => !out[i].why).join('|'); if (!orders.includes(line)) break; } return out;
}
export const mixed = q => shuffle(q.options.map((o, i) => ({ ...o, i })), seeded(q.id));
/** Answers go to the schedule under the pattern, and also under the sentence when one was used. */
export function record(data, ref, ok, day = now()) {
  const x = item(ref); if (!x) return;
  if (x.k === 'word' || /^[sp]:/.test(ref)) review(data.cards, ref, ok, day);
  else { review(data.cards, `p:${x.lesson}`, ok, day); if (x.k === 'order') review(data.cards, `s:${x.lesson}.${x.i}`, ok, day); }
  if (ref.startsWith('s:') && !ok) review(data.cards, `p:${x.lesson}`, false, day);
}
/** The saved state of a lesson. It is read back after it is made, so changes to it are saved. */
export const lessonState = (data, id) => { if (!data.lessons[id]) data.lessons[id] = { started: false, done: '' }; return data.lessons[id]; };
/** Finishing a lesson brings its words into the reviews from tomorrow. */
export function finishLesson(data, id, day = now()) {
  const s = lessonState(data, id); s.started = true; if (!s.done) s.done = day;
  for (const w of lesson(id).words) if (!data.cards[w.id]) data.cards[w.id] = { ...card(), due: addDays(day, 1) };
}
export const dueIds = (data, day = now()) => due(data.cards, CARDS, day);
/** The next sentence never practised, from a finished lesson. */
export const freshId = data => LESSONS.filter(l => data.lessons[l.id]?.done).flatMap(l => l.ex.map(e => e.id)).find(id => !data.cards[id]) ?? '';
export const SITTING = 12;
/** One sitting: what is due (patterns and sentences spread among words), then one new sentence. */
export function planReview(data, day = now()) { const list = dueIds(data, day).slice(0, SITTING), kinds = ['p', 's', 'w'].map(k => list.filter(id => id[0] === k)), out = []; while (kinds.some(k => k.length)) for (const k of kinds) if (k.length) out.push(k.shift()); const f = freshId(data); return f ? [...out, f] : out; }
export const weakPatterns = data => weak(data.cards, PATTERNS, 3).map(id => lesson(+id.slice(2)));
/** Two minutes: up to six questions on one pattern, different from the ones just missed most. */
export function planWeak(id) { const l = lesson(id), pool = [...l.questions.filter(q => q.k !== 'read').map(q => q.id), ...DRILLS.filter(d => d.l === id).flatMap(d => d.items.map(x => x.id))]; return shuffle(pool).slice(0, 6); }
/** A new pattern every two days keeps reviews small. It is a suggestion: nothing is locked. */
export function nextPattern(data, day = now()) {
  const start = data.level === 2 ? 10 : 0, order = [...LESSONS.slice(start), ...LESSONS.slice(0, start)], open = order.find(l => !data.lessons[l.id]?.done && data.lessons[l.id]?.started), next = open ?? order.find(l => !data.lessons[l.id]?.done); if (!next) return null;
  const last = LESSONS.map(l => data.lessons[l.id]?.done).filter(Boolean).sort().at(-1), wait = last && !open ? Math.max(0, 2 - diffDays(last, day)) : 0;
  return { lesson: next, wait, on: addDays(day, wait), started: !!open };
}
/** For a pattern card, one of the choose-questions of its lesson. Moves on each time it is seen. */
export const patternQuestion = (id, data) => { const qs = lesson(id).questions.filter(q => q.k === 'pick' || q.k === 'read'); return qs[(data.cards[`p:${id}`]?.seen ?? 0) % qs.length]; };
/** Checks a backup before it replaces anything. */
export function checkData(d) {
  if (!d.cards || typeof d.cards !== 'object' || !d.lessons || typeof d.lessons !== 'object') throw Error('That backup is missing its review dates.');
  const cards = {}, lessons = {}, C = clean;
  for (const id of CARDS) { const c = d.cards[id]; if (c && typeof c === 'object') cards[id] = { box: C.int(c.box, 0, 6), due: isDay(c.due) ? c.due : '', seen: C.int(c.seen, 0, 1e6), right: C.int(c.right, 0, 1e6), missed: C.int(c.missed, 0, 1e6), last: isDay(c.last) ? c.last : '' }; }
  for (const l of LESSONS) { const s = d.lessons[l.id]; if (s && typeof s === 'object') lessons[l.id] = { started: C.bool(s.started), done: isDay(s.done) ? s.done : '' }; }
  const set = d.set ?? {};
  return { cards, lessons, sessions: {}, draft: {}, level: C.int(d.level, 1, 2, 1), welcomed: C.bool(d.welcomed), tones: { right: C.int(d.tones?.right, 0, 1e6), seen: C.int(d.tones?.seen, 0, 1e6) },
    set: { py: C.one(set.py, ['always', 'tap', 'hidden']), color: set.color !== false, voice: C.str(set.voice, 200), slow: C.bool(set.slow) } };
}

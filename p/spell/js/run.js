// A practice session or test: which word, what was written, and what is learned from it. Saved after every step.
import { review } from '../../shared/srs.js';
import { say } from '../../shared/ui.js';
import { d, today, voice, ready, go, lookUp, idsOf, sittingOf, comingBack } from './state.js';
import { mark } from './check.js';
import { soundsLike } from './words.js';

const open = r => { r.typed = ''; r.ink = []; r.phase = r.method === 'look' ? 'look' : 'ask'; };
/** kind: 'practice', 'test' or 'review'. */
export async function start(kind, l, ids) {
  await ready; const old = d.run && d.run.phase !== 'done' ? JSON.parse(JSON.stringify(d.run)) : null, noVoice = voice.state === 'no';
  const q = ids ?? (kind === 'test' ? idsOf(l) : kind === 'review' ? comingBack([]).slice(0, 12) : sittingOf(l)); if (!q.length) return;
  const r = { kind, listId: l?.id ?? '', name: kind === 'review' ? 'Old words' : l.name, q: [...q], total: q.length, at: 0, answers: [], results: {}, again: {}, pages: [], retry: false, peeks: 0, method: noVoice ? 'look' : d.settings.method, pen: d.settings.pen, last: null, typed: '', ink: [], phase: 'ask' };
  open(r); d.run = r; go('practice'); if (old) say('Your other practice was put aside.', () => { d.run = old; });
}
export const word = r => lookUp(r.q[r.at], r.listId);
/** An empty answer is a miss, but it says nothing about which letters are hard. */
export const check = (typed, x) => { const m = mark(typed, x.w, soundsLike(x.w)); return typed.trim() ? m : { ...m, missed: [] }; };

function learn(r, id, result) {
  const first = !(id in r.results); if (first) r.results[id] = result.right;
  if (first) { const c = review(d.progress, id, result.right, today.value); if (c.box >= 2 && !c.page) { c.page = today.value; r.pages.push(id); } }
  if (!result.right) { const c = d.progress[id]; c.spots ??= {}; const s = c.spots; for (const i of result.missed) s[i] = (s[i] ?? 0) + 1; }
}
/** Answer the current word. For handwriting, `result` comes from the letters the person marked. */
export function answer(result = null) {
  const r = d.run, x = word(r);
  if (r.kind === 'test') {
    r.answers.push({ id: x.id, typed: r.typed, ink: r.pen ? r.ink : [] });
    if (r.at + 1 < r.q.length) { r.at++; open(r); } else if (r.answers.some(a => a.ink.length)) { r.marking = r.answers.findIndex(a => a.ink.length); r.phase = 'mark'; } else finish(); return;
  }
  const res = result ?? check(r.typed, x); r.last = { right: res.right, note: res.note ?? '', missed: res.missed, typed: res.typed ?? [], why: res.why ?? '' }; r.phase = 'shown';
  if (r.retry) return; learn(r, x.id, res);
  if (!res.right && (r.again[x.id] ?? 0) < 2) { r.again[x.id] = (r.again[x.id] ?? 0) + 1; r.q.push(x.id); }
}
export function writeAgain() { const r = d.run; r.retry = true; r.typed = ''; r.ink = []; r.phase = 'ask'; }
export function next() { const r = d.run; r.retry = false; r.last = null; if (r.at + 1 < r.q.length) { r.at++; open(r); } else finish(); }
/** Switch between listening and look, cover, write for the rest of this session. */
export function useMethod(m) { const r = d.run; r.method = m; if (r.phase === 'ask' || r.phase === 'look') r.phase = m === 'look' ? 'look' : 'ask'; }
export function usePen(on) { d.run.pen = on; d.settings.pen = on; }
export function markInk(missed) { const r = d.run, a = r.answers[r.marking]; a.missed = missed; const n = r.answers.findIndex((x, i) => i > r.marking && x.ink.length); if (n > 0) r.marking = n; else finish(); }
function finish() {
  const r = d.run, l = d.lists.find(l => l.id === r.listId);
  if (r.kind === 'test') {
    for (const a of r.answers) { const x = lookUp(a.id, r.listId), res = a.missed ? { right: !a.missed.length, missed: a.missed } : check(a.typed, x); Object.assign(a, { right: res.right, missed: [...res.missed], why: res.why ?? '' }); learn(r, a.id, res); a.hasInk = a.ink.length > 0; }
    if (l) l.results = [...l.results, { date: today.value, right: r.answers.filter(a => a.right).length, total: r.answers.length }].slice(-50);
  }
  if (l && r.kind !== 'review' && !l.done.includes(today.value)) l.done.push(today.value); r.phase = 'done';
}
export const missedIds = r => Object.keys(r.results).filter(id => !r.results[id]);

// The days before a test. The plan is worked out again from today every time, so a missed day never becomes a debt.
import { range, addDays, diffDays, fmt } from '../../shared/dates.js';
import { session, isDue, weak } from '../../shared/srs.js';
export const idOf = w => 'w:' + w.normalize('NFC').toLowerCase();
export const MAX_AHEAD = 180;
const uniq = a => [...new Set(a)];
export const seen = (progress, id) => !!progress[id]?.seen;
/**
 * Days from today to the test. kind: 'learn' (new words), 'review', 'rehearse' (practice test) or 'test'.
 * Returns null without a test date or after it.
 */
export function plan({ ids, progress, test, today, done = [] }) {
  if (!test) return null; const left = diffDays(today, test); if (left < 0) return null;
  const finished = done.includes(today), all = left ? range(today, addDays(test, -1)) : [], open = finished ? all.slice(1) : all;
  const teach = open.length > 1 ? open.length - 1 : open.length, fresh = ids.filter(id => !seen(progress, id)), each = Math.max(4, Math.ceil(fresh.length / Math.max(1, teach))); let at = 0;
  const days = all.map(date => ({ date, kind: 'review', fresh: [], done: finished && date === today }));
  for (const [i, date] of open.entries()) {
    const d = days.find(x => x.date === date); if (i < teach) { d.fresh = fresh.slice(at, at + each); at += each; }
    const last = i === open.length - 1; d.kind = last && !d.fresh.length ? 'rehearse' : d.fresh.length ? 'learn' : 'review';
  }
  return { left, days: [...days, { date: test, kind: 'test', fresh: [], done: false }] };
}
/** The words for one sitting with this list. */
export function sitting({ ids, progress, test, today, done = [], random = Math.random }) {
  const p = plan({ ids, progress, test, today, done }), day = p?.days[0];
  if (!p || day.done) return session(progress, ids, { size: 10, fresh: 6, today, random });
  const known = ids.filter(id => seen(progress, id)), back = uniq([...known.filter(id => isDue(progress[id], today)), ...weak(progress, known, 20), ...[...known].sort((a, b) => progress[a].last < progress[b].last ? -1 : 1)]);
  if (day.kind === 'test') return uniq([...weak(progress, ids, 5), ...ids]).slice(0, 5);
  return [...back.slice(0, day.fresh.length ? 5 : 10), ...day.fresh];
}
/** Words from every list that are ready to come back, leaving out the ones given. */
export const returning = (progress, ids, today, not = []) => uniq(ids).filter(id => isDue(progress[id], today) && !not.includes(id)).sort((a, b) => progress[a].due < progress[b].due ? -1 : 1);
export const dayText = d => d.kind === 'test' ? 'Test day' : d.done ? 'Done' : d.kind === 'learn' ? `${d.fresh.length} new word${d.fresh.length === 1 ? '' : 's'}` : d.kind === 'rehearse' ? 'Practice test' : 'Go over the words';
export function events(list, p, { time = '', link = 'https://larrybattle.me/p/spell/' } = {}) {
  return p.days.filter(d => !d.done).map(d => ({ uid: `spell-${list.id}-${d.date}`, date: d.date, ...(time && d.kind !== 'test' ? { time, minutes: 10, alert: 0 } : {}), title: d.kind === 'test' ? `Spelling test: ${list.name}` : `Spelling: ${list.name} (${dayText(d).toLowerCase()})`, notes: d.kind === 'test' ? 'Good luck!' : `About ten minutes. ${link}` }));
}
export const when = (d, today) => { const n = diffDays(today, d); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : fmt(d); };

// What goes into links, and how links are checked. Custom JavaScript has no place in any of these on purpose.
import { clean } from '../../../shared/share.js';
import { isDay } from '../../../shared/dates.js';
import { cleanRule, cleanDays, cleanTime } from './rules.js';

export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(36).padStart(2, '0')).join('').slice(0, 10);
const id = v => typeof v === 'string' && /^[a-z0-9]{4,16}$/i.test(v) ? v : newId();
export const COLORS = 8;
/** A full set, checked field by field. Used for links and for imported backups. */
export function cleanSet(s) {
  if (!s || typeof s !== 'object') return null;
  const rule = cleanRule(s.rule), extra = cleanDays(s.extra); if (!rule && !extra.length) return null;
  return { id: id(s.id), name: clean.str(s.name, 80).trim() || 'Dates', color: clean.int(s.color, 0, COLORS - 1, 0), rule, extra, skip: rule ? cleanDays(s.skip) : [], time: cleanTime(s.time), minutes: clean.int(s.minutes, 5, 1440, 60), alert: clean.one(s.alert, ['', 'start', '30', '60', 'eve']), notes: clean.str(s.notes, 1000), hidden: s.hidden === true };
}

/** kind 'dates'. Notes and tasks are only passed in when the person ticked them. */
export const packDates = ({ title, from, sets, noteIds = [], tasks = [] }) => ({
  v: 1, t: title, ...(from ? { f: from } : {}),
  s: sets.map(s => ({ n: s.name, c: s.color, r: s.rule || undefined, x: s.extra, k: s.skip, h: s.time || undefined, m: s.time || s.rule?.times ? s.minutes : undefined, ...(noteIds.includes(s.id) && s.notes ? { o: s.notes } : {}) })),
  ...(tasks.length ? { d: tasks.map(t => ({ t: t.text, ...(t.day ? { d: t.day } : {}) })) } : {}),
});
export function readDates(p) {
  if (p?.v !== 1) return null;
  const sets = clean.list(p.s, 20, s => cleanSet({ name: s?.n, color: s?.c, rule: s?.r, extra: s?.x, skip: s?.k, time: s?.h, minutes: s?.m, notes: s?.o }));
  return sets.length ? { title: clean.str(p.t, 80).trim() || sets[0].name, from: clean.str(p.f, 40).trim(), sets, tasks: clean.list(p.d, 60, t => { const text = clean.str(t?.t, 200).trim(); return text ? { text, day: isDay(t.d) ? t.d : '' } : null; }) } : null;
}

/** kind 'ask': candidate days. The sender's own answer may ride along, for "days that work for me". */
export const MAX_DAYS = 62;
const marks = (days, a) => ({ y: days.flatMap((d, i) => a[d] === 'yes' ? [i] : []), m: days.flatMap((d, i) => a[d] === 'maybe' ? [i] : []) });
const unmark = (days, v) => { const o = {}; for (const d of days) o[d] = 'no'; for (const [k, w] of [['m', 'maybe'], ['y', 'yes']]) clean.list(v?.[k], MAX_DAYS, i => { if (Number.isInteger(i) && days[i]) o[days[i]] = w; return null; }); return o; };
export const packAsk = (poll, own) => ({ v: 1, i: poll.id, t: poll.title, d: poll.days, ...(own ? { a: { i: own.id, ...(own.name ? { n: own.name } : {}), ...marks(poll.days, own.marks) } } : {}) });
/** kind 'reply': one person's answer. It repeats the days, so it can be read on any device. */
export const packReply = packAsk;
export function readAsk(p) {
  if (p?.v !== 1) return null; const days = cleanDays(p.d, MAX_DAYS); if (!days.length || days.length !== new Set(p.d).size) return null;
  const a = p.a && typeof p.a === 'object' ? { id: id(p.a.i), name: clean.str(p.a.n, 40).trim(), marks: unmark(days, p.a) } : null;
  return { id: id(p.i), title: clean.str(p.t, 80).trim() || 'Which days work?', days, answer: a };
}
export function cleanPoll(p) {
  if (!p || typeof p !== 'object') return null; const days = cleanDays(p.days, MAX_DAYS); if (!days.length) return null;
  const marksOf = m => Object.fromEntries(days.map(d => [d, clean.one(m?.[d], ['no', 'maybe', 'yes'])]));
  return { id: id(p.id), title: clean.str(p.title, 80) || 'Which days work?', days, replies: clean.list(p.replies, 100, r => r && typeof r === 'object' ? { id: id(r.id), name: clean.str(r.name, 40), marks: marksOf(r.marks) } : null) };
}
/** Days ranked by yes answers, then by maybe answers, then by date. */
export const rank = poll => poll.days.map(d => ({ day: d, yes: poll.replies.filter(r => r.marks[d] === 'yes').length, maybe: poll.replies.filter(r => r.marks[d] === 'maybe').length })).sort((a, b) => b.yes - a.yes || b.maybe - a.maybe || (a.day < b.day ? -1 : 1));

// Repeat rules for a date set, and the calendar events they turn into.
// A set is on for a day when the day was added by hand, or when its rule hits and the day is not skipped.
import { day, isDay, addDays, addMonths, weekday, diffDays, startOfWeek, daysInMonth, fmt } from '../../../shared/dates.js';

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const CODES = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
export const SHIFTS = { W: 'Work', D: 'Day', E: 'Evening', N: 'Night' };
export const NTH = [[1, 'first'], [2, 'second'], [3, 'third'], [4, 'fourth'], [5, 'fifth'], [-1, 'last']];
const nav = globalThis.navigator?.language ?? 'en-US';
/** The page is in English, so dates are too, in the reader's own kind of English. */
export const LOCALE = /^en\b/i.test(nav) ? nav : 'en-US';
export const show = (d, o = { weekday: 'short', month: 'short', day: 'numeric' }) => fmt(d, o, LOCALE);
export const showLong = d => show(d, { weekday: 'long', month: 'long', day: 'numeric' });
export const showYear = d => show(d, { month: 'short', day: 'numeric', year: 'numeric' });
export const showMonth = m => show(m + '-01', { month: 'long', year: 'numeric' });
export const showTime = t => { if (!t) return ''; const [h, m] = t.split(':').map(Number); return new Intl.DateTimeFormat(LOCALE, { hour: 'numeric', minute: m ? '2-digit' : undefined }).format(new Date(2026, 0, 5, h, m)).replace(/\u202f/g, ' '); };
export const listText = (a, last = 'and') => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ` ${last} ` + a.at(-1);

const monthNo = s => +s.slice(0, 4) * 12 + +s.slice(5, 7) - 1;

/** Does the rule fall on this day? Skipped days are not considered here. */
export function hits(r, d) {
  if (!r || d < r.start || (r.end && d > r.end)) return false;
  switch (r.type) {
    case 'daily': return diffDays(r.start, d) % r.every === 0;
    case 'weekly': return r.days.includes(weekday(d)) && diffDays(startOfWeek(r.start, r.wkst), startOfWeek(d, r.wkst)) / 7 % r.every === 0;
    case 'monthly': {
      if ((monthNo(d) - monthNo(r.start)) % r.every) return false;
      const dom = +d.slice(8), last = daysInMonth(+d.slice(0, 4), +d.slice(5, 7) - 1);
      if (r.by === 'date') return r.dates.includes(dom) || (r.dates.includes(-1) && dom === last);
      return r.days.includes(weekday(d)) && (r.nth.includes(Math.ceil(dom / 7)) || (r.nth.includes(-1) && dom + 7 > last));
    }
    case 'yearly': return d.slice(5) === r.start.slice(5) && (+d.slice(0, 4) - +r.start.slice(0, 4)) % r.every === 0;
    case 'shift': return shiftCode(r, d) !== '-';
  }
  return false;
}
export const shiftCode = (r, d) => r.pattern[diffDays(r.start, d) % r.pattern.length];
export const isOn = (set, d) => set.extra.includes(d) || (hits(set.rule, d) && !set.skip.includes(d));

/** Time and label of a set on one day. Shift patterns can have a time per kind of shift. */
export function detail(set, d) {
  const code = set.rule?.type === 'shift' && hits(set.rule, d) ? shiftCode(set.rule, d) : '';
  const own = code && set.rule.times?.[code];
  return { code, name: set.name + (code && code !== 'W' ? `, ${SHIFTS[code].toLowerCase()}` : ''), time: own ? own.time : set.time, minutes: own ? own.minutes : set.minutes };
}
const LIMIT = 3700; // about ten years, enough for a rule that only hits on February 29
/** The next n days, from `from` onward. */
export function nextDays(set, from, n = 1, until = '') {
  const out = [], extra = set.extra.filter(d => d >= from).sort();
  const r = set.rule && !(set.rule.end && set.rule.end < from) ? set.rule : null;
  if (!r) return extra.filter(d => !until || d <= until).slice(0, n);
  let d = extra[0] && extra[0] < r.start && extra[0] >= from ? extra[0] : r.start > from ? r.start : from;
  const stop = [until, r.end && (extra.at(-1) > r.end ? extra.at(-1) : r.end)].filter(Boolean).sort()[0] ?? '';
  for (let i = 0; i < LIMIT && out.length < n; i++, d = addDays(d, 1)) { if (stop && d > stop) break; if (isOn(set, d)) out.push(d); }
  return out;
}
/** null means it goes on without an end. */
export function countDays(set) { if (set.rule && !set.rule.end) return null; return nextDays(set, [set.rule?.start, ...set.extra].filter(Boolean).sort()[0] ?? '2000-01-01', LIMIT).length; }

const plural = (n, unit) => n === 1 ? `every ${unit}` : `every ${n} ${unit}s`;
const ordinal = n => n === -1 ? 'last day' : n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
const sortDays = (days, wkst = 0) => [...days].sort((a, b) => (a - wkst + 7) % 7 - (b - wkst + 7) % 7);
export function describeRule(r, time = '') {
  let s = '';
  if (r.type === 'daily') s = plural(r.every, 'day');
  if (r.type === 'weekly') {
    const d = sortDays(r.days, r.wkst), key = [...r.days].sort().join('');
    const names = key === '12345' ? 'weekday' : key === '0123456' ? 'day' : listText(d.map(i => DAY_NAMES[i]));
    s = r.every === 1 ? `every ${names}` : `every ${r.every} weeks on ${key === '12345' ? 'weekdays' : names === 'day' ? 'every day' : names}`;
  }
  if (r.type === 'monthly') s = (r.by === 'date' ? `on the ${listText(r.dates.map(ordinal))} of ` : `on the ${listText(r.nth.map(n => NTH.find(x => x[0] === n)[1]))} ${listText(sortDays(r.days, r.wkst).map(i => DAY_NAMES[i]))} of `) + plural(r.every, 'month');
  if (r.type === 'yearly') s = `${plural(r.every, 'year')} on ${show(r.start, { month: 'long', day: 'numeric' })}`;
  if (r.type === 'shift') s = `${describePattern(r.pattern)}, over and over`;
  if (time) s += ` at ${showTime(time)}`;
  return s + (r.end ? `, ${showYear(r.start)} to ${showYear(r.end)}` : `, from ${showYear(r.start)}`);
}
export function describePattern(p) {
  const out = []; for (const c of p) { const l = out.at(-1); if (l?.c === c) l.n++; else out.push({ c, n: 1 }); }
  return out.map(({ c, n }) => c === '-' ? `${n} off` : c === 'W' ? `${n} on` : `${n} ${SHIFTS[c].toLowerCase()}${n > 1 ? 's' : ''}`).join(', ');
}
export function describe(set) {
  const bits = [];
  if (set.rule) bits.push(describeRule(set.rule, set.time));
  if (set.extra.length) { const e = [...set.extra].sort(); bits.push(set.rule ? `${e.length} extra` : e.length > 3 ? `${e.length} dates, ${showYear(e[0])} to ${showYear(e.at(-1))}` : listText(e.map(d => show(d)))); }
  if (set.rule && set.skip.length) bits.push(`${set.skip.length} skipped`);
  const t = bits.join('; ') || 'no dates yet'; return t[0].toUpperCase() + t.slice(1) + (set.time && !set.rule ? ` at ${showTime(set.time)}` : '');
}

// ---- Calendar file ----
function rrule(r) {
  const every = r.every > 1 ? `;INTERVAL=${r.every}` : '', wk = `;WKST=${CODES[r.wkst ?? 0]}`;
  if (r.type === 'daily') return `FREQ=DAILY${every}`;
  if (r.type === 'weekly') return `FREQ=WEEKLY${every}${wk};BYDAY=${sortDays(r.days, r.wkst).map(d => CODES[d]).join(',')}`;
  if (r.type === 'yearly') return `FREQ=YEARLY${every}`;
  return `FREQ=MONTHLY${every};` + (r.by === 'date' ? `BYMONTHDAY=${r.dates.join(',')}` : `BYDAY=${r.nth.flatMap(n => r.days.map(d => n + CODES[d])).join(',')}`);
}
/**
 * Events for shared/remind.js. Every rule here has an exact RRULE. A shift pattern becomes one daily
 * rule per working day of the cycle, for example "every 8 days" four times for four on, four off.
 * The first event is always a real, unskipped date, as calendar apps expect.
 */
export function toEvents(set, { notes = true, alert = set.alert } = {}) {
  const out = [], skipped = set.skip.filter(d => !set.extra.includes(d)).sort();
  const base = (d, uid) => { const x = detail(set, d); return { uid, title: x.name, date: d, time: x.time || undefined, minutes: x.minutes, notes: notes ? set.notes : '', alert: alert === '' || alert == null ? null : alertMinutes(alert, x.time) }; };
  const r = set.rule;
  if (r) {
    const parts = r.type === 'shift' ? [...r.pattern].map((c, i) => c !== '-' && { type: 'daily', every: r.pattern.length, start: addDays(r.start, i), end: r.end }).filter(Boolean) : [r];
    parts.forEach((p, i) => {
      const first = nextDays({ rule: p, extra: [], skip: skipped }, p.start, 1)[0]; if (!first) return;
      const e = base(first, `${set.id}-r${i}`);
      e.rrule = rrule(p) + (p.end ? `;UNTIL=${p.end.replace(/-/g, '')}${e.time ? 'T235959' : ''}` : '');
      e.except = skipped.filter(d => d > first && hits(p, d)); out.push(e);
    });
  }
  for (const d of [...new Set(set.extra)].sort()) if (!(hits(r, d) && !skipped.includes(d))) out.push(base(d, `${set.id}-${d}`));
  return out;
}
/** Alert choices are stored as words, because an all-day event starts at midnight. */
export const ALERTS = [['', 'No alert'], ['start', 'At the start (9 am if it lasts all day)'], ['30', '30 minutes before (9 am if it lasts all day)'], ['60', '1 hour before (8 am if it lasts all day)'], ['eve', 'The evening before, at 6 pm']];
export function alertMinutes(a, time) {
  if (a === 'eve') { if (!time) return 360; const [h, m] = time.split(':').map(Number); return h * 60 + m + 360; }
  if (!time) return a === '60' ? -480 : -540;
  return a === 'start' ? 0 : +a;
}

// ---- Checking untrusted sets (links and backups) ----
const whole = (v, min, max, or) => Number.isInteger(v) && v >= min && v <= max ? v : or;
const okDay = d => isDay(d) && d >= '1900-01-01' && d <= '2200-12-31';
export const cleanTime = t => typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t) ? t : '';
export const cleanDays = (v, max = 800) => Array.isArray(v) ? [...new Set(v.slice(0, max).filter(okDay))].sort() : [];
const ints = (v, ok) => Array.isArray(v) ? [...new Set(v.slice(0, 40).filter(ok))] : [];
export function cleanRule(r) {
  if (!r || typeof r !== 'object' || !okDay(r.start)) return null;
  const base = { type: r.type, start: r.start, end: okDay(r.end) && r.end >= r.start ? r.end : '', every: whole(r.every, 1, 99, 1), wkst: whole(r.wkst, 0, 6, 0) };
  const days = ints(r.days, d => Number.isInteger(d) && d >= 0 && d < 7);
  if (r.type === 'daily' || r.type === 'yearly') return base;
  if (r.type === 'weekly') return days.length ? { ...base, days } : null;
  if (r.type === 'monthly') {
    if (r.by === 'date') { const dates = ints(r.dates, d => d === -1 || (Number.isInteger(d) && d >= 1 && d <= 31)); return dates.length ? { ...base, by: 'date', dates } : null; }
    const nth = ints(r.nth, n => n === -1 || (Number.isInteger(n) && n >= 1 && n <= 5)); return nth.length && days.length ? { ...base, by: 'nth', nth, days } : null;
  }
  if (r.type === 'shift' && typeof r.pattern === 'string' && /^[WDEN-]{2,60}$/.test(r.pattern) && /[WDEN]/.test(r.pattern)) {
    const times = {}; for (const c of 'WDEN') { const t = r.times?.[c]; if (t && cleanTime(t.time)) times[c] = { time: t.time, minutes: whole(t.minutes, 5, 1440, 480) }; }
    return { ...base, every: 1, pattern: r.pattern, times };
  }
  return null;
}
/** Keeps "31st" honest: a day no month has is skipped, exactly as calendar apps do it. */
export const skipsMonths = r => r?.type === 'monthly' && (r.by === 'date' ? r.dates.some(d => d > 28) : r.nth.includes(5));
export { day, addDays, addMonths, weekday, diffDays, isDay };

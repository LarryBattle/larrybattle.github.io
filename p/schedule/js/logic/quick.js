// Turns a plain phrase into a date set (or a task). It never guesses silently: every assumption is listed in `notes`.
import { addDays, addMonths, weekday, isDay, daysInMonth, range, startOfWeek } from '../../../shared/dates.js';
import { hits, nextDays, DAY_NAMES, show, showYear } from './rules.js';

const pad = n => String(n).padStart(2, '0');
const MON = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?';
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const DOW = '(?:sun(?:day)?|mon(?:day)?|tue(?:s(?:day)?)?|wed(?:s|nesday)?|thu(?:r(?:s(?:day)?)?)?|fri(?:day)?|sat(?:urday)?)';
const SEP = '(?:\\s*(?:,|/|&|\\+)\\s*(?:and\\s+)?|\\s+and\\s+)';
const DOWS = `${DOW}s?(?:${SEP}${DOW}s?)*`;
const D = '\\d{1,2}(?:st|nd|rd|th)?';
const ORD = '(?:first|second|third|fourth|fifth|last|1st|2nd|3rd|4th|5th)';
const ORDS = `${ORD}(?:${SEP}(?:the\\s+)?${ORD})*`;
/** Dates that name a day exactly, and then weekday words, which may just be part of a name ("Sunday School"). */
const EXACT = `(?:\\d{4}-\\d{2}-\\d{2}|${MON}\\s+${D}(?!\\d|:)(?:,?\\s+\\d{4})?|${D}\\s+(?:of\\s+)?${MON}(?![a-z])(?:\\s+\\d{4})?|\\d{1,2}/\\d{1,2}(?:/\\d{2,4})?|today|tonight|tomorrow|(?:next|this)\\s+${DOW}(?![a-z])|in\\s+\\d+\\s+(?:days?|weeks?|months?))`;
const ONE = `(?:${EXACT}|${DOW}(?![a-z]))`;
const TO = '\\s*(?:-|to|through|thru|until|till|til)\\s*';
const NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, other: 2, second: 2 };
const num = s => NUM[s.toLowerCase()] ?? parseInt(s, 10);
const dow = s => ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].indexOf(s.toLowerCase().slice(0, 3));
const dowList = s => [...new Set((s.match(new RegExp(`\\b${DOW}`, 'gi')) ?? []).map(dow))].sort();
const ordList = s => [...new Set((s.match(new RegExp(ORD, 'gi')) ?? []).map(o => ({ first: 1, second: 2, third: 3, fourth: 4, fifth: 5, last: -1 })[o.toLowerCase()] ?? parseInt(o, 10)))];
const make = (y, m, d) => { const s = `${y}-${pad(m)}-${pad(d)}`; return isDay(s) ? s : ''; };
/** With no year, the next time that day comes around on or after `ref`. */
function monthDay(m, d, ref, year) { if (year) return make(year < 100 ? 2000 + year : year, m, d); const y = +ref.slice(0, 4); for (let i = 0; i < 9; i++) { const s = make(y + i, m, d); if (s && s >= ref) return s; } return ''; }

function readOne(t, { now, dmy, ref = now, notes }) {
  t = t.toLowerCase().trim().replace(/\./g, ''); let m;
  if (isDay(t)) return t;
  if (t === 'today' || t === 'tonight') return now;
  if (t === 'tomorrow') return addDays(now, 1);
  if ((m = /^in\s+(\d+)\s+(day|week|month)/.exec(t))) return m[2] === 'month' ? addMonths(now, +m[1]) : addDays(now, +m[1] * (m[2] === 'week' ? 7 : 1));
  if ((m = new RegExp(`^(${MON})\\s+(\\d{1,2})\\D*(\\d{4})?$`).exec(t))) return monthDay(MONTHS.indexOf(m[1].slice(0, 3)) + 1, +m[2], ref, +m[3]);
  if ((m = new RegExp(`^(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${MON})\\s*(\\d{4})?$`).exec(t))) return monthDay(MONTHS.indexOf(m[2].slice(0, 3)) + 1, +m[1], ref, +m[3]);
  if ((m = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/.exec(t))) {
    let [a, b] = [+m[1], +m[2]]; const swap = a > 12 || (dmy && b <= 12); if (swap) [a, b] = [b, a];
    const s = monthDay(a, b, ref, +m[3]); if (s && +m[1] <= 12 && +m[2] <= 12 && m[1] !== m[2]) notes?.push(`"${t}" was read as ${show(s, { month: 'long', day: 'numeric' })}.`); return s;
  }
  if ((m = new RegExp(`^(next\\s+|this\\s+)?(${DOW})$`).exec(t))) {
    const w = dow(m[2]);
    if (m[1]?.startsWith('next')) { const s = addDays(startOfWeek(now, 1), 7 + (w + 6) % 7); notes?.push(`"Next ${DAY_NAMES[w]}" was read as the one in the coming week, ${show(s)}.`); return s; }
    return addDays(ref, (w - weekday(ref) + 7) % 7);
  }
  return '';
}
/** "Dec 10-14, Jan 3 and Jan 9" to a list of days. */
function readMany(text, ctx) {
  const days = []; let rest = text, bad = false;
  const eat = (re, fn) => { rest = rest.replace(new RegExp(re, 'gi'), (...a) => { const got = fn(...a); if (!got) { bad = true; return ' '; } days.push(...got); return ' \u0001 '; }); };
  const span = (a, b) => { if (!a || !b) return null; if (b < a) return null; const r = range(a, b); return r.length > 400 ? null : r; };
  eat(`\\b(${ONE})${TO}(${ONE})(?!\\d)`, (_, a, b) => { const x = readOne(a, ctx); return x && span(x, readOne(b, { ...ctx, ref: x })); });
  eat(`\\b(${MON})\\s+(${D})${TO}(${D})(?![\\d:/])(?:,?\\s+(\\d{4}))?`, (_, m, a, b, y) => span(readOne(`${m} ${parseInt(a)}${y ? ' ' + y : ''}`, ctx), readOne(`${m} ${parseInt(b)}${y ? ' ' + y : ''}`, ctx)));
  eat(`\\b(${D})${TO}(${D})\\s+(?:of\\s+)?(${MON})(?![a-z])(?:\\s+(\\d{4}))?`, (_, a, b, m, y) => span(readOne(`${m} ${parseInt(a)}${y ? ' ' + y : ''}`, ctx), readOne(`${m} ${parseInt(b)}${y ? ' ' + y : ''}`, ctx)));
  eat(`\\b(${MON})\\s+(${D}(?:${SEP}${D}(?!\\d|:|\\s*(?:am|pm)|\\s+(?:of\\s+)?${MON}))+)`, (_, m, list) => { const r = list.match(/\d{1,2}/g).map(d => readOne(`${m} ${d}`, ctx)); return r.every(Boolean) ? r : null; });
  const one = m => { const x = readOne(m, ctx); return x ? [x] : null; };
  eat(`\\b${EXACT}`, one); if (!days.length && !ctx.noWeekday) eat(`\\b${ONE}`, one);
  return { days: [...new Set(days)].sort(), rest, bad };
}

const clock = (h, m, ap) => { h = +h; m = +(m || 0); if (ap) { if (h < 1 || h > 12) return ''; h = h % 12 + (/p/i.test(ap) ? 12 : 0); } return h < 24 && m < 60 ? `${pad(h)}:${pad(m)}` : ''; };
const mins = t => +t.slice(0, 2) * 60 + +t.slice(3);

/**
 * Returns { set } or { task } or { error }, plus `notes` with every assumption.
 * opts: now 'YYYY-MM-DD', dmy true for day/month order, wkst first day of the week.
 */
export function parseQuick(input, { now, dmy = false, wkst = 0 }) {
  const notes = [], ctx = { now, dmy, notes };
  let s = ' ' + String(input).slice(0, 300).replace(/[–—−]/g, '-').replace(/\s+/g, ' ') + ' ';
  if (!s.trim()) return { empty: true };
  const take = (re, fn) => { const m = new RegExp(re, 'i').exec(s); if (!m) return null; const got = fn(...m); if (got === false) return null; s = s.slice(0, m.index) + ' \u0001 ' + s.slice(m.index + m[0].length); return got ?? true; };
  const isTask = take('^ (?:todo|to do|to-do|task)\\b:?', () => true);
  const set = { name: '', rule: null, extra: [], skip: [], time: '', minutes: 60 };

  // Exceptions first, so their dates are not mistaken for the main ones.
  let skipText = '';
  take(`\\b(?:except(?:\\s+(?:for|on))?|but\\s+not(?:\\s+on)?|skip(?:ping)?|excluding|not\\s+on)\\s+((?:${ONE}|${MON}|${D}|,|&|and|-|to|through|\\s)+)`, (_, t) => { skipText = t; });

  // Times. "4-5:30pm", "at 16:00", "at noon", then a length.
  take('\\b(?:from\\s+|at\\s+)?(\\d{1,2})(?::(\\d\\d))?\\s*(am|pm)?\\s*(?:-|to|until|till)\\s*(\\d{1,2})(?::(\\d\\d))?\\s*(am|pm)\\b', (_, h, m, a, h2, m2, b) => {
    const end = clock(h2, m2, b); let start = clock(h, m, a || b); if (!start || !end) return false;
    if (!a && mins(start) >= mins(end)) start = clock(h, m, /p/i.test(b) ? 'am' : 'pm'); set.time = start; set.minutes = (mins(end) - mins(start) + 1440) % 1440 || 1440;
  }) || take('\\b(?:from\\s+|at\\s+)?(\\d{1,2}):(\\d\\d)\\s*(?:-|to|until|till)\\s*(\\d{1,2}):(\\d\\d)\\b', (_, h, m, h2, m2) => { const a = clock(h, m), b = clock(h2, m2); if (!a || !b) return false; set.time = a; set.minutes = (mins(b) - mins(a) + 1440) % 1440 || 1440; })
    || take('(?:\\bat\\s+|@\\s*|\\b)(\\d{1,2})(?::(\\d\\d))?\\s*(am|pm)\\b', (_, h, m, a) => { const t = clock(h, m, a); if (!t) return false; set.time = t; })
    || take('(?:\\bat\\s+|@\\s*|\\b)(\\d{1,2}):(\\d\\d)\\b', (_, h, m) => { const t = clock(h, m); if (!t) return false; set.time = t; })
    || take('\\b(?:at\\s+)(noon|midday|midnight)\\b', (_, w) => { set.time = w === 'midnight' ? '00:00' : '12:00'; })
    || take('(?:\\bat\\s+|@\\s*)(\\d{1,2})\\b(?!\\s*(?:on|days?|nights?|/|-|:))', (_, h) => { h = +h; if (h > 23) return false; const t = h >= 13 || h === 0 ? clock(h) : clock(h, 0, h >= 8 && h < 12 ? 'am' : 'pm'); set.time = t; notes.push(`"At ${h}" was read as ${h >= 13 ? t : h + (h >= 8 && h < 12 ? ' am' : ' pm')}.`); });
  take('\\bfor\\s+(\\d+(?:\\.\\d+)?|an?|half\\s+an)\\s*(minutes?|mins?|hours?|hrs?|h)\\b', (_, n, u) => { const x = /half/i.test(n) ? .5 : /^a/i.test(n) ? 1 : +n; set.minutes = Math.min(1440, Math.max(5, Math.round(x * (/^m/i.test(u) ? 1 : 60)))); });

  // Repeats.
  let r = null; const rule = o => { r = { start: '', end: '', every: 1, wkst, ...o }; };
  const off = (n, c) => c.repeat(Math.min(30, +n));
  take('\\b2-2-3\\b(?:\\s+(?:shifts?|pattern))?', () => rule({ type: 'shift', pattern: 'WW--WWW--WW---', times: {} }))
    || take('\\b(\\d{1,2})\\s*days?,?\\s*(?:and\\s+)?(\\d{1,2})\\s*nights?,?\\s*(?:and\\s+|then\\s+)?(\\d{1,2})\\s*(?:days?\\s*)?off\\b', (_, a, b, c) => rule({ type: 'shift', pattern: off(a, 'D') + off(b, 'N') + off(c, '-'), times: {} }))
    || take('\\b(\\d{1,2})\\s*(days?|nights?|evenings?)?\\s*on,?\\s*(?:and\\s+|then\\s+|/\\s*|-\\s*)?(\\d{1,2})\\s*(?:days?\\s*)?off\\b', (_, a, w, b) => +a && +b ? rule({ type: 'shift', pattern: off(a, /^n/i.test(w ?? '') ? 'N' : /^e/i.test(w ?? '') ? 'E' : 'W') + off(b, '-'), times: {} }) : false)
    || take(`\\b(?:on\\s+)?(?:the\\s+|every\\s+|each\\s+)*(${ORDS})\\s+(${DOWS})\\s+(?:of|in|each|every)\\s+(?:the\\s+|each\\s+|every\\s+)?(other\\s+)?month\\b`, (_, o, d, other) => rule({ type: 'monthly', by: 'nth', nth: ordList(o), days: dowList(d), every: other ? 2 : 1 }))
    || take(`\\b(?:monthly|(?:every|each)\\s+month)\\s+on\\s+(?:the\\s+)?(${ORDS})\\s+(${DOWS})\\b`, (_, o, d) => rule({ type: 'monthly', by: 'nth', nth: ordList(o), days: dowList(d) }))
    || take('\\b(?:on\\s+)?(?:the\\s+)?last\\s+day\\s+(?:of|in)\\s+(?:the\\s+|each\\s+|every\\s+)?(other\\s+)?month\\b', (_, other) => rule({ type: 'monthly', by: 'date', dates: [-1], every: other ? 2 : 1 }))
    || take(`\\b(?:on\\s+)?(?:the\\s+)?(${D}(?:${SEP}(?:the\\s+)?${D})*)\\s+(?:of|in)\\s+(?:the\\s+|each\\s+|every\\s+)(other\\s+)?month\\b`, (_, l, other) => dates(l, other ? 2 : 1))
    || take(`\\b(?:monthly|(?:every|each)\\s+(other\\s+)?month)\\s+on\\s+(?:the\\s+)?(${D}(?:${SEP}(?:the\\s+)?${D})*)(?!\\s*(?:${MON}))`, (_, other, l) => dates(l, other ? 2 : 1))
    || take(`\\b(?:every|each)\\s+(\\d{1,2}|one|two|three|four|five|six|other|second)\\s+weeks?(?:\\s+on)?(?:\\s+(${DOWS})\\b)?`, (_, n, d) => rule({ type: 'weekly', every: num(n), days: d ? dowList(d) : [] }))
    || take(`\\b(?:bi-?weekly|fortnightly|every\\s+fortnight)(?:\\s+on)?(?:\\s+(${DOWS})\\b)?`, (_, d) => { if (/bi/i.test(_)) notes.push('"Biweekly" was read as every two weeks.'); rule({ type: 'weekly', every: 2, days: d ? dowList(d) : [] }); })
    || take(`\\b(?:every|each)\\s+(?:other|second|2nd)\\s+(${DOWS})\\b`, (_, d) => { if (/second|2nd/i.test(_)) notes.push('Read as every two weeks. For the second one in each month, add "of the month".'); rule({ type: 'weekly', every: 2, days: dowList(d) }); })
    || take(`\\b(?:every|each)\\s+(${ORDS})\\s+(${DOWS})\\b`, (_, o, d) => { notes.push('Read as once in each month.'); rule({ type: 'monthly', by: 'nth', nth: ordList(o), days: dowList(d) }); })
    || take('\\b(?:every|each)\\s+(\\d{1,2}|two|three|four|five|six|other|second)\\s+days?\\b', (_, n) => rule({ type: 'daily', every: num(n) }))
    || take('\\b(?:every|each)\\s+(\\d{1,2}|two|three|four|five|six|other|second)\\s+months?\\b', (_, n) => rule({ type: 'monthly', by: 'date', dates: [], every: num(n) }))
    || take('\\b(?:(?:every|each)\\s+weekday|(?:on\\s+)?weekdays)\\b', () => rule({ type: 'weekly', days: [1, 2, 3, 4, 5] }))
    || take('\\b(?:(?:every|each)\\s+weekend|(?:on\\s+)?weekends)\\b', () => rule({ type: 'weekly', days: [0, 6] }))
    || take('\\b(?:(?:every|each)\\s+day|daily|everyday)\\b', () => rule({ type: 'daily' }))
    || take(`\\b(?:every|each|weekly(?:\\s+on)?)\\s+(${DOWS})\\b`, (_, d) => rule({ type: 'weekly', days: dowList(d) }))
    || take(`(?:\\bon\\s+)?\\b(${DOW}s(?:${SEP}${DOW}s?)*|${DOW}(?:${SEP}${DOW})*${SEP}${DOW}s)\\b`, (_, d) => /days\b/i.test(d) ? rule({ type: 'weekly', days: dowList(d) }) : false)
    || take('\\b(?:weekly|(?:every|each)\\s+week)\\b', () => rule({ type: 'weekly', days: [] }))
    || take('\\b(?:monthly|(?:every|each)\\s+month)\\b', () => rule({ type: 'monthly', by: 'date', dates: [] }))
    || take('\\b(?:yearly|annually|annual|(?:every|each)\\s+year)\\b(?:\\s+on)?', () => rule({ type: 'yearly' }));
  function dates(l, every) { const d = [...new Set(l.match(/\d{1,2}/g).map(Number))]; if (d.some(x => x < 1 || x > 31)) return false; rule({ type: 'monthly', by: 'date', dates: d, every }); }

  if (r) {
    let start = '', end = '', count = 0, step = null;
    // "for 10 weeks" must go before start and end dates.
    take('\\bfor\\s+(?:the\\s+next\\s+)?(\\d{1,3}|two|three|four|five|six|a)\\s+(days?|weeks?|months?|years?)\\b', (_, n, u) => { step = [/^a$/i.test(n) ? 1 : num(n), u[0].toLowerCase()]; })
      || take('\\b(?:for\\s+)?(\\d{1,3})\\s+(?:times|sessions|classes|lessons|games|visits)\\b', (_, n) => { count = +n; });
    take(`\\b(?:starting|starts|beginning|begins|start|from|since)\\s+(?:on\\s+|in\\s+)?(${ONE})`, (_, t) => { start = readOne(t, ctx); return start ? true : false; })
      || take(`\\b(?:starting|beginning|from)\\s+(?:in\\s+)?(${MON})(?![a-z])(?:\\s+(\\d{4}))?`, (_, t, y) => { start = readOne(`${t} 1${y ? ' ' + y : ''}`, ctx); });
    const ref = start || now;
    take(`(?:\\b(?:until|till|til|through|thru|to|ending|ends)|-)\\s+(?:on\\s+|the\\s+)?(${ONE})`, (_, t) => { end = readOne(t, { ...ctx, ref }); return end ? true : false; })
      || take(`\\b(?:until|till|til|through|thru|to|ending|ends)\\s+(?:in\\s+)?(?:the\\s+)?(end\\s+of\\s+)?(${MON})(?![a-z])(?:\\s+(\\d{4}))?`, (_, e, t, y) => {
        const mo = MONTHS.indexOf(t.toLowerCase().slice(0, 3)); let year = +y || +ref.slice(0, 4); if (!y && make(year, mo + 1, daysInMonth(year, mo)) < ref) year++;
        end = make(year, mo + 1, daysInMonth(year, mo)); if (!e) notes.push(`"Until ${t[0].toUpperCase() + t.slice(1)}" was read as the end of that month. Change the end date if you stop sooner.`);
      }) || take('\\b(?:until|till|through)\\s+(?:the\\s+)?(?:end\\s+of\\s+(?:the\\s+|this\\s+)?year|year\'?s?\\s+end)\\b', () => { end = `${ref.slice(0, 4)}-12-31`; });
    const left = readMany(s, { ...ctx, noWeekday: r.type !== 'weekly' || r.days.length > 0 }); // a loose date such as "every 2 weeks, Friday" or "birthday May 4 every year"
    if (left.days.length) {
      const d = left.days[0]; s = left.rest;
      if (r.type === 'weekly' && !r.days.length) { r.days = [weekday(d)]; start ||= d; }
      else if (r.type === 'monthly' && r.by === 'date' && !r.dates.length) { r.dates = [+d.slice(8)]; start ||= d; }
      else start ||= d;
      if (left.days.length > 1) notes.push(`Only ${show(d)} was used as the start.`);
    }
    if (r.type === 'weekly' && !r.days.length) { r.days = [weekday(start || now)]; notes.push(`No weekday was given, so ${DAY_NAMES[r.days[0]]} was used.`); }
    if (r.type === 'monthly' && r.by === 'date' && !r.dates.length) { r.dates = [+(start || now).slice(8)]; notes.push(`No day was given, so day ${r.dates[0]} was used.`); }
    if (r.type === 'yearly' && !start) { start = now; notes.push('No date was given, so today was used.'); }
    r.start = start || now; if (r.type === 'shift' && !start) notes.push(`The pattern starts today, ${show(now)}. Add "starting" and a date if that is wrong.`);
    const first = nextDays({ rule: r, extra: [], skip: [] }, r.start, 1)[0]; if (!first) return { error: 'No dates match that. Check the start and the repeat.', notes };
    if (r.type !== 'shift') r.start = first;
    if (step) end = addDays(step[1] === 'd' ? addDays(r.start, step[0]) : step[1] === 'w' ? addDays(r.start, step[0] * 7) : addMonths(r.start, step[0] * (step[1] === 'y' ? 12 : 1)), -1);
    if (count) end = nextDays({ rule: r, extra: [], skip: [] }, r.start, count).at(-1);
    if (end && end < r.start) return { error: `The end, ${showYear(end)}, is before the first date, ${showYear(r.start)}.`, notes };
    r.end = end; set.rule = r;
  } else {
    // "from Jan 5 to Jan 9" is a span; drop the leading words so only dates remain.
    s = s.replace(new RegExp(`\\b(?:from|on|by|starting)\\s+(?=(?:the\\s+)?${ONE})`, 'gi'), ' ');
    const got = readMany(s, ctx); if (got.bad) return { error: 'One of those dates does not exist or is out of order. Check it and try again.', notes };
    set.extra = got.days; s = got.rest;
  }
  if (skipText) {
    const k = readMany(skipText, { ...ctx, ref: r?.start && r.start < now ? r.start : now }); set.skip = k.days;
    if (set.rule) { const miss = set.skip.filter(d => !hits(set.rule, d)); if (miss.length && miss.length === set.skip.length) notes.push(`${show(miss[0])} was not one of the dates, so skipping it changes nothing.`); set.skip = set.skip.filter(d => hits(set.rule, d)); }
    else { set.extra = set.extra.filter(d => !set.skip.includes(d)); set.skip = []; }
  }
  let name = s.replace(/\u0001/g, ' ').replace(/\s+/g, ' ').trim();
  for (let i = 0; i < 6; i++) name = name.replace(/^(?:[,;:.\-|]|(?:on|at|and|from|by)\s)\s*/i, '').replace(/(?:\s*[,;:\-|]|\s(?:on|at|and|from|is|are|by|the|every|each|of|in))$/i, '').trim();
  if (/^(?:on|at|and|from|the|every|each|by|of|in)$/i.test(name)) name = '';
  set.name = name && name[0].toUpperCase() + name.slice(1);
  if (isTask) return set.name ? { task: { text: set.name, day: set.extra[0] ?? (set.rule ? set.rule.start : '') }, notes: set.rule ? ['Tasks do not repeat. The first date was used.'] : notes } : { error: 'Type what the task is.', notes };
  if (!set.rule && !set.extra.length) return { error: 'Add a day, such as "Friday", "Jan 5 to 9" or "every Tuesday until June".', name: set.name, notes };
  return { set, notes };
}

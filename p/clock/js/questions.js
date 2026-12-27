// Builds and marks questions. A question is always rebuilt from a small `ref`, { id, seed, … },
// so saved work stays tiny and an imported file cannot smuggle in odd content.
import { seeded, shuffle } from '../../shared/srs.js';
import { iso, day as dateOf, addDays, daysInMonth, weekday, fmt } from '../../shared/dates.js';
import { KINDS, ALL_IDS, TOWNS, kindOf } from './levels.js';
import { HALF, DAY, mod, digital, words, spoken, dayTime, period, hourOf, minuteOf, explain, length, between, jumps, parseTime, parseLength } from './time.js';

export const newSeed = () => Math.floor(Math.random() * 1e9);
export const FULL = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' };
export const MONTH_DAY = { month: 'long', day: 'numeric' };
const date = (s, o = FULL) => fmt(s, o, 'en-US');
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
/** A safe ref, or null. */
export function cleanRef(r) {
  if (!r || !int(r.seed, 0, 1e9)) return null;
  if (r.id === 'own') return int(r.day, 0, DAY - 1) && typeof r.name === 'string' ? { id: 'own', seed: r.seed, day: r.day, name: r.name.slice(0, 80), key: String(r.key ?? '').slice(0, 20), face: r.face === true } : null;
  if (!ALL_IDS.includes(r.id)) return null;
  return /^cal/.test(r.id) ? { id: r.id, seed: r.seed, y: int(r.y, 1970, 2200) ? r.y : 2027 } : { id: r.id, seed: r.seed };
}

/** Wrong answers that match real mistakes: next hour, to/past mixed up, hands swapped, counting slips. */
export function slips(t, random, apart = 1) {
  const m = minuteOf(t), h = mod(t, HALF) - m, grain = m % 5 ? 1 : m % 15 ? 5 : m % 30 ? 15 : 30;
  const swapped = mod(Math.round(m / 5) % 12 * 60 + Math.round(mod(t, HALF) / 60 * 5 / grain) * grain % 60, HALF);
  const list = m === 0 ? shuffle([60, -60, 120, -120, 180], random).map(x => t + x)
    : m === 30 ? [t + 60, h, t - 60, t + 120]
      : [m > 30 ? t + 60 : t - 60, h + 60 - m, ...shuffle([swapped, t + grain, t - grain, m > 30 ? t - 60 : t + 60, t + (grain === 1 ? 5 : grain * 2)], random)];
  return [...new Set(list.map(x => mod(x, HALF)))].filter(x => x !== t && Math.min(mod(x - t, HALF), mod(t - x, HALF)) >= apart);
}
const three = (right, wrong, random) => shuffle([right, ...[...new Set(wrong)].filter(x => x !== right).slice(0, 2)], random);

export function build(ref, { past = 'past' } = {}) {
  const random = seeded(`${ref.id}:${ref.seed}`), pick = list => list[Math.floor(random() * list.length)], kind = kindOf(ref.id), k = KINDS[kind], ask = ref.id.split('.')[1];
  const town = pick(TOWNS), say = t => words(t, past);
  const base = { id: ref.id, kind, town, level: k?.level ?? 0 };
  if (ref.id === 'own') {
    const t = mod(ref.day, HALF);
    return { ...base, ask: 'read', t, day: ref.face ? undefined : ref.day, label: ref.name, prompt: ref.name, options: three(t, slips(t, random), random).map(v => ({ v, text: digital(v) })), type: 'time' };
  }
  if (k?.m) {
    const t = Math.floor(random() * 12) * 60 + pick(k.m), b = { ...base, t, type: 'time' };
    if (ask === 'read') return { ...b, ask, label: `Train to ${town}`, prompt: 'What time does this train leave?', options: three(t, slips(t, random), random).map(v => ({ v, text: digital(v) })) };
    if (ask === 'set') { const inWords = random() < .6; return { ...b, ask, grain: k.grain, label: `Train to ${town}`, prompt: `Set the clock to ${inWords ? say(t) : digital(t)}.`, start: t === 0 ? 360 : 0 }; }
    if (random() < .5) return { ...b, ask: 'words', label: `Train to ${town}`, prompt: 'How do you say this time?', options: three(t, slips(t, random), random).map(v => ({ v, text: say(v) })) };
    return { ...b, ask: 'pick', label: `Train to ${town}`, prompt: `Which clock shows ${say(t)}?`, options: three(t, slips(t, random, 5), random).map(v => ({ v, clock: v })) };
  }
  if (k) {
    // Trips of 10 minutes to 3 hours. A third pass noon and a tenth pass midnight.
    const trip = 5 * (2 + Math.floor(random() * 35)), where = random();
    const back = 5 * (1 + Math.floor(random() * Math.max(1, trip / 5 - 1)));
    const from = where < .33 ? HALF - back : where < .45 ? mod(-back, DAY) : 5 * (72 + Math.floor(random() * 170));
    const to = mod(from + trip, DAY), b = { ...base, ask: 'sum', from, to, trip, label: `Train to ${town}` };
    const day = v => ({ v, text: dayTime(v) });
    if (kind === 'gap') return { ...b, type: 'length', answer: trip, prompt: `The train leaves at ${dayTime(from)} and arrives at ${dayTime(to)}. How long is the trip?`, options: three(trip, shuffle([trip + 60, trip > 60 ? trip - 60 : trip + 15, trip + 10, trip > 15 ? trip - 10 : trip + 5], random), random).map(v => ({ v, text: length(v) })) };
    const right = kind === 'arrive' ? to : from, wrong = shuffle([right + 60, right - 60, right + 10, right - 10, right + HALF], random).map(x => mod(x, DAY));
    return { ...b, type: 'day', answer: right, prompt: kind === 'arrive' ? `The train leaves at ${dayTime(from)}. The trip takes ${length(trip)}. When does it arrive?` : `The train arrives at ${dayTime(to)}. The trip took ${length(trip)}. When did it leave?`, options: three(right, wrong, random).map(day) };
  }
  const c = { ...base, ask: 'choice', type: 'choice' };
  if (kind === 'cal') {
    const y = ref.y ?? 2027, m = Math.floor(random() * 12), n = daysInMonth(y, m), d = iso(new Date(y, m, 1 + Math.floor(random() * n), 12)), text = v => ({ v, text: date(v, MONTH_DAY) });
    if (ask === 'pick') return { ...c, ask: 'date', page: [y, m], answer: d, prompt: `Find ${date(d)}.` };
    if (ask === 'dow') { const w = weekday(d); return { ...c, page: [y, m], mark: d, answer: w, prompt: `What day of the week is ${date(d, MONTH_DAY)}?`, options: [w, ...shuffle(DAYS.map((_, i) => i).filter(i => i !== w), random).slice(0, 2)].sort((a, b) => a - b).map(v => ({ v, text: DAYS[v] })) }; }
    if (ask === 'next') { const add = 2 + Math.floor(random() * 9), right = addDays(d, add); return { ...c, page: [y, m], mark: d, from: d, add, answer: right, prompt: `Today is ${date(d, { weekday: 'long', month: 'long', day: 'numeric' })}. What is the date ${add} days from now?`, options: three(right, [addDays(right, 1), addDays(right, -1)], random).sort().map(text) }; }
    if (ask === 'days') { const mm = random() < .4 ? 1 : m, yy = mm === 1 ? y + Math.floor(random() * 4) : y; return { ...c, year: yy, month: mm, answer: daysInMonth(yy, mm), prompt: `How many days are in ${date(iso(new Date(yy, mm, 1, 12)), { month: 'long', year: 'numeric' })}?`, options: [28, 29, 30, 31].map(v => ({ v, text: String(v) })) }; }
    const [mo, da, ye] = [date(d, { month: 'long' }), String(dateOf(d).getDate()), String(y)], which = pick([['month', mo], ['day of the month', da], ['year', ye]]);
    return { ...c, date: d, answer: which[1], prompt: `Look at this date: ${date(d, { month: 'long', day: 'numeric', year: 'numeric' })}. Which part is the ${which[0]}?`, part: which[0], options: [mo, da, ye].map(v => ({ v, text: v })) };
  }
  if (ask === 'part') {
    const i = Math.floor(random() * 3), [a, b] = [[360, 700], [750, 1000], [1080, 1420]][i], at = a + 5 * Math.floor(random() * ((b - a) / 5 + 1));
    return { ...c, at, answer: i, prompt: `When is ${dayTime(at)}?`, options: ['In the morning', 'In the afternoon', 'In the evening or at night'].map((text, v) => ({ v, text })) };
  }
  if (ask === 'later') {
    let a = 5 * Math.floor(random() * 288), b = 5 * Math.floor(random() * 288); while (Math.abs(a - b) < 30) b = 5 * Math.floor(random() * 288);
    return { ...c, answer: Math.max(a, b), pair: [Math.min(a, b), Math.max(a, b)], prompt: 'These are two times on the same day. Which is later?', options: [a, b].map(v => ({ v, text: v === 0 ? '12:00 am' : v === HALF ? '12:00 pm' : dayTime(v) })) };
  }
  const at = 5 * Math.floor(random() * 288), h = hourOf(at), m = minuteOf(at), wantHour = random() < .5, shown = `${digital(at)} ${period(at)}`, mm = String(m).padStart(2, '0');
  return { ...c, at, answer: wantHour ? 'h' : 'm', wantHour, prompt: `The time is ${shown}. Which part tells the ${wantHour ? 'hour' : 'minutes'}?`, options: [{ v: 'h', text: `${h}, before the dots` }, { v: 'm', text: `${mm}, after the dots` }] };
}
export const answerOf = q => q.type === 'time' ? q.t : q.answer;
export const answerText = q => q.type === 'time' ? digital(q.t) : q.type === 'day' ? dayTime(q.answer) : q.type === 'length' ? length(q.answer) : q.ask === 'date' ? date(q.answer) : q.options.find(o => o.v === q.answer).text;

/** Turns typed or heard text into a value to mark. { v, half } or { error }. */
export function read(q, text, heard = false) {
  if (q.type === 'length') { const v = parseLength(text); return v === null ? { error: 'Write a length of time, like 1 hour 25 minutes or 85 minutes.' } : { v }; }
  const p = parseTime(text, heard);
  if (!p) { const s = String(text).trim(); return { error: !s ? 'Write a time first, like 3:45 or quarter to four.' : /^\d{1,2}:\d$/.test(s) ? 'Use two digits for the minutes, like 3:05.' : /^\d{1,2}[:.]?\d{2}/.test(s) ? 'There is no such time. Hours go up to 12 and minutes go up to 59.' : 'That does not look like a time. Try 3:45 or quarter to four.' }; }
  return { v: p.t, half: p.half, typed: true };
}
/** { ok, hint }. The hint never gives the answer. */
export function judge(q, given) {
  const { v, half = '', typed = false } = typeof given === 'object' && given ? given : { v: given };
  if (q.type === 'day') {
    const ok = typed ? v === mod(q.answer, HALF) && (!half || half === period(q.answer)) : v === q.answer;
    if (ok) return { ok };
    if (mod(v, HALF) === mod(q.answer, HALF)) return { ok, hint: 'The numbers are right. Check am and pm: 12 noon starts pm, and 12 midnight starts am.' };
    const s = jumps(q.from, q.trip)[0], left = q.kind === 'left';
    return { ok, hint: left ? 'Count backward from the arrival time. Take off the whole hours first, then the minutes.' : q.from % 60 && s.add === 60 - q.from % 60 ? `Go to the next whole hour first. From ${dayTime(q.from)} that takes ${length(s.add)}. What is left to add?` : 'Add the whole hours first, then the minutes.' };
  }
  if (q.type === 'length') return v === q.answer ? { ok: true } : { ok: false, hint: q.from % 60 ? `Count to the next whole hour first. How many minutes is that from ${dayTime(q.from)}? Then count on to ${dayTime(q.to)}.` : 'Count the whole hours first, then the minutes left over.' };
  if (q.type === 'time') {
    // Typed "3:45 pm" is fine on a plain clock face, unless the question is about a known part of the day.
    if (v === q.t) return q.day !== undefined && half && half !== period(q.day) ? { ok: false, hint: `The clock is right. Check am and pm.` } : { ok: true };
    return { ok: false, hint: timeHint(v, q.t, q.ask) };
  }
  if (v === q.answer) return { ok: true };
  return { ok: false, hint: { 'cal.pick': 'Check the number, and look at the day name at the top of its column.', 'cal.dow': 'Find the ringed date, then slide up its column to the day name.', 'cal.next': 'Start on the ringed date. The day after it counts as 1.', 'cal.days': 'Use your knuckles: knuckles are long months, gaps are short ones. February is the odd one out.', 'cal.part': 'Months have names. A year has four digits here.', 'ampm.part': 'am runs from midnight to noon. pm runs from noon to midnight.', 'ampm.later': 'Every am time comes before every pm time. 12:00 am starts the day and 12:00 pm is noon.', 'ampm.digits': 'Hours come first, then two dots, then minutes.' }[q.id] };
}
export function timeHint(given, t, ask = 'read') {
  const m = minuteOf(t), gm = minuteOf(given), h = hourOf(t), gh = hourOf(given), up = mod(given - t, HALF);
  if (ask === 'set' || ask === 'pick') {
    if (gm === m) return ask === 'set' ? 'The long hand is right. Check which number the short hand should have reached.' : 'The long hand is right on that one. Look at the short hand again.';
    if (gm === mod(60 - m, 60)) return 'Check “to” and “past”. Past is on the right side of the clock. To is on the left side.';
    if (gh === h) return 'The hour is right. Now look at the long hand and count by fives from 12.';
    return ask === 'set' ? 'Put the long hand in place first. Then check the short hand.' : 'Look at the long hand first, then the short hand.';
  }
  if (up === 60 && m > 0) return m >= 30 ? 'The short hand is on its way to that number but has not reached it. Which number did it pass last?' : 'Which number did the short hand pass last? Use that one.';
  if (gm === m) return 'The minutes are right. Look at the short hand again. Which number did it reach last?';
  if (gm === mod(60 - m, 60)) return 'Check the direction. Minutes count from 12, going to the right.';
  if (Math.round(gm / 5) % 12 === Math.round(mod(t, HALF) / 60) % 12 && gh % 12 === Math.round(m / 5) % 12) return 'The hands got swapped. The short hand tells the hour and the long hand tells the minutes.';
  if (gh === h) return m % 5 ? 'The hour is right. For the minutes, count by fives, then add the small marks.' : 'The hour is right. For the minutes, start at 12 and count by fives.';
  return 'Start with the short hand: which number did it reach last? Then count the minutes with the long hand.';
}
/** What to show once the question is over. */
export function teach(q, past = 'past') {
  if (q.type === 'time') { const e = explain(q.t, past); return { hands: true, hour: e.hour, minute: e.minute, text: e.both }; }
  if (q.type === 'day' || q.type === 'length') {
    const over = (q.from < HALF && q.from + q.trip >= HALF) ? ' The trip reaches noon, so am changes to pm.' : q.from + q.trip >= DAY ? ' The trip reaches midnight, so pm changes to am and a new day begins.' : '';
    return { from: q.from, jumps: jumps(q.from, q.trip), text: `${dayTime(q.from)} to ${dayTime(q.to)} is ${length(q.trip)}.${over}` };
  }
  const y = q.year;
  return { text: { 'cal.pick': () => `${date(q.answer)}.`, 'cal.dow': () => `${date(q.mark, MONTH_DAY)} is in the ${DAYS[q.answer]} column.`, 'cal.next': () => `${date(q.from, MONTH_DAY)} plus ${q.add} days is ${date(q.answer, { weekday: 'long', month: 'long', day: 'numeric' })}.${q.from.slice(5, 7) !== q.answer.slice(5, 7) ? ` ${date(q.from, { month: 'long' })} has ${daysInMonth(+q.from.slice(0, 4), +q.from.slice(5, 7) - 1)} days, so you go into the next month.` : ''}`, 'cal.days': () => q.month === 1 ? (q.answer === 29 ? `${y} is a leap year, so February has 29 days. That happens about every four years.` : `February has 28 days in ${y}. It gets 29 only in a leap year.`) : `It has ${q.answer} days. April, June, September and November have 30. February is short. All the others have 31.`, 'cal.part': () => `The ${q.part} is ${q.answer}.`, 'ampm.part': () => `${dayTime(q.at)} is ${['in the morning', 'in the afternoon', 'in the evening or at night'][q.answer]}. am means before noon and pm means after noon.`, 'ampm.later': () => `${dayTime(q.pair[1])} is later than ${dayTime(q.pair[0])}.`, 'ampm.digits': () => 'Hours come before the two dots. Minutes come after them.' }[q.id]() };
}
/** Read-aloud text for the question. Never includes the answer. */
export const sayQuestion = q => q.prompt.replace(/\b(\d{1,2}):(\d{2})\b/g, (_, h, m) => spoken((h % 12) * 60 + +m));

/** Questions for a printed sheet, the same every time for the same settings. */
export function worksheet({ level, kind, count, seed }) {
  const random = seeded(`sheet:${level}:${seed}`), out = [], seen = new Set(), kinds = Object.keys(KINDS).filter(k => KINDS[k].level === level);
  for (let i = 0; out.length < count && i < 2000; i++) {
    const id = `${kinds[out.length % kinds.length]}.${level === 6 ? 'sum' : 'read'}`, q = build({ id, seed: Math.floor(random() * 1e9) }), key = level === 6 ? q.prompt : q.t;
    if (seen.has(key)) continue; seen.add(key); out.push({ ...q, draw: level < 6 && (kind === 'draw' || (kind === 'mix' && out.length % 2 === 1)) });
  }
  return out;
}
export { between };

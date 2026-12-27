// Clock arithmetic and wording. No Vue and no page access, so Node can test it.
// `t`   minutes on a 12-hour face, 0 to 719. 0 is twelve o'clock.
// `day` minutes since midnight, 0 to 1439. Never outside that range.
export const HALF = 720, DAY = 1440;
export const mod = (n, m) => ((n % m) + m) % m;
export const face = n => mod(Math.round(n), HALF);
export const hourOf = t => Math.floor(mod(t, HALF) / 60) || 12;
export const minuteOf = t => mod(t, 60);
/** Degrees clockwise from the 12. The hour hand creeps on with every minute. */
export const angles = t => ({ hour: mod(t, HALF) * 0.5, minute: mod(t, 60) * 6 });
const two = n => String(n).padStart(2, '0');
export const digital = t => `${hourOf(t)}:${two(minuteOf(t))}`;
export const period = day => mod(day, DAY) < HALF ? 'am' : 'pm';
/** '3:45 pm', '12:00 noon', '12:00 midnight'. */
export const dayTime = day => { const d = mod(day, DAY); return d === 0 ? '12:00 midnight' : d === HALF ? '12:00 noon' : `${digital(d)} ${period(d)}`; };
export const partOfDay = day => { const d = mod(day, DAY); return d < 300 ? 'at night' : d < 720 ? 'in the morning' : d < 1020 ? 'in the afternoon' : d < 1260 ? 'in the evening' : 'at night'; };
/** '15:45' for <input type=time>. */
export const inputValue = day => `${two(Math.floor(mod(day, DAY) / 60))}:${two(mod(day, 60))}`;
export const fromInput = s => { const m = /^([01]\d|2[0-3]):([0-5]\d)/.exec(s); return m ? +m[1] * 60 + +m[2] : null; };

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty'];
export const number = n => n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '');
const hourWord = h => number(mod(h - 1, 12) + 1);
/** 'quarter to four'. `past` may be 'past' or 'after'. */
export function words(t, past = 'past') {
  const h = hourOf(t), m = minuteOf(t);
  if (m === 0) return `${hourWord(h)} o’clock`;
  if (m === 30) return `half past ${hourWord(h)}`;
  const n = m < 30 ? m : 60 - m, amount = n === 15 ? 'quarter' : n % 5 ? `${number(n)} ${n === 1 ? 'minute' : 'minutes'}` : number(n);
  return m < 30 ? `${amount} ${past} ${hourWord(h)}` : `${amount} to ${hourWord(h + 1)}`;
}
/** 'three forty-five', 'three oh five'. */
export const spoken = t => { const h = hourWord(hourOf(t)), m = minuteOf(t); return m === 0 ? `${h} o’clock` : m < 10 ? `${h} oh ${number(m)}` : `${h} ${number(m)}`; };

/** Where the hands point, without saying the time. Used as the clock's text for screen readers. */
export function describe(t) {
  const h = hourOf(t), m = minuteOf(t), next = h % 12 + 1, n = Math.floor(m / 5) || 12, extra = m % 5;
  const hour = m === 0 ? `points straight at ${h}` : m < 20 ? `is a little past ${h}` : m <= 40 ? `is about halfway between ${h} and ${next}` : `is almost at ${next}`;
  return `The short hour hand ${hour}. The long minute hand ${extra ? `is ${extra} small ${extra === 1 ? 'mark' : 'marks'} past ${n}` : `points at ${n}`}.`;
}
/** Teaching text for each hand. */
export function explain(t, past = 'past') {
  const h = hourOf(t), m = minuteOf(t), next = h % 12 + 1, n = Math.floor(m / 5), extra = m % 5;
  const hour = m === 0 ? `It points straight at ${h}, so it is exactly ${h} o’clock.` : m > 30 ? `It is close to ${next} but has not reached it. The hour is still ${h}.` : `It has gone past ${h} and is on its way to ${next}. The hour is ${h}.`;
  const minute = m === 0 ? 'It points at 12. That means zero minutes: a new hour has just begun.'
    : !extra ? `It points at ${n}. Count by fives: ${n} × 5 = ${m} minutes.`
      : n === 0 ? `It is ${extra} small ${extra === 1 ? 'mark' : 'marks'} past 12. That is ${extra} ${extra === 1 ? 'minute' : 'minutes'}.`
        : `It is ${extra} small ${extra === 1 ? 'mark' : 'marks'} past ${n}. ${n} × 5 = ${n * 5}, and ${extra} more makes ${m} minutes.`;
  const both = m > 30 ? `${digital(t)} is also “${words(t, past)}”, because ${60 - m} more ${60 - m === 1 ? 'minute makes' : 'minutes make'} ${next} o’clock.` : `${digital(t)} is also “${words(t, past)}”.`;
  return { hour, minute, both: m === 0 ? `We write ${digital(t)} and say “${words(t)}”.` : both };
}

const WORD = {}; for (let i = 0; i < 60; i++) { WORD[number(i)] = i; WORD[number(i).replace('-', ' ')] = i; }
WORD.oh = 0;
/** 'forty five' or '45' to 45, or null. */
function count(s) { s = s.trim().replace(/-/g, ' ').replace(/\s+/g, ' '); return /^\d{1,2}$/.test(s) ? +s : WORD[s] ?? null; }
const SOUNDS = [[/\bfor\b/g, 'four'], [/\b(won)\b/g, 'one'], [/\bate\b/g, 'eight'], [/\btoo\b/g, 'to'], [/\b(quarter|half|minutes?) (2|two)\b/g, '$1 to']];
/**
 * Reads what a person typed or said: '3:45', '03:45', '345', '15:45', 'quarter to four', 'three forty-five', 'noon'.
 * Returns { t, half } where half is 'am', 'pm' or '' when not given, or null when it is not a real time.
 */
export function parseTime(text, heard = false) {
  let s = String(text ?? '').toLowerCase().replace(/[’`]/g, "'").replace(/[.,!?]+$/, '').replace(/\s+/g, ' ').trim(); if (!s || s.length > 60) return null;
  if (heard) for (const [a, b] of SOUNDS) s = s.replace(a, b);
  s = s.replace(/^(it is|it's|its|at)\s+/, '');
  let half = ''; const strip = (re, v) => { if (re.test(s)) { half = v; s = s.replace(re, '').trim(); } };
  s = s.replace(/(\d)(?=[ap]\.?m\.?$)/, '$1 '); // '3pm' to '3 pm'
  strip(/\s*(\ba\.?\s?m\.?|\bin the morning)$/, 'am'); if (!half) strip(/\s*(\bp\.?\s?m\.?|\bin the (afternoon|evening))$/, 'pm'); s = s.replace(/ at night$/, '');
  if (/^(12(:00)? |twelve )?(noon|midday)$/.test(s)) return half ? null : { t: 0, half: 'pm' };
  if (/^(12(:00)? |twelve )?midnight$/.test(s)) return half ? null : { t: 0, half: 'am' };
  const make = (h, m) => {
    if (h === null || m === null || !(h >= 0 && h <= 23 && m >= 0 && m <= 59)) return null;
    if (half && (h === 0 || h > 12)) return null;
    return { t: (h % 12) * 60 + m, half: half || (h > 12 ? 'pm' : h === 0 ? 'am' : '') };
  };
  let m = /^(\d{1,2})\s?[:.h]\s?(\d{2})$/.exec(s) ?? /^(\d{1,2}) (\d{2})$/.exec(s) ?? /^(\d{1,2})(\d{2})$/.exec(s); if (m) return make(+m[1], +m[2]);
  // 'quarter to four'
  m = /^(?:a |an )?(.+?)\s?(?:minutes?|mins?)?\s?\b(past|after|to|till|til|until|before|of)\b (.+)$/.exec(s);
  if (m) {
    const n = m[1] === 'quarter' ? 15 : m[1] === 'half' ? 30 : count(m[1]);
    let to = m[3].replace(/\s?o'? ?clock$/, '').replace(/:00$/, ''), h = /^(noon|midday|midnight)$/.test(to) ? 12 : count(to);
    if (/midnight/.test(to) || /noon|midday/.test(to)) { if (half) return null; const before = !/past|after/.test(m[2]), night = to === 'midnight'; half = night === before ? 'pm' : 'am'; }
    if (n === null || h === null || h < 1 || h > 12 || n < 1 || n > 59) return null;
    return /past|after/.test(m[2]) ? make(h, n) : make(h === 1 ? 12 : h - 1, 60 - n);
  }
  m = /^half (.+)$/.exec(s); if (m) { const h = count(m[1]); return h >= 1 && h <= 12 ? make(h, 30) : null; }
  m = /^(.+?)\s?o'? ?clock$/.exec(s); if (m) { const h = count(m[1].replace(/:00$/, '')); return h >= 1 && h <= 12 ? make(h, 0) : null; }
  const one = count(s); if (one !== null) return one >= 1 && one <= 12 ? make(one, 0) : null;
  // 'three forty-five', 'three oh five'
  m = /^(\S+) (.+)$/.exec(s.replace(/-/g, ' ')); if (!m) return null;
  const h = count(m[1]), rest = m[2].replace(/^(oh|o|zero) /, '0 '); let min = null;
  if (rest.startsWith('0 ')) { const x = count(rest.slice(2)); if (x !== null && x >= 0 && x <= 9) min = x; } else { const x = count(rest); if (x >= 10) min = x; }
  return h >= 1 && h <= 12 ? make(h, min) : null;
}

/** '1 hour 25 minutes'. */
export const length = n => { const h = Math.floor(n / 60), m = n % 60; return [h && `${h} ${h === 1 ? 'hour' : 'hours'}`, m && `${m} ${m === 1 ? 'minute' : 'minutes'}`].filter(Boolean).join(' ') || '0 minutes'; };
/** '1 hour 25 minutes', '1h 25m', '1:25', '85', 'an hour and a half'. Minutes, or null. */
export function parseLength(text) {
  let s = String(text ?? '').toLowerCase().replace(/[.,!?]+$/, '').replace(/-/g, ' ').replace(/\s+/g, ' ').trim(); if (!s || s.length > 60) return null;
  s = s.replace(/^half an hour$/, '30').replace(/^(a )?quarter of an hour$/, '15');
  if (/^\d{1,3}$/.test(s)) return +s;
  let m = /^(\d{1,2}):([0-5]\d)$/.exec(s); if (m) return +m[1] * 60 + +m[2];
  m = /^(an|a|one|1) hour and a half$/.exec(s); if (m) return 90;
  m = /^(.+?) and a half hours$/.exec(s); if (m) { const h = count(m[1]); return h === null ? null : h * 60 + 30; }
  m = /^(?:(.+?)\s?(?:hours?|hrs?|h)\b\s?(?:and )?)?(?:(.+?)\s?(?:minutes?|mins?|m)?)?$/.exec(s.replace(/(\d)(h|m)(?=\d|\b|\s|$)/g, '$1 $2 ').replace(/\s+/g, ' ').trim()); if (!m) return null;
  const h = m[1] === undefined ? 0 : /^an?$/.test(m[1]) ? 1 : count(m[1]), n = m[2] === undefined ? 0 : /^\d{1,3}$/.test(m[2]) ? +m[2] : count(m[2]);
  return h === null || n === null || (m[1] === undefined && m[2] === undefined) ? null : h * 60 + n;
}
/** Minutes from one time of day to the next time it is `to`. Works past noon and midnight. */
export const between = (from, to) => mod(to - from, DAY);
/** Steps a person can add up: to the next whole hour, whole hours, then the rest. */
export function jumps(from, minutes) {
  const out = []; let at = from, left = minutes; const go = n => { if (n > 0) { at += n; left -= n; out.push({ add: n, at: mod(at, DAY) }); } };
  if (from % 60) go(Math.min(left, 60 - from % 60)); go(Math.floor(left / 60) * 60); go(left); return out;
}

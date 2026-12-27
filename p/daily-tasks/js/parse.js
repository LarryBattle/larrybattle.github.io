// Turns a plain sentence into a task, and a task back into a sentence.
// Pure functions: no screen, no saved data. Test with: node tests/parse.test.js
import { GUESS } from './defaults.js';

export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY = '(?:sun(?! ?(?:cream|screen|hat|glasses))|mon|tues?|wed(?:nes)?|thu(?:rs?)?|fri|sat(?:ur)?)(?:days?)?';
const FULL_DAY = '(?:sun|mon|tues|wednes|thurs|fri|satur)days?';
const dayNumber = word => ['su', 'mo', 'tu', 'we', 'th', 'fr', 'sa'].indexOf(word.toLowerCase().slice(0, 2));
export const dateKey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const clockText = m => {
  m = ((Math.floor(m) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  return (h % 12 || 12) + ':' + String(m % 60).padStart(2, '0') + (h < 12 ? ' am' : ' pm');
};
// Evening begins when daytime ends, even if the evening routine itself only takes the last ten minutes before bed.
export const eveningBegins = times => Math.min(times.evening.start, Math.max(times.day.end, times.morning.end + 60));
export const guess = name => { const g = GUESS.find(([words]) => words.test(name)); return { icon: g?.[1] ?? 'star', room: g?.[2] ?? 'bed' }; };

// times = the audience's { morning, day, evening } windows, used to place a clock time in a part of the day.
export function parseTask(text, times, now = new Date()) {
  let rest = ' ' + text.replace(/^[\s\-*•☐✓]+(\[.?\])?/, '').replace(/\s+/g, ' ') + ' ';
  const out = {};
  const take = (regex, use) => { const m = rest.match(regex); if (m && use(m) !== false) rest = rest.replace(m[0], ' '); return !!m; };

  // Part of the day
  take(/ (tonight|this evening) /i, () => { out.part = 'evening'; out.on = dateKey(now); })
    || take(/ (?:after school|(?:in the|during the|this|every) (?:daytime|day|afternoon)|afternoon(?= *$)) /i, m => { if (/every day/i.test(m[0])) return false; out.part = 'day'; })
    || take(/ (?:(?:in the|every|each|this) )?morning(?= *$| at | for | on |:| \()/i, () => { out.part = 'morning'; })
    || take(/ (?:in the morning|every morning|this morning) /i, () => { out.part = 'morning'; })
    || take(/ (?:before bed|at night|(?:in the |every |each )evening|evening(?= *$| at | for | on |:)|night(?= *$)) ?/i, () => { out.part = 'evening'; });

  // How long
  take(/ \(?(?:for )?(?:half an hour|half hour)\)? /i, () => { out.min = 30; })
    || take(/ \(?(?:for )?an hour\)? /i, () => { out.min = 60; })
    || take(/ \(?(?:for )?(\d+(?:\.\d+)?) ?(hours?|hrs?|h|minutes?|mins?|m)\.?\)? /i, m => { out.min = Math.round(m[1] * (/^h/i.test(m[2]) ? 60 : 1)); })
    || take(/ for (\d{1,3})(?= )/i, m => { out.min = +m[1]; });
  if (out.min != null) out.min = Math.min(600, Math.max(1, out.min));

  // Which days
  take(/ (?:every day|daily) /i, () => { out.days = null; })
    || take(/ (?:on |every )?weekdays /i, () => { out.days = [1, 2, 3, 4, 5]; })
    || take(/ (?:on |every )?weekends? /i, () => { out.days = [0, 6]; })
    || ([...rest.matchAll(/ today(?= )/gi)].some(m => !/for$/i.test(rest.slice(0, m.index))) && take(/ today /i, () => { out.on = dateKey(now); }))
    || take(/ tomorrow /i, () => { const d = new Date(now); d.setDate(d.getDate() + 1); out.on = dateKey(d); })
    || take(new RegExp(` (?:(?:on|every) ${DAY}(?:(?: ?, ?(?:and )?| and | & | )${DAY})*|${FULL_DAY}(?:(?: ?, ?(?:and )?| and | & | )${FULL_DAY})*)(?= |,)`, 'i'),
      m => { out.days = [...new Set(m[0].match(new RegExp('\\b' + DAY + '\\b', 'gi')).map(dayNumber))].sort(); });
  if (!out.part) take(/ (morning|evening|afternoon) /i, m => { if (out.days || out.on) out.part = m[1].toLowerCase() === 'afternoon' ? 'day' : m[1].toLowerCase(); else return false; });

  // What time. "at 4" means the afternoon; "at 8" means the morning unless it's an evening task.
  take(/ (?:at |@ ?)?noon /i, () => { out.at = 720; })
    || take(/ (?:at |@ ?|by )(\d{1,2})(?::(\d\d))? ?([ap])\.?m\.?(?= |,)/i, m => setTime(m))
    || take(/ (\d{1,2})(?::(\d\d))? ?([ap])\.?m\.?(?= |,)/i, m => setTime(m))
    || take(/ (?:at |@ ?|by )(\d{1,2})(?::(\d\d))?(?= |,)/i, m => setTime(m))
    || take(/ (\d{1,2}):(\d\d)(?= |,)/, m => setTime(m));
  function setTime([, h, m = '0', ap]) {
    h = +h; m = +m;
    if (h > 23 || m > 59 || (ap && (h > 12 || !h))) return false;
    if (ap) h = h % 12 + (ap.toLowerCase() === 'p' ? 12 : 0);
    else if (h >= 1 && h < 12 && (h < 6 || out.part === 'evening' || (out.part === 'day' && h < 8))) h += 12;
    out.at = h * 60 + m;
  }
  if (out.at != null && !out.part) out.part = out.at <= times.morning.end + 30 ? 'morning' : out.at < eveningBegins(times) ? 'day' : 'evening';

  const name = rest.replace(/\(\s*\)/g, ' ').replace(/\s+([,.:])/g, '$1').replace(/^[\s,:\-]+|[\s,:\-]+$/g, '').replace(/\s+(?:on|at|for|in the|every)$/i, '').replace(/\s+/g, ' ').trim();
  out.name = name.charAt(0).toUpperCase() + name.slice(1);
  return out;
}

// Editing keeps the task's own name safe ("Plan tomorrow" is a name, not a date) and reads only what was typed after it.
export function parseEdit(text, task, times, now) {
  if (!text.toLowerCase().startsWith(task.name.toLowerCase())) return parseTask(text, times, now);
  const extra = parseTask(text.slice(task.name.length), times, now);
  return { ...extra, name: extra.name ? task.name + ' ' + extra.name.charAt(0).toLowerCase() + extra.name.slice(1) : task.name };
}

// { do:'remove', task } or { do:'move', task, part } when the sentence is a command about an existing task, else null.
export function parseCommand(text, tasks) {
  const find = words => { const w = words.trim().toLowerCase(); return w.length > 1 ? tasks.find(t => t.name.toLowerCase() === w) ?? tasks.find(t => t.name.toLowerCase().includes(w)) : null; };
  let m = text.match(/^\s*(?:delete|remove)\s+(.+)$/i), task = m && find(m[1]);
  if (task) return { do: 'remove', task };
  m = text.match(/^\s*move\s+(.+?)\s+to\s+(?:the\s+)?(morning|daytime|day|afternoon|evening|night)\s*$/i); task = m && find(m[1]);
  if (task) return { do: 'move', task, part: { afternoon: 'day', daytime: 'day', night: 'evening' }[m[2].toLowerCase()] ?? m[2].toLowerCase() };
  return null;
}

// A pasted list. A line that is only "Morning", "Day" or "Evening" sets the part for the lines under it.
export function parseList(text, times, now) {
  let part;
  return text.split(/\r?\n/).map(l => l.trim()).filter(Boolean).flatMap(line => {
    const h = line.match(/^#*\s*(morning|daytime|day|afternoon|evening|night)\b[^a-z]*$/i) ?? line.match(/^#+\s*(morning|daytime|day|evening)\b/i);
    if (h) { part = { afternoon: 'day', daytime: 'day', night: 'evening' }[h[1].toLowerCase()] ?? h[1].toLowerCase(); return []; }
    const t = parseTask(line, times, now);
    return t.name ? [{ ...t, part: t.part ?? part }] : [];
  });
}

const PART_WORDS = { morning: 'in the morning', day: 'in the afternoon', evening: 'in the evening' };
export function whenText(t, now = new Date()) {
  if (t.on) { const d = new Date(now); d.setDate(d.getDate() + 1); return t.on === dateKey(now) ? 'today' : t.on === dateKey(d) ? 'tomorrow' : 'once, ' + t.on; }
  if (!t.days || t.days.length === 7) return '';
  const s = t.days.join('');
  return s === '12345' ? 'on weekdays' : s === '06' ? 'on weekends' : 'on ' + t.days.map(d => DAY_NAMES[d]).join(' ');
}
export const taskText = t => [t.name, t.at != null ? 'at ' + clockText(t.at) : PART_WORDS[t.part], `for ${t.min} min`, t.on ? (/^once/.test(whenText(t)) ? '' : whenText(t)) : whenText(t)].filter(Boolean).join(' ');

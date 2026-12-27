// Month Board templates: a small JSON format that turns a month into text.
// It is data, not code. There is no eval and no Function here, so a template from a link is safe to open.
//
// {
//   "format": "month-board-template", "version": 1, "name": "My template",
//   "lists": { "chores": ["Dishes", "Laundry"] },                       optional
//   "rules": { "binDay": { "on": "tuesday", "every": 2, "from": "2027-01-05" } },   optional
//   "body":  [ block, block, … ]
// }
//
// A block is one of
//   "text with {placeholders}"                              one line. Write {{ and }} for real braces.
//   { "days": condition | "all", "do": [blocks] }           once per matching day of the month
//   { "weeks": "all", "do": [blocks] }                      once per calendar week; days inside stay in that week
//   { "each": list, "do": [blocks], "else": [blocks] }      once per item. else is used when the list is empty
//   { "if": condition, "do": [blocks], "else": [blocks] }
// list: "categories", "dates", "tasks", "openTasks", "monthTasks", one of your "lists", or ["typed", "here"]
//
// A condition is an object. All of its keys must be true:
//   "on": "monday" | "weekday" | "weekend" | ["mon", "thu"]
//   "nth": 1…5 or -1 for last, or a list     with "on": the first Monday of the month
//   "week": 1…6 or -1 for last, or a list    calendar row of the month
//   "day": 1…31 or -1 for last, or a list
//   "every": 2, "from": "2027-01-05"          every 2 weeks counted from that date ("unit": "days" for days)
//   "month": 1…12 or a list,  "from" / "to": "YYYY-MM-DD"
//   "has": list                               the list is not empty
//   "setting": "daily"                        the "daily checklist" box is ticked
//   "rule": "binDay",  "all": [conditions],  "any": [conditions],  "not": condition
import { addDays, addMonths, daysInMonth, isDay, monthGrid, startOfWeek, weekday, diffDays, fmt } from '../../../shared/dates.js';

export const LIMITS = { text: 20_000, blocks: 400, depth: 8, line: 500, lists: 20, items: 100, output: 100_000, steps: 50_000 };
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const plain = x => !!x && typeof x === 'object' && !Array.isArray(x);
const DOW = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const dowOf = v => typeof v === 'string' && v.length >= 3 ? DOW.findIndex(d => d === v.toLowerCase() || d.slice(0, 3) === v.toLowerCase()) : -1;
const LISTS = ['categories', 'dates', 'tasks', 'openTasks', 'monthTasks'];
/** Placeholder: where it works, what it gives. Also the help table in the editor. */
export const PLACEHOLDERS = {
  month: { date: true, help: 'The month. Add a format, as in {month:MMMM YYYY}' }, nextMonth: { date: true, help: 'The month after' }, prevMonth: { date: true, help: 'The month before' }, daysInMonth: { help: '28 to 31' },
  date: { date: true, in: 'day', help: 'The day, in your chosen date format or your own: {date:ddd D}' }, weekday: { in: 'day', help: 'Monday, Tuesday…' }, weekNumber: { in: 'dayOrWeek', help: 'Week of the year (ISO)' },
  weekStart: { date: true, in: 'week', help: 'First day of the week' }, weekEnd: { date: true, in: 'week', help: 'Last day of the week' },
  item: { in: 'each', help: 'The current item. {item:upper} makes it capitals' }, number: { in: 'each', help: '1, 2, 3…' }, done: { in: 'tasks', help: 'x when the task is done, otherwise a space' }, category: { in: 'tasks', help: 'The category of the task' }, time: { in: 'dates', help: 'The time of the date, if it has one' },
};
const NAMED = { short: { month: 'short', day: 'numeric', year: 'numeric' }, numeric: { month: 'numeric', day: 'numeric', year: 'numeric' }, full: { weekday: 'long', month: 'long', day: 'numeric' }, iso: null };
export const DATE_FORMATS = [['short', 'Jan 1, 2026'], ['numeric', '1/1/2026'], ['iso', '2026-01-01'], ['full', 'Thursday, January 1']];
const TOKENS = /\[([^\]]*)\]|YYYY|YY|MMMM|MMM|MM|M|DDDD|DD|Do|D|dddd|ddd|[A-Za-z]+/g;
const TOKEN = {
  YYYY: d => d.slice(0, 4), YY: d => d.slice(2, 4), MMMM: d => fmt(d, { month: 'long' }, 'en-US'), MMM: d => fmt(d, { month: 'short' }, 'en-US'), MM: d => d.slice(5, 7), M: d => String(+d.slice(5, 7)),
  DD: d => d.slice(8), D: d => String(+d.slice(8)), Do: d => { const n = +d.slice(8); return n + (n > 10 && n < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'); }, dddd: d => fmt(d, { weekday: 'long' }, 'en-US'), ddd: d => fmt(d, { weekday: 'short' }, 'en-US'),
};
export function formatDay(d, f) { if (f === 'iso') return d; if (has(NAMED, f)) return fmt(d, NAMED[f], 'en-US'); return f.replace(TOKENS, (t, lit) => lit !== undefined ? lit : has(TOKEN, t) ? TOKEN[t](d) : t); }
function badFormat(f) { if (has(NAMED, f)) return ''; let bad = ''; f.replace(TOKENS, (t, lit) => { if (lit === undefined && !has(TOKEN, t)) bad ||= t; }); return bad; }

/** Small spelling help: the closest known name. */
function near(word, options) {
  const dist = (a, b) => { let row = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1])); row = next; } return row[b.length]; };
  const w = String(word).slice(0, 30).toLowerCase(), best = options.map(o => [dist(w, o.toLowerCase()) + (o[0].toLowerCase() === w[0] ? 0 : .5), o]).sort((a, b) => a[0] - b[0])[0];
  return best && best[0] <= Math.max(1.5, Math.floor(best[1].length / 2)) ? ` Did you mean ${best[1]}?` : '';
}
/** Splits "Hi {date:ddd}" into text and placeholders. Returns { parts } or { error }. */
function parseLine(line) {
  const parts = []; let text = '';
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if ((c === '{' || c === '}') && line[i + 1] === c) { text += c; i++; continue; }
    if (c === '}') return { error: 'There is a } without a {. Write }} for a real brace.' };
    if (c !== '{') { text += c; continue; }
    const end = line.indexOf('}', i); if (end < 0) return { error: 'There is a { without a }. Write {{ for a real brace.' };
    const m = /^\s*([A-Za-z]\w*)\s*(?::([^{}]*))?$/.exec(line.slice(i + 1, end)); if (!m) return { error: `{${line.slice(i + 1, end)}} is not a placeholder. Placeholders are a single word, such as {date}.` };
    if (text) parts.push(text); text = ''; parts.push({ name: m[1], format: (m[2] ?? '').trim() }); i = end;
  }
  if (text || !parts.length) parts.push(text); return { parts };
}

const where = path => path.length ? path.join(', ') : 'the template';
const KEYS = { days: ['days', 'do'], weeks: ['weeks', 'do'], each: ['each', 'do', 'else'], if: ['if', 'do', 'else'] };
const COND = ['on', 'nth', 'week', 'day', 'every', 'unit', 'month', 'from', 'to', 'has', 'setting', 'rule', 'all', 'any', 'not'];

/** Checks everything before a template is used. Returns { ok, template, errors: [{ where, message }] }. */
export function readTemplate(source) {
  const errors = [], fail = (path, message) => { if (errors.length < 8) errors.push({ where: where(path), message }); };
  let t = source;
  if (typeof source === 'string') {
    if (source.length > LIMITS.text) return { ok: false, errors: [{ where: 'the template', message: `It is too long. The most is ${LIMITS.text.toLocaleString('en-US')} characters.` }] };
    try { t = JSON.parse(source); } catch (e) { return { ok: false, errors: [jsonError(source, e)] }; }
  } else try { if (JSON.stringify(source).length > LIMITS.text) return { ok: false, errors: [{ where: 'the template', message: 'It is too long.' }] }; } catch { return { ok: false, errors: [{ where: 'the template', message: 'It could not be read.' }] }; }
  if (!plain(t)) return { ok: false, errors: [{ where: 'the template', message: 'A template starts with { and has a "body" list.' }] };
  if (t.format !== 'month-board-template') fail([], 'Add "format": "month-board-template" at the top.');
  if (t.version !== 1) fail([], 'Add "version": 1 at the top. This page reads version 1.');
  for (const k in t) if (!['format', 'version', 'name', 'lists', 'rules', 'body'].includes(k)) fail([], `"${k.slice(0, 30)}" is not used here.${near(k, ['name', 'lists', 'rules', 'body'])}`);
  if (typeof t.name !== 'string' || !t.name.trim() || t.name.length > 60) fail(['name'], 'Give it a name of up to 60 characters.');
  const lists = {}, rules = {}; let blocks = 0;
  if (t.lists !== undefined) {
    if (!plain(t.lists)) fail(['lists'], 'This should look like { "chores": ["Dishes", "Laundry"] }.');
    else for (const [k, v] of Object.entries(t.lists).slice(0, LIMITS.lists + 1)) {
      if (!/^[A-Za-z]\w{0,29}$/.test(k) || LISTS.includes(k) || has(PLACEHOLDERS, k) || has(Object.prototype, k)) fail(['lists', `"${k.slice(0, 30)}"`], 'That name cannot be used. Pick another single word.');
      else if (!Array.isArray(v) || v.length > LIMITS.items || v.some(x => typeof x !== 'string' || x.length > LIMITS.line)) fail(['lists', `"${k}"`], `A list holds up to ${LIMITS.items} pieces of text in quotes.`);
      else lists[k] = [...v];
    }
    if (plain(t.lists) && Object.keys(t.lists).length > LIMITS.lists) fail(['lists'], `Use at most ${LIMITS.lists} lists.`);
  }
  const listNames = () => [...LISTS, ...Object.keys(lists)];
  const nums = (v, min, max, last) => { const a = Array.isArray(v) ? v : [v]; return a.length > 0 && a.length < 32 && a.every(n => Number.isInteger(n) && ((n >= min && n <= max) || (last && n === -1))) ? [...a] : null; };
  function cond(c, path, scope, depth = 0) {
    if (depth > LIMITS.depth) { fail(path, 'Conditions are nested too deeply.'); return {}; }
    if (!plain(c)) { fail(path, 'A condition looks like { "on": "monday" }.'); return {}; }
    const out = {}, keys = Object.keys(c); if (!keys.length) fail(path, 'This condition is empty.');
    const needsDay = keys.filter(k => ['on', 'nth', 'week', 'day', 'every', 'from', 'to'].includes(k)); if (needsDay.length && !scope.day) fail(path, `"${needsDay[0]}" only works inside a "days" block, where there is a day to check.`);
    for (const k of keys) {
      const v = c[k], p = [...path, `"${k.slice(0, 20)}"`];
      if (k === 'on') { const a = Array.isArray(v) ? v : [v], ok = a.length && a.length < 10 && a.every(x => x === 'weekday' || x === 'weekend' || dowOf(x) >= 0); if (!ok) { const b = a.find(x => !(x === 'weekday' || x === 'weekend' || dowOf(x) >= 0)); fail(p, `Use a day such as "monday", or "weekday" or "weekend".${typeof b === 'string' ? near(b, [...DOW, 'weekday', 'weekend']) : ''}`); } else out.on = [...new Set(a.flatMap(x => x === 'weekday' ? [1, 2, 3, 4, 5] : x === 'weekend' ? [0, 6] : [dowOf(x)]))]; }
      else if (k === 'nth') { out.nth = nums(v, 1, 5, true); if (!out.nth) fail(p, 'Use 1 to 5, or -1 for the last one.'); if (!has(c, 'on')) fail(p, 'Say which weekday too, as in { "nth": 1, "on": "monday" }.'); }
      else if (k === 'week') { out.week = nums(v, 1, 6, true); if (!out.week) fail(p, 'Use 1 to 6, or -1 for the last week.'); }
      else if (k === 'day') { out.day = nums(v, 1, 31, true); if (!out.day) fail(p, 'Use 1 to 31, or -1 for the last day.'); }
      else if (k === 'month') { out.month = nums(v, 1, 12); if (!out.month) fail(p, 'Use 1 to 12.'); }
      else if (k === 'every') { if (!Number.isInteger(v) || v < 1 || v > 99) fail(p, 'Use a whole number from 1 to 99.'); if (!has(c, 'from')) fail(p, 'Add "from" with a date, so there is a week to count from.'); out.every = v; out.unit = c.unit === 'days' ? 'days' : 'weeks'; }
      else if (k === 'unit') { if (v !== 'days' && v !== 'weeks') fail(p, 'Use "days" or "weeks".'); if (!has(c, 'every')) fail(p, '"unit" goes together with "every".'); }
      else if (k === 'from' || k === 'to') { if (!isDay(v)) fail(p, 'Write the date as "2027-01-05".'); else out[k] = v; }
      else if (k === 'has') { if (!listNames().includes(v)) fail(p, `There is no list called ${JSON.stringify(v)?.slice(0, 40)}.${near(v, listNames())}`); out.has = v; }
      else if (k === 'setting') { if (v !== 'daily') fail(p, 'The only setting is "daily".'); out.setting = v; }
      else if (k === 'rule') { if (depth && path[0] === 'rules') fail(p, 'A rule cannot use another rule.'); if (typeof v !== 'string' || !has(rules, v)) fail(p, `There is no rule called ${JSON.stringify(v)?.slice(0, 40)}.${near(v, Object.keys(rules))}`); else out.rule = v; }
      else if (k === 'all' || k === 'any') { if (!Array.isArray(v) || !v.length || v.length > 20) fail(p, 'This needs a list of 1 to 20 conditions.'); else out[k] = v.map((x, i) => cond(x, [...p, `item ${i + 1}`], scope, depth + 1)); }
      else if (k === 'not') out.not = cond(v, p, scope, depth + 1);
      else fail(path, `"${k.slice(0, 30)}" is not a condition.${near(k, COND)}`);
    }
    return out;
  }
  if (t.rules !== undefined) {
    if (!plain(t.rules) || Object.keys(t.rules).length > LIMITS.lists) fail(['rules'], `This should hold up to ${LIMITS.lists} named conditions.`);
    else for (const [k, v] of Object.entries(t.rules)) { if (!/^[A-Za-z]\w{0,29}$/.test(k) || has(Object.prototype, k)) { fail(['rules', `"${k.slice(0, 30)}"`], 'Use a single word for the name.'); continue; } if (plain(v) && has(v, 'rule')) fail(['rules', `"${k}"`], 'A rule cannot use another rule.'); const c = cond(v, ['rules', `"${k}"`], { day: true }, 1); rules[k] = c; }
  }
  function line(s, path, scope) {
    if (s.length > LIMITS.line) { fail(path, `This line is over ${LIMITS.line} characters.`); return []; }
    if (/[\n\r]/.test(s)) { fail(path, 'Use one line of text per item.'); return []; }
    const { parts, error } = parseLine(s); if (error) { fail(path, error); return []; }
    for (const p of parts) if (typeof p !== 'string') {
      if (listNames().includes(p.name)) { if (p.format) fail(path, `{${p.name}} takes no format.`); continue; }
      const def = has(PLACEHOLDERS, p.name) && PLACEHOLDERS[p.name];
      if (!def) { fail(path, `There is no placeholder called {${p.name}}.${near(p.name, [...Object.keys(PLACEHOLDERS), ...listNames()])}`); continue; }
      const ok = !def.in || !!{ day: scope.day, week: scope.week, dayOrWeek: scope.day || scope.week, each: scope.each, tasks: scope.each === 'tasks', dates: scope.each === 'dates' }[def.in];
      if (!ok) fail(path, `{${p.name}} only works inside ${{ day: 'a "days" block', week: 'a "weeks" block', dayOrWeek: 'a "days" or "weeks" block', each: 'an "each" block', tasks: 'an "each" block over tasks', dates: 'an "each" block over dates' }[def.in]}.`);
      if (p.format && def.date) { const b = badFormat(p.format); if (b) fail(path, `"${b}" is not part of a date format. Use pieces such as YYYY, MMM, D and ddd, and put plain words in [brackets].`); }
      else if (p.format && !(['item', 'category', 'weekday'].includes(p.name) && ['upper', 'lower'].includes(p.format))) fail(path, `{${p.name}} cannot use the format "${p.format.slice(0, 20)}".`);
    }
    return parts;
  }
  function body(list, path, scope, depth) {
    if (!Array.isArray(list)) { fail(path, 'This should be a list of lines and blocks in [ ].'); return []; }
    if (depth > LIMITS.depth) { fail(path, 'Blocks are nested too deeply.'); return []; }
    return list.map((b, i) => {
      const p = [...path, `item ${i + 1}`]; if (++blocks > LIMITS.blocks) { if (blocks === LIMITS.blocks + 1) fail(path, `Use at most ${LIMITS.blocks} lines and blocks.`); return ''; }
      if (typeof b === 'string') return { line: line(b, p, scope) };
      if (!plain(b)) { fail(p, 'Each item is text in quotes or a block in { }.'); return { line: [] }; }
      const kind = Object.keys(KEYS).find(k => has(b, k));
      if (!kind) { fail(p, `A block needs "days", "weeks", "each" or "if".${near(Object.keys(b)[0] ?? '', Object.keys(KEYS))}`); return { line: [] }; }
      for (const k in b) if (!KEYS[kind].includes(k)) fail(p, `"${k.slice(0, 30)}" does not belong in ${kind === 'if' ? 'an "if"' : kind === 'each' ? 'an "each"' : `a "${kind}"`} block.${near(k, KEYS[kind])}`);
      const inner = { ...scope }, out = { kind };
      if (kind === 'days') { if (scope.day) fail(p, 'A "days" block cannot sit inside another day.'); inner.day = true; out.when = b.days === 'all' ? null : cond(b.days, [...p, '"days"'], inner); }
      if (kind === 'weeks') { if (scope.day || scope.week) fail(p, 'A "weeks" block goes at the top level.'); if (b.weeks !== 'all') fail(p, 'Write "weeks": "all".'); inner.week = true; }
      if (kind === 'if') out.when = cond(b.if, [...p, '"if"'], scope);
      if (kind === 'each') {
        if (Array.isArray(b.each)) { if (b.each.length > LIMITS.items || b.each.some(x => typeof x !== 'string' || x.length > LIMITS.line)) fail([...p, '"each"'], `A list holds up to ${LIMITS.items} pieces of text in quotes.`); out.items = b.each.filter(x => typeof x === 'string'); }
        else if (!listNames().includes(b.each)) fail([...p, '"each"'], `There is no list called ${JSON.stringify(b.each)?.slice(0, 40)}.${near(b.each, listNames())}`);
        out.list = b.each; inner.each = /tasks$/i.test(b.each) ? 'tasks' : b.each === 'dates' ? 'dates' : 'items'; if (b.each === 'dates') inner.day = true;
      }
      out.do = body(b.do, [...p, '"do"'], inner, depth + 1); if (has(b, 'else')) out.else = body(b.else, [...p, '"else"'], scope, depth + 1); return out;
    });
  }
  const tree = body(t.body, ['body'], {}, 0);
  return errors.length ? { ok: false, errors } : { ok: true, errors, template: t, name: t.name.trim(), tree, lists, rules };
}
function jsonError(text, e) {
  const m = /position (\d+)/.exec(e.message), lc = /line (\d+) column (\d+)/.exec(e.message); let at = m ? +m[1] : -1;
  const line = lc ? +lc[1] : at >= 0 ? text.slice(0, at).split('\n').length : /end of/i.test(e.message) ? text.split('\n').length : 0;
  const before = at >= 0 ? text.slice(0, at).trimEnd().at(-1) : '';
  const hint = /end of|unterminated/i.test(e.message) ? 'Something is not closed. Check for a missing quote, ] or }.' : before === ',' ? 'There may be an extra comma just before this.' : /["}\]\w]/.test(before) ? 'There may be a comma missing just before this.' : 'Check the quotes and commas around it.';
  return { where: line ? `line ${line}` : 'the template', message: `This is not valid JSON. ${hint}` };
}

/** ISO week of the year. */
export function weekNumber(d) { const thu = addDays(d, 3 - (weekday(d) + 6) % 7), jan4 = thu.slice(0, 4) + '-01-04'; return 1 + diffDays(startOfWeek(jan4, 1), startOfWeek(d, 1)) / 7; }

/**
 * Fills in a checked template. ctx: { month:'YYYY-MM', first, format, daily, categories:[text],
 *   dates:[{ name, day, time }], tasks:[{ text, day, category, done }] }
 */
export function render(read, ctx) {
  const start = ctx.month + '-01', y = +ctx.month.slice(0, 4), m0 = +ctx.month.slice(5) - 1, count = daysInMonth(y, m0), first = ctx.first ?? 0;
  const days = Array.from({ length: count }, (_, i) => addDays(start, i)), grid = monthGrid(y, m0, first).map(w => w.filter(d => d.slice(0, 7) === ctx.month));
  const out = []; let size = 0, steps = 0, stopped = false;
  const step = () => { if (++steps > LIMITS.steps) stopped = true; return !stopped; };
  const list = (name, s) => {
    if (name === 'categories') return ctx.categories.map(text => ({ text, isCategory: true }));
    if (name === 'dates') return ctx.dates.filter(e => s.day ? e.day === s.day : !s.week || s.week.includes(e.day)).map(e => ({ text: e.name, day: e.day, time: e.time }));
    if (LISTS.includes(name)) return ctx.tasks.filter(t => (name === 'monthTasks' ? !t.day : s.day ? t.day === s.day : s.week ? s.week.includes(t.day) : true) && (name !== 'openTasks' || !t.done) && (!s.inCategory || t.category === s.inCategory)).map(t => ({ text: t.text, done: t.done, category: t.category, taskDay: t.day }));
    return read.lists[name].map(text => ({ text }));
  };
  const test = (c, s) => {
    if (!c) return true; if (!step()) return false; const d = s.day, dom = d && +d.slice(8);
    if (c.on && !c.on.includes(weekday(d))) return false;
    if (c.nth && !(c.nth.includes(Math.ceil(dom / 7)) || (c.nth.includes(-1) && dom + 7 > count))) return false;
    if (c.week) { const w = grid.findIndex(r => r.includes(d)) + 1; if (!(c.week.includes(w) || (c.week.includes(-1) && w === grid.length))) return false; }
    if (c.day && !(c.day.includes(dom) || (c.day.includes(-1) && dom === count))) return false;
    if (c.month && !c.month.includes(m0 + 1)) return false;
    if (c.from && d < c.from) return false; if (c.to && d > c.to) return false;
    if (c.every) { const n = c.unit === 'days' ? diffDays(c.from, d) : diffDays(startOfWeek(c.from, first), startOfWeek(d, first)) / 7; if (n % c.every) return false; }
    if (c.has && !list(c.has, s).length) return false; if (c.setting && !ctx.daily) return false;
    if (c.rule && !test(read.rules[c.rule], s)) return false; if (c.all && !c.all.every(x => test(x, s))) return false; if (c.any && !c.any.some(x => test(x, s))) return false; if (c.not && test(c.not, s)) return false;
    return true;
  };
  const style = (v, f) => f === 'upper' ? v.toUpperCase() : f === 'lower' ? v.toLowerCase() : v;
  const value = (p, s) => {
    const f = p.format;
    switch (p.name) {
      case 'month': return formatDay(start, f || 'MMMM YYYY'); case 'nextMonth': return formatDay(addMonths(start, 1), f || 'MMMM YYYY'); case 'prevMonth': return formatDay(addMonths(start, -1), f || 'MMMM YYYY'); case 'daysInMonth': return String(count);
      case 'date': return formatDay(s.day, f || ctx.format); case 'weekday': return style(formatDay(s.day, 'dddd'), f); case 'weekNumber': return String(weekNumber(s.week ? s.week.at(-1) : s.day));
      case 'weekStart': return formatDay(s.week[0], f || ctx.format); case 'weekEnd': return formatDay(s.week.at(-1), f || ctx.format);
      case 'item': return style(s.item.text, f); case 'number': return String(s.index + 1); case 'done': return s.item.done ? 'x' : ' '; case 'category': return style(s.item.category || '', f); case 'time': return s.item.time || '';
    }
    return list(p.name, s).map(x => x.text).join(', ');
  };
  const oneLine = t => t.replace(/[\r\n]+/g, ' ');
  const run = (blocks, s) => { for (const b of blocks) { if (!step()) return; if (b.line) { const t = b.line.map(p => typeof p === 'string' ? p : oneLine(value(p, s))).join(''); size += t.length + 1; if (size > LIMITS.output) { stopped = true; return; } out.push(t); continue; }
    if (b.kind === 'days') { for (const d of s.week ?? days) { const n = { ...s, day: d }; if (test(b.when, n)) run(b.do, n); } }
    else if (b.kind === 'weeks') for (const week of grid) run(b.do, { ...s, week });
    else if (b.kind === 'if') run(test(b.when, s) ? b.do : b.else ?? [], s);
    else { const items = b.items ? b.items.map(text => ({ text })) : list(b.list, s); if (!items.length) run(b.else ?? [], s); items.forEach((item, index) => run(b.do, { ...s, item, index, day: item.day ?? s.day, inCategory: item.isCategory ? item.text : s.inCategory })); }
    if (stopped) return; } };
  run(read.tree, {});
  return { text: out.join('\n').replace(/\s+$/, ''), cut: stopped };
}

// The templates that come with the app, and the pieces the editor can insert.
const T = (name, body, more = {}) => ({ format: 'month-board-template', version: 1, name, ...more, body });
export const BUILT_IN = [
  { id: 'month', about: 'Your dates, tasks and goals, day by day', template: T('My month', [
    '# {month}', '', '## Goals and tasks', '',
    { each: 'categories', do: ['### {item}', '', { each: 'monthTasks', do: ['- [{done}] {item}'], else: ['- [ ] '] }, ''] },
    '## Days', '',
    { days: 'all', do: ['### {date}', { each: 'dates', do: ['- {item} {time}'] }, { each: 'tasks', do: ['- [{done}] {item}'] }, { if: { setting: 'daily' }, do: [{ each: 'categories', do: ['- [ ] {item}: '] }] }, ''] },
  ]) },
  { id: 'classic', about: 'The original Monthly Todo Generator layout', template: T('Goals and days', [
    '# {month:MMM YYYY} - Goals', '', '## Daily Template', '',
    { each: 'categories', do: ['- [ ] {item:upper}:'] },
    '', '## Main Goals', '', '- [ ] ', '', '## TODOs', '', '- [ ] ', '',
    { days: 'all', do: ['## {date}', { if: { setting: 'daily' }, do: ['', { each: 'categories', do: ['- [ ] {item:upper}:'] }] }, '', ''] },
  ]) },
  { id: 'weeks', about: 'One section per week, with what is on', template: T('Week by week', [
    '# {month}', '',
    { weeks: 'all', do: ['## Week {weekNumber}: {weekStart:MMM D} to {weekEnd:MMM D}', '', { days: { has: 'dates' }, do: [{ each: 'dates', do: ['- {date:ddd D}: {item} {time}'] }] }, { each: 'openTasks', do: ['- [ ] {item}'] }, '- [ ] ', ''] },
  ]) },
  { id: 'chores', about: 'Shows repeats: bin day, first Monday, weekends', template: T('Household month', [
    '# {month} at home', '',
    { days: 'all', do: ['**{date:ddd D}**', { if: { rule: 'binDay' }, do: ['- [ ] Put the bins out'] }, { if: { nth: 1, on: 'monday' }, do: ['- [ ] Pay the bills'] }, { if: { on: 'weekend' }, do: [{ each: 'weekendJobs', do: ['- [ ] {item}'] }] }, { if: { day: -1 }, do: ['- [ ] Plan {nextMonth:MMMM}'] }, ''] },
  ], { lists: { weekendJobs: ['Laundry', 'Food shop'] }, rules: { binDay: { on: 'tuesday', every: 2, from: '2027-01-05' } } }) },
  { id: 'list', about: 'A plain table of your dates, to paste anywhere', template: T('Date table', [
    '| Day | What | Time |', '| --- | --- | --- |', { each: 'dates', do: ['| {date:ddd, MMM D} | {item} | {time} |'], else: ['| No dates in {month} | | |'] },
  ]) },
];
export const SNIPPETS = [
  ['A line of text', '"## Notes"'],
  ['Every day', '{ "days": "all", "do": ["## {date}", "- [ ] ", ""] }'],
  ['Weekdays only', '{ "days": { "on": "weekday" }, "do": ["- [ ] {date:ddd D}"] }'],
  ['First Monday', '{ "days": { "nth": 1, "on": "monday" }, "do": ["- [ ] {date}: pay the bills"] }'],
  ['Every two weeks', '{ "days": { "on": "tuesday", "every": 2, "from": "2027-01-05" }, "do": ["- [ ] {date}: bins out"] }'],
  ['Each category', '{ "each": "categories", "do": ["- [ ] {item}: "] }'],
  ['My dates', '{ "each": "dates", "do": ["- {date:ddd D}: {item} {time}"], "else": ["Nothing planned."] }'],
  ['Only if there are tasks', '{ "if": { "has": "openTasks" }, "do": ["Still to do: {openTasks}"] }'],
];
/** JSON that stays readable: short blocks on one line. */
export function pretty(v, pad = '') {
  const one = JSON.stringify(v, null, 1)?.replace(/\n\s*/g, ' ').replace(/\[ /g, '[').replace(/ \]/g, ']');
  if (v === null || typeof v !== 'object' || (pad && one.length + pad.length < 86 && !/"do": .*"do": /.test(one))) return JSON.stringify(v) === one || v === null || typeof v !== 'object' ? JSON.stringify(v) : compact(v);
  const inner = pad + '  ', rows = Array.isArray(v) ? v.map(x => inner + pretty(x, inner)) : Object.entries(v).map(([k, x]) => `${inner}${JSON.stringify(k)}: ${pretty(x, inner)}`);
  const [a, b] = Array.isArray(v) ? '[]' : '{}'; return rows.length ? `${a}\n${rows.join(',\n')}\n${pad}${b}` : a + b;
}
const compact = v => Array.isArray(v) ? `[${v.map(compact).join(', ')}]` : v && typeof v === 'object' ? `{ ${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${compact(x)}`).join(', ')} }` : JSON.stringify(v);

// Everything that is saved, the import of both old apps, and small actions used by several views.
import { reactive, computed } from '../../shared/vue.js';
import { createStore } from '../../shared/store.js';
import { say } from '../../shared/ui.js';
import { clean } from '../../shared/share.js';
import { today as now, addDays, isDay, weekday, diffDays } from '../../shared/dates.js';
import { cleanDays, isOn, detail, nextDays, showTime, listText } from './logic/rules.js';
import { cleanSet, cleanPoll, newId, COLORS } from './logic/share-data.js';
import { DEFAULT_TEMPLATE, DEFAULT_CODE } from './logic/own-script.js';

export const GOALS = {
  balanced: ['Balanced', ['House', 'Family', 'Job', 'Plan', 'Money']],
  work: ['Work focus', ['Projects', 'Meetings', 'Learning', 'Admin', 'Review']],
  personal: ['Personal', ['Health', 'Relationships', 'Hobbies', 'Self-care', 'Goals']],
};
const firstDay = () => { try { const l = new Intl.Locale(navigator.language), f = (l.getWeekInfo?.() ?? l.weekInfo)?.firstDay; return f === 1 ? 1 : f === 6 ? 6 : 0; } catch { return 0; } };
const isMonth = m => typeof m === 'string' && isDay(m + '-01');
const defaults = {
  settings: { first: firstDay(), months: 1, theme: 'auto', south: false, reviewDay: 0 },
  sets: [], tasks: [], categories: [...GOALS.balanced[1]], polls: [], answers: {},
  reviews: [], check: null, began: '',
  draft: { quick: '', picked: [], name: '', review: '', edit: null, poll: { title: '', days: [] } },
  md: { format: 'short', daily: true, use: 'month', mine: [], code: { template: DEFAULT_TEMPLATE, script: DEFAULT_CODE, saved: false, on: false } },
};

/** Reads cal-picker-v1 and monthly-todo-generator-v3 once. The old keys stay where they are. */
function legacy() {
  const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const cal = get('cal-picker-v1'), md = get('monthly-todo-generator-v3'); if (!cal && !md) return null;
  const out = structuredClone(defaults);
  if (cal && typeof cal === 'object') {
    const s = out.settings; if (cal.weekStart === 0 || cal.weekStart === 1) s.first = cal.weekStart;
    s.months = [1, 2, 3, 6, 12].find(n => n >= cal.monthCount) ?? 1; s.theme = clean.one(cal.theme, ['auto', 'light', 'dark']);
    const dates = cleanDays(cal.selections, 5000), days = clean.list(cal.repeatDays, 7, d => Number.isInteger(d) && d >= 0 && d < 7 ? d : null);
    if (dates.length) out.check = { dates, days, skips: cleanDays(cal.repeatExceptions) };
  }
  if (md && typeof md === 'object') {
    out.md.format = clean.one(md.dateFormatPreset, ['short', 'numeric', 'iso', 'full']); out.md.daily = md.includeDailyTemplate !== false;
    if (Object.hasOwn(GOALS, md.goalPreset)) out.categories = [...GOALS[md.goalPreset][1]];
    if (typeof md.customTemplate === 'string' && md.customTemplate) out.md.code.template = md.customTemplate;
    if (typeof md.customData === 'string' && md.customData) out.md.code.script = md.customData;
    // This code was already running for this person on this device, so it stays on.
    out.md.code.saved = out.md.code.on = md.advancedMode === true || out.md.code.template !== DEFAULT_TEMPLATE || out.md.code.script !== DEFAULT_CODE;
    out.md.use = md.advancedMode === true ? 'script' : 'classic';
  }
  return out;
}

const cleanTask = t => { const text = clean.str(t?.text, 300).trim(); return text ? { id: typeof t.id === 'string' && /^\w{1,20}$/.test(t.id) ? t.id : newId(), text, month: isMonth(t.month) ? t.month : now().slice(0, 7), day: isDay(t.day) ? t.day : '', cat: clean.str(t.cat, 40), done: t.done === true, doneOn: isDay(t.doneOn) ? t.doneOn : '' } : null; };
/** Rebuilds a backup from known fields only. Any script in it is switched off until the person has read it. */
export function check(d) {
  const o = structuredClone(defaults), s = d.settings ?? {}, m = d.md ?? {}, c = m.code ?? {}, unique = a => { const seen = new Set(); for (const x of a) { if (seen.has(x.id)) x.id = newId(); seen.add(x.id); } return a; };
  if (!Array.isArray(d.sets) || !Array.isArray(d.tasks)) throw Error('That backup is missing its dates or tasks, so nothing was changed.');
  o.settings = { first: clean.one(s.first, [0, 1, 6]), months: clean.one(s.months, [1, 2, 3, 6, 12]), theme: clean.one(s.theme, ['auto', 'light', 'dark']), south: s.south === true, reviewDay: clean.int(s.reviewDay, 0, 6, 0) };
  o.sets = unique(clean.list(d.sets, 200, cleanSet)); o.tasks = unique(clean.list(d.tasks, 5000, cleanTask));
  o.categories = [...new Set(clean.list(d.categories, 30, x => clean.str(x, 40).trim()))]; o.polls = unique(clean.list(d.polls, 50, cleanPoll));
  o.reviews = clean.list(d.reviews, 500, r => isDay(r?.date) ? { date: r.date, note: clean.str(r.note, 2000), done: clean.int(r.done, 0, 9999), moved: clean.int(r.moved, 0, 9999), dropped: clean.int(r.dropped, 0, 9999) } : null);
  o.began = isDay(d.began) ? d.began : now();
  if (d.check) { const dates = cleanDays(d.check.dates, 5000); if (dates.length) o.check = { dates, days: clean.list(d.check.days, 7, x => Number.isInteger(x) && x >= 0 && x < 7 ? x : null), skips: cleanDays(d.check.skips) }; }
  for (const [k, a] of Object.entries(d.answers ?? {}).slice(0, 50)) if (/^[a-z0-9]{4,16}$/i.test(k) && a && typeof a === 'object') o.answers[k] = { id: /^[a-z0-9]{4,16}$/i.test(a.id) ? a.id : newId(), name: clean.str(a.name, 40), useName: a.useName === true, marks: Object.fromEntries(Object.entries(a.marks ?? {}).slice(0, 62).filter(([x, v]) => isDay(x) && ['yes', 'maybe', 'no'].includes(v))) };
  const dr = d.draft ?? {}; o.draft = { quick: clean.str(dr.quick, 300), picked: cleanDays(dr.picked), name: clean.str(dr.name, 80), review: clean.str(dr.review, 2000), edit: null, poll: { title: clean.str(dr.poll?.title, 80), days: cleanDays(dr.poll?.days, 62) } };
  o.md.format = clean.one(m.format, ['short', 'numeric', 'iso', 'full']); o.md.daily = m.daily !== false; o.md.use = clean.str(m.use, 20) || 'month';
  o.md.mine = unique(clean.list(m.mine, 50, x => typeof x?.text === 'string' ? { id: /^[a-z0-9]{4,16}$/i.test(x.id) ? x.id : newId(), text: clean.str(x.text, 20000) } : null));
  o.md.code = { template: typeof c.template === 'string' ? c.template.slice(0, 1e5) : DEFAULT_TEMPLATE, script: typeof c.script === 'string' ? c.script.slice(0, 1e5) : DEFAULT_CODE, saved: c.saved === true, on: false };
  return o;
}
export const store = createStore({ key: 'lb.schedule', app: 'schedule', defaults, legacy, check });
export const D = store.data;
if (!D.began) D.began = now(); // the first weekly review waits until a review day after this

/** Things that are not saved: where we are, and which dialog is open. */
export const ui = reactive({ view: 'month', month: now().slice(0, 7), today: now(), active: now(), preview: null, editing: null, calendarFor: null, sharing: null, justSaved: '', shared: null });
addEventListener('visibilitychange', () => { ui.today = now(); }); setInterval(() => { if (ui.today !== now()) ui.today = now(); }, 30_000);

export const shownSets = computed(() => D.sets.filter(s => !s.hidden));
/** What is on for a day, by time. */
export const itemsOn = (d, sets = shownSets.value) => sets.filter(s => isOn(s, d)).map(s => ({ set: s, ...detail(s, d) })).sort((a, b) => (a.time || '').localeCompare(b.time || '') || a.name.localeCompare(b.name));
export const tasksOn = d => D.tasks.filter(t => t.day === d);
export const upcoming = (from, n) => { const rows = []; for (const s of shownSets.value) for (const d of nextDays(s, from, n)) rows.push({ day: d, set: s, ...detail(s, d) }); return rows.sort((a, b) => a.day.localeCompare(b.day) || (a.time || '').localeCompare(b.time || '')).slice(0, n); };
/** First day with nothing on it, looking up to a year ahead. */
export const nextFree = (from, ok = () => true) => { for (let i = 0, d = from; i < 366; i++, d = addDays(d, 1)) if (ok(d) && !itemsOn(d).length) return d; return ''; };
export const isWeekend = d => [0, 6].includes(weekday(d));

export const nextColor = () => { const used = Array(COLORS).fill(0); for (const s of D.sets) used[s.color]++; return used.indexOf(Math.min(...used)); };
export function addSet(s) { const set = cleanSet({ minutes: 60, color: nextColor(), ...s, id: newId() }); if (!set) return null; D.sets.push(set); ui.justSaved = set.id; return D.sets.at(-1); }
export function removeSet(set) { const i = D.sets.findIndex(s => s.id === set.id); if (i < 0) return; const [gone] = D.sets.splice(i, 1); say(`${gone.name} deleted.`, () => D.sets.splice(i, 0, gone)); }
export function toggleSkip(set, d) { const i = set.skip.indexOf(d), x = set.extra.indexOf(d); if (x >= 0) { if (set.extra.length === 1 && !set.rule) return removeSet(set); set.extra.splice(x, 1); say(`Taken off ${set.name}.`, () => set.extra.push(d)); } else if (i >= 0) set.skip.splice(i, 1); else { set.skip.push(d); say(`${set.name} skipped for that day.`, () => set.skip.splice(set.skip.indexOf(d), 1)); } }
export function addTask(t) { const task = cleanTask({ ...t, id: newId() }); if (!task) return null; if (task.day) task.month = task.day.slice(0, 7); D.tasks.push(task); return D.tasks.at(-1); }
export function removeTask(t) { const i = D.tasks.findIndex(x => x.id === t.id); if (i < 0) return; const [gone] = D.tasks.splice(i, 1); say('Task deleted.', () => D.tasks.splice(i, 0, gone)); }
export function tick(t, on = !t.done) { t.done = on; t.doneOn = on ? now() : ''; }
/** Not done, and its day or month has passed. */
export const leftOver = computed(() => D.tasks.filter(t => !t.done && (t.day ? t.day < ui.today : t.month < ui.today.slice(0, 7))));
/** The review waits quietly from the chosen weekday until it is done. */
export const reviewReady = computed(() => { const t = ui.today, due = addDays(t, -((weekday(t) - D.settings.reviewDay + 7) % 7)), last = D.reviews.at(-1)?.date || D.began; return (D.sets.length > 0 || D.tasks.length > 0) && last < due; });
export { say, newId, showTime, listText, isMonth, addDays, diffDays };

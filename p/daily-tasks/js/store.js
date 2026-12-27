import { preferredVoice } from '../../shared/voice-picker.js';
// All app state and every action on it. Screens and views only read from here and call these functions.
//   D  saved in this browser (tasks, choices, history)
//   S  this visit only (current tab, clock, toast)
import { starterPlans, starterTreats, ROOMS, IDEAS } from './defaults.js';
import { dateKey, clockText, eveningBegins } from './parse.js';
import { flyStar, confetti } from './effects.js';
const { reactive, computed, watch } = Vue;

const KEY = 'daily-tasks-v2', OLD_KEY = 'daily-tasks-v1';
export const PARTS = { morning: 'Morning', day: 'Daytime', evening: 'Evening' };
export { ROOMS, IDEAS };

/* ---------- Saved data ---------- */
const fresh = () => ({ v: 2, seen: false, aud: 'kids', view: { kids: 'clock', adult: 'one' }, name: '', partner: '', voice: false, plans: starterPlans(), log: { kids: {}, adult: {} } });

// Fills in anything added since the data was saved, so older plans and backups keep working.
export function complete(d) {
  const plans = starterPlans(), treats = starterTreats();
  d.rewards ??= {}; d.howSeen ??= {}; d.session ??= null; d.style ??= { kids: 'poster', adult: 'poster' }; d.tour ??= null; d.persona ??= { kids: 'elementary', adult: 'busy' };
  for (const a of ['kids', 'adult']) { d.plans[a].goals ??= plans[a].goals; d.rewards[a] ??= { treats: treats[a], spent: [] }; }
  return d;
}
export function isValid(d) {
  const okTask = t => t && typeof t.id === 'string' && typeof t.name === 'string' && t.min > 0 && PARTS[t.part] && ROOMS[t.room];
  return d?.v === 2 && ['kids', 'adult'].includes(d.aud) && typeof d.name === 'string' && typeof d.view?.kids === 'string' && typeof d.view?.adult === 'string'
    && ['kids', 'adult'].every(a => d.log?.[a] && Array.isArray(d.plans?.[a]?.tasks) && d.plans[a].tasks.every(okTask)
      && Object.keys(PARTS).every(p => d.plans[a].times?.[p]?.end > d.plans[a].times[p].start));
}

// The first version kept morning and evening apart. Bring its steps and history along.
function fromV1(old) {
  const d = fresh();
  try {
    d.name = old.name || ''; d.voice = !!old.voice; d.aud = old.aud;
    for (const a of ['kids', 'adult']) {
      const moved = ['morning', 'evening'].flatMap(p => {
        const q = old.plans[a][p]; d.plans[a].times[p] = { start: q.start, end: q.end };
        return q.tasks.map(t => ({ ...t, id: p[0] + '-' + t.id, part: p, ...(t.after && { after: p[0] + '-' + t.after }) }));
      });
      d.plans[a].tasks = [...moved, ...d.plans[a].tasks.filter(t => t.part === 'day')];
      for (const [date, r] of Object.entries(old.days[a])) {
        const log = d.log[a][date] = { d: {}, s: {} };
        for (const p of ['morning', 'evening']) for (const k of ['d', 's']) for (const [id, v] of Object.entries(r[p]?.[k] ?? {})) log[k][p[0] + '-' + id] = v;
      }
    }
    return isValid(d) ? d : fresh();
  } catch { return fresh(); }
}
function load() {
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const now = read(KEY), old = read(OLD_KEY);
  return complete(isValid(now) ? now : old?.v === 1 ? fromV1(old) : fresh());
}
export const D = reactive(load());
watch(D, () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch {} }, { deep: true });

/* ---------- This visit ---------- */
export const S = reactive({ tab: 'today', part: 'morning', now: Date.now(), later: [], no: {}, closed: {}, toast: null, text: '', doneTab: 'did', stepId: '', stepAt: 0 });
const minutesNow = () => { const d = new Date(S.now); return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60; };
export const today = computed(() => dateKey(new Date(S.now)));
const weekday = computed(() => new Date(S.now).getDay());

/* ---------- Reading the plan ---------- */
export const kids = computed(() => D.aud === 'kids');
export const plan = computed(() => D.plans[D.aud]);
export const window_ = computed(() => plan.value.times[S.part]);
export const isToday = t => (!t.on || t.on === today.value) && (!t.days || t.days.includes(weekday.value));
export const label = t => t.short || t.name;
const EMPTY = { d: {}, s: {} };
export const logFor = (aud = D.aud) => D.log[aud][today.value] ?? EMPTY;
// Always hands back the watched copy from D. Returning the new object itself would save the tick but not redraw the screen.
const writeLog = (aud = D.aud) => { const l = D.log[aud]; if (!l[today.value]) l[today.value] = { d: {}, s: {}, n: {} }; if (!l[today.value].n) l[today.value].n = {}; return l[today.value]; };
export const isOpen = (t, aud) => { const l = logFor(aud); return l.d[t.id] == null && !l.s[t.id]; };
export const tasksFor = (aud, part) => D.plans[aud].tasks.filter(t => t.part === part && isToday(t));

export const tasks = computed(() => tasksFor(D.aud, S.part));
export const open = computed(() => { const i = t => S.later.indexOf(t.id); return tasks.value.filter(t => isOpen(t)).sort((a, b) => (!!a.last - !!b.last) || i(a) - i(b)); });
export const skipped = computed(() => tasks.value.filter(t => logFor().s[t.id]));
export const doneCount = computed(() => tasks.value.length - open.value.length - skipped.value.length);

/* ---------- Time ---------- */
// The current part uses the real time. Looking at another part works its sums out from that part's start.
export const inHours = computed(() => { const m = minutesNow(), w = window_.value; return S.part === partNow() || (m >= w.start - 60 && m <= w.end); });
export const clock = computed(() => inHours.value ? minutesNow() : window_.value.start);
export const work = computed(() => open.value.reduce((n, t) => n + t.min, 0));
// Latest start for each open step, counted back from the end of this part of the day.
export const schedule = computed(() => {
  let by = window_.value.end; const rows = [];
  for (const t of [...open.value].reverse()) { by -= t.min; if (t.at != null && t.at >= clock.value) by = Math.min(by, t.at); rows.unshift({ t, by }); }
  return rows;
});
export const slack = computed(() => schedule.value.length ? schedule.value[0].by - clock.value : window_.value.end - clock.value);
export function partNow() {
  const m = minutesNow(), t = plan.value.times;
  return m <= t.morning.end + 30 ? 'morning' : m < eveningBegins(t) ? 'day' : 'evening';
}

export const goalText = computed(() => plan.value.goals[S.part] + ' by ' + clockText(window_.value.end));

/* ---------- Stars: counted from the history, so undoing a step always gives its star back ---------- */
export const treats = computed(() => D.rewards[D.aud].treats);
export const stars = computed(() => Math.max(0, Object.values(D.log[D.aud]).reduce((n, l) => n + Object.keys(l.d).length, 0) - D.rewards[D.aud].spent.reduce((n, b) => n + b.cost, 0)));

/* ---------- Doing steps ---------- */
let toastTimer;
export function toast(msg, undo) { S.toast = { msg, undo }; clearTimeout(toastTimer); toastTimer = setTimeout(() => { S.toast = null; }, 6000); }
// The name is kept with the time, so history still reads right after a step is renamed or removed.
const record = (t, m, aud) => { const l = writeLog(aud); l.d[t.id] = m; l.n[t.id] = t.name; delete l.s[t.id]; };
export function undo(t, aud) { const l = writeLog(aud); delete l.d[t.id]; delete l.s[t.id]; }
export function done(t, aud) {
  const m = Math.floor(minutesNow()); record(t, m, aud); delete S.no[t.id];
  if (!aud || aud === D.aud) { flyStar(); if (!open.value.length) confetti(); }
  toast(label(t) + (t.must ? ' ticked at ' + clockText(m) : ' done'), () => undo(t, aud));
}
export const toggle = t => isOpen(t) ? done(t) : undo(t);
export function doneAll(list) { list = [...list]; list.forEach(t => record(t, Math.floor(minutesNow()))); if (list.length) { flyStar(list.length); if (!open.value.length) confetti(); } if (list.length) toast(list.length + ' done', () => list.forEach(t => undo(t))); }
export function skip(list) { list = [].concat(list); const l = writeLog(); list.forEach(t => { l.s[t.id] = 1; l.n[t.id] = t.name; }); toast(list.length > 1 ? list.length + ' skipped today' : 'Skipped today', () => list.forEach(t => undo(t))); }
export function later(t) { S.later = S.later.filter(id => id !== t.id).concat(t.id); toast('Moved to later'); }
export function resetPart() {
  const l = writeLog(), before = JSON.parse(JSON.stringify(l));
  tasks.value.forEach(t => { delete l.d[t.id]; delete l.s[t.id]; }); S.later = []; S.no = {}; S.closed = {};
  toast(PARTS[S.part] + ' started over', () => Object.assign(l, before));
}

/* ---------- Editing the plan: every change goes through these four ---------- */
const all = () => plan.value.tasks;
function place(t, beforeId) {
  let i = beforeId ? all().findIndex(x => x.id === beforeId) : -1;
  if (i < 0 && t.at != null) i = all().findIndex(x => x.part === t.part && x.at != null && x.at > t.at);
  if (i < 0) i = all().findIndex(x => x.part === t.part && x.last);
  all().splice(i < 0 ? all().length : i, 0, t);
}
export function addTask(fields) {
  const t = { min: 10, part: S.part, room: 'bed', icon: 'star', ...fields, id: 'c-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6) };
  place(t); return t;
}
export function updateTask(id, fields) {
  const t = all().find(x => x.id === id); if (!t) return;
  const before = { ...t }, at = all().indexOf(t), moved = fields.part && fields.part !== t.part;
  if (fields.name && fields.name !== t.name) ['short', 'tiny', 'check'].forEach(k => delete t[k]); // their wording no longer fits
  Object.assign(t, fields);
  if (moved) { all().splice(at, 1); delete t.last; place(t); }
  return () => { const i = all().findIndex(x => x.id === id); if (i >= 0) all().splice(i, 1); all().splice(at, 0, before); };
}
export function removeTask(id) {
  const i = all().findIndex(x => x.id === id); if (i < 0) return;
  const [t] = all().splice(i, 1); toast('Removed ' + label(t), () => all().splice(i, 0, t));
}
export function moveTask(id, part, beforeId) {
  const i = all().findIndex(x => x.id === id); if (i < 0 || id === beforeId) return;
  const [t] = all().splice(i, 1), before = { ...t };
  if (t.part !== part) { t.part = part; delete t.last; }
  const j = beforeId ? all().findIndex(x => x.id === beforeId) : -1;
  if (j >= 0) all().splice(j, 0, t); else all().push(t);
  toast('Moved ' + label(t), () => { all().splice(all().findIndex(x => x.id === id), 1); all().splice(i, 0, before); });
}
export const minutesOf = hhmm => hhmm.split(':').reduce((h, m) => h * 60 + +m, 0);
// Replaces one part of the day with what the builder made. Steps that were already there keep their id and history.
export function saveRoutine(part, { goal, start, end, list }) {
  const p = plan.value, before = { tasks: p.tasks, goal: p.goals[part], times: { ...p.times[part] } };
  const made = list.map((c, i) => ({ ...c, part, id: c.id ?? 'c-' + Date.now() + '-' + part[0] + i }));
  p.tasks = [...p.tasks.filter(t => t.part !== part), ...made]; p.goals[part] = goal; p.times[part] = { start, end };
  return () => { p.tasks = before.tasks; p.goals[part] = before.goal; p.times[part] = before.times; };
}

/* ---------- Reset: 'today', 'history', 'plan' or 'all'. Returns an undo that puts back exactly what was there ---------- */
export function resetData(what) {
  const before = JSON.stringify(D), tab = S.tab, a = D.aud;
  if (what === 'today') delete D.log[a][today.value];
  if (what === 'history') { D.log[a] = {}; D.rewards[a].spent = []; }
  if (what === 'plan') D.plans[a] = starterPlans()[a];
  if (what === 'all') { try { localStorage.removeItem(OLD_KEY); } catch {} Object.assign(D, complete(fresh())); delete D.three; setPart(partNow(), true); S.stepId = ''; S.tab = 'welcome'; }
  S.later = []; S.no = {}; S.closed = {};
  return () => { Object.assign(D, JSON.parse(before)); S.tab = tab; };
}

/* ---------- Voice ---------- */
export const canSpeak = 'speechSynthesis' in window;
export function say(text, always) {
  if (!canSpeak || !(always || D.voice)) return;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); const voice = preferredVoice(speechSynthesis.getVoices());
    if (voice) { u.voice = voice; u.lang = voice.lang; }
    u.rate = .95; speechSynthesis.speak(u); } catch {}
}
export const hush = () => { try { speechSynthesis.cancel(); } catch {} };

/* ---------- Moving around ---------- */
export function setPart(p, fresh = S.part !== p) { S.part = p; if (fresh) { S.later = []; S.closed = {}; S.no = {}; } }
export function setAudience(a) { D.aud = a; setPart(partNow(), true); }
export function setView(id) { D.view[D.aud] = id; }
export function setStyle(id) { D.style[D.aud] = id; }

/* ---------- Style tour: shows each look on the real screen, keeps your votes, then narrows it down ---------- */
let allStyles = [];
export const knowStyles = ids => { allStyles = ids; for (const a of ['kids', 'adult']) if (!ids.includes(D.style[a])) D.style[a] = ids[0]; };
export function startTour(ids = allStyles) { D.tour = { ids, at: 0, votes: {}, over: false }; setStyle(ids[0]); S.tab = 'today'; }
export function tourStep(by) { const t = D.tour, n = t.at + by; if (n < 0) return; if (n >= t.ids.length) { t.over = true; S.tab = 'styles'; return; } t.at = n; setStyle(t.ids[n]); S.tab = 'today'; }
export function vote(v) { D.tour.votes[D.tour.ids[D.tour.at]] = v; tourStep(1); }

// Remembers where you were: screen, part of the day, what you put off, and the running timer.
const KEEP = ['part', 'later', 'no', 'closed', 'stepId', 'stepAt', 'doneTab'];
function resume() {
  const s = D.session; setPart(partNow());
  if (!s || s.date !== today.value || Date.now() - s.at > 2 * 36e5) return;
  KEEP.forEach(k => { if (s[k] !== undefined) S[k] = JSON.parse(JSON.stringify(s[k])); });
  if (!PARTS[S.part]) S.part = partNow();
  if (['today', 'do', 'focus', 'plan', 'done', 'styles', 'settings'].includes(s.tab)) S.tab = s.tab;
}
const remember = () => { D.session = { date: today.value, at: Date.now(), tab: S.tab, ...Object.fromEntries(KEEP.map(k => [k, S[k]])) }; };

export function startClock() {
  resume();
  watch(() => S.tab, () => { S.toast = null; }, { flush: 'sync' });
  watch(() => [S.tab, ...KEEP.map(k => S[k])], remember, { deep: true });
  // A step's timer starts when it is first shown, and survives leaving and coming back.
  watch(() => [S.tab, open.value[0]?.id], ([tab, id]) => { if (tab === 'do' && id && (S.stepId !== id || Date.now() - S.stepAt > 36e5)) { S.stepId = id; S.stepAt = S.now = Date.now(); } }, { immediate: true, flush: 'sync' });
  for (const a of ['kids', 'adult']) D.plans[a].tasks = D.plans[a].tasks.filter(t => !t.on || t.on >= today.value); // clear finished one-offs
  setInterval(() => { const d = today.value; S.now = Date.now(); if (d !== today.value) setPart(partNow(), true); }, 1000);
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => { if (document.hidden) hiddenAt = Date.now(); else { S.now = Date.now(); if (Date.now() - hiddenAt > 2 * 36e5) { setPart(partNow()); S.tab = D.seen ? 'today' : 'welcome'; } } });
}

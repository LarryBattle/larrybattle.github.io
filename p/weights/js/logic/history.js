// Finished workouts: { id, day:'YYYY-MM-DD' or '', start, end (ms or 0), slot, title, src, ex:[{ name, k, sets:[{ w, r, u, d, raw? }] }] }
import { iso, isDay } from '../../../shared/dates.js';
import { clean } from '../../../shared/share.js';
import { parse, parseReps, toKg, convert, show, tidy } from './units.js';
import { goodId, newId, norm } from '../data/program.js';
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : '';
/** One set from typed text. Text that is not a number is kept in raw instead of being thrown away. */
export function readSet(w, r, u, d) {
  const a = parse(w), b = parseReps(r), out = { w: a ?? null, r: b ?? null, u: u === 'kg' ? 'kg' : 'lb', d: !!d };
  if (a === undefined || b === undefined) out.raw = clean.str(`${w ?? ''} × ${r ?? ''}`, 60); return out;
}
/** A record of the old PPL Tracker. It only knew pounds. Returns null when it is not a record at all. */
export function fromOld(rec) {
  if (!rec || typeof rec !== 'object' || Array.isArray(rec)) return null;
  const t = rec.date === null || rec.date === undefined || rec.date === '' ? NaN : new Date(rec.date).getTime(), ms = Number.isFinite(t) ? t : 0;
  const day = clean.str(typeof rec.day === 'string' ? rec.day : '', 30).trim(), v = clean.str(typeof rec.variant === 'string' ? rec.variant : '', 10).trim(), slot = `${day}-${v}`.toLowerCase();
  const arr = x => Array.isArray(x) ? x : x && typeof x === 'object' ? Object.values(x) : [];
  return {
    id: `old-${String(rec.id).replace(/[^\w.-]/g, '_').slice(0, 40)}-${ms.toString(36)}`, day: ms ? iso(new Date(ms)) : '', start: ms, end: ms, slot: goodId(slot) ? slot : '', title: `${cap(day)} ${v}`.trim() || 'Workout', src: 'old',
    ex: arr(rec.exercises).filter(e => e && typeof e === 'object').map(e => ({ name: clean.str(typeof e.name === 'string' ? e.name : '', 80).trim() || 'Unnamed exercise', k: '', sets: arr(e.sets).filter(s => s && typeof s === 'object').map(s => readSet(s.weight, s.reps, 'lb', s.done === true || s.done === 'true')) })),
  };
}
/** Checks one workout from a backup file. */
export function cleanWorkout(x) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null; const ms = v => Number.isFinite(v) && v > 0 && v < 864e13 ? Math.round(v) : 0, start = ms(x.start);
  return {
    id: goodId(x.id) ? x.id : newId('w'), day: isDay(x.day) ? x.day : start ? iso(new Date(start)) : '', start: start || (isDay(x.day) ? new Date(x.day + 'T12:00').getTime() : 0), end: ms(x.end), slot: goodId(x.slot) ? x.slot : '', title: clean.str(x.title, 60).trim() || 'Workout', src: x.src === 'old' ? 'old' : '',
    ex: clean.list(x.ex, 80, e => e && typeof e === 'object' ? { name: clean.str(e.name, 80).trim() || 'Unnamed exercise', k: clean.one(e.k, ['', 'bar', 'free', 'added', 'body']), sets: clean.list(e.sets, 80, s => { if (!s || typeof s !== 'object') return null; const o = { w: parse(s.w) ?? null, r: parseReps(s.r) ?? null, u: s.u === 'kg' ? 'kg' : 'lb', d: s.d === true }; if (typeof s.raw === 'string' && s.raw) o.raw = clean.str(s.raw, 60); return o; }) } : null),
  };
}
export function cleanHistory(list) { if (!Array.isArray(list)) throw Error('That backup has no readable workout history.'); if (list.length > 50000) throw Error('That backup holds too many workouts.'); const seen = new Map(); for (const x of list) { const w = cleanWorkout(x); if (w) seen.set(w.id, w); } return order([...seen.values()]); }
export const order = list => list.sort((a, b) => b.start - a.start || (a.id < b.id ? 1 : -1));
export const counts = s => s.d || s.w !== null || s.r !== null || !!s.raw;
export const setCount = w => w.ex.reduce((n, e) => n + e.sets.filter(counts).length, 0);
/** name -> sessions, newest first. Undated workouts cannot be placed in time, so they stay out. */
export function byExercise(list) {
  const map = new Map(); for (const w of list) if (w.day) for (const e of w.ex) { if (!e.sets.some(counts)) continue; const k = norm(e.name); if (!map.has(k)) map.set(k, { name: e.name, k: '', sessions: [] }); const m = map.get(k); m.k ||= e.k; m.sessions.push({ id: w.id, day: w.day, sets: e.sets.filter(counts) }); }
  return map;
}
/** The day after the most recent one in the cycle. Empty workouts and days since removed are passed over. */
export function nextDay(days, list) { if (!days.length) return null; for (const w of list) { if (!w.day || !setCount(w)) continue; const i = days.findIndex(d => d.id === w.slot); if (i >= 0) return days[(i + 1) % days.length]; } return days[0]; }
/** Epley estimate, used only up to 12 reps where it is reasonable. */
export const oneRep = (w, r) => r === 1 ? w : w * (1 + r / 30);
export const isBody = k => k === 'body' || k === 'added';
/** What one session is worth for the charts. Weights in the display unit. */
export function measure(session, kind, unit) {
  let best = null, work = 0, used = false, heavy = null, most = null, mostAt = null;
  for (const s of session.sets) {
    if (s.r === null || s.r <= 0) continue; const w = s.w === null ? null : convert(s.w, s.u, unit);
    if (w !== null && (heavy === null || w > heavy.v)) heavy = { v: w, s }; if (most === null || s.r > most) { most = s.r; mostAt = s; }
    if (isBody(kind)) { work += s.r; used = true; } else if (w !== null) { work += w * s.r; used = true; if (w > 0 && s.r <= 12) { const e = oneRep(w, s.r); if (best === null || e > best.v) best = { v: e, s }; } }
  }
  if (kind === 'heavy') best = heavy; if (kind === 'body') best = most === null ? null : { v: most, s: mostAt }; if (kind === 'added') best = most === null ? null : { v: heavy?.v ?? 0, s: heavy?.s ?? mostAt };
  return { id: session.id, day: session.day, best: best?.v ?? null, set: best?.s ?? null, heavy, work: used ? work : null };
}
/** Lifts only ever done for more than 12 reps have no strength estimate, so their heaviest weight is charted. */
export const chartKind = (sessions, kind) => isBody(kind) || sessions.some(s => measure(s, kind, 'kg').best !== null) ? kind : 'heavy';
export const metric = (kind, unit) => kind === 'heavy' ? { best: 'Heaviest weight', work: 'Total work (weight × reps)', bu: unit, wu: unit } : kind === 'body' ? { best: 'Most reps in one set', work: 'Total reps', bu: 'reps', wu: 'reps' } : kind === 'added' ? { best: 'Heaviest added weight', work: 'Total reps', bu: unit, wu: 'reps' } : { best: 'Estimated one-rep strength', work: 'Total work (weight × reps)', bu: unit, wu: unit };
/** Long histories are grouped by month: best of the month, and the sum of its work. */
export function series(sessions, kind, unit, from = '') {
  const rows = sessions.filter(s => s.day >= from).map(s => measure(s, kind, unit)).filter(m => m.best !== null || m.work !== null).reverse();
  if (rows.length <= 60) return { by: 'workout', rows }; const m = new Map();
  for (const r of rows) { const k = r.day.slice(0, 7), o = m.get(k); if (!o) m.set(k, { ...r, day: k + '-01' }); else { if (r.best !== null && (o.best === null || r.best > o.best)) { o.best = r.best; o.set = r.set; } o.work = (o.work ?? 0) + (r.work ?? 0); } }
  return { by: 'month', rows: [...m.values()] };
}
/** Best session measure ever, or null. */
export const record = (sessions, kind, unit) => sessions.map(s => measure(s, kind, unit)).reduce((a, b) => b.best !== null && (!a || b.best >= a.best) ? b : a, null);
export const setText = (s, unit, kind = '') => s.raw ? `“${s.raw}” as typed` : s.w === null && s.r === null ? 'done' : kind === 'body' && !s.w ? `${s.r ?? '?'} reps` : `${s.w === null ? (isBody(kind) ? 'body weight' : 'no weight') : (isBody(kind) ? '+' : '') + show(s.w, s.u, unit) + ' ' + unit} × ${s.r ?? '?'}`;
const cell = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
/** One row per set, in the unit it was lifted in. Text that a spreadsheet would run as a formula is defused. */
export function csv(list) {
  const time = ms => { if (!ms) return ''; const d = new Date(ms); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const rows = [['date', 'start', 'workout', 'exercise', 'set', 'weight', 'unit', 'reps', 'ticked', 'as typed']];
  for (const w of [...list].reverse()) for (const e of w.ex) e.sets.forEach((s, i) => counts(s) && rows.push([w.day, time(w.start), w.title, e.name, i + 1, s.w === null ? '' : tidy(s.w), s.w === null ? '' : s.u, s.r ?? '', s.d ? 'yes' : 'no', s.raw ?? '']));
  return '\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';
}
export const PLATES = [1, 20, 60, 120, 200, 320, 480, 700, 1000, 1400, 2000, 3000];
/** Unit 03 grows with sets, not kilograms, so it treats every body the same. */
export function armor(list) { const n = list.reduce((a, w) => a + setCount(w), 0), level = PLATES.filter(p => n >= p).length; return { n, level, next: PLATES[level] ?? null }; }
export { toKg };

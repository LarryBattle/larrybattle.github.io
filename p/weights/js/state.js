import { reactive, shallowRef, computed, ref } from '../../shared/vue.js';
import { createStore } from '../../shared/store.js';
import { saveFile } from '../../shared/files.js';
import { today as todayIso, addMonths } from '../../shared/dates.js';
import { clean } from '../../shared/share.js';
import { say } from '../../shared/ui.js';
import * as vault from './vault.js';
import { starter, cleanProgram, known, norm } from './data/program.js';
import { RULE, cleanRule, suggest } from './logic/suggest.js';
import { cleanHistory, order, byExercise, nextDay, armor } from './logic/history.js';
import { cards, cleanDrafts, keyOf, newDraft, newItem, blank, started, toWorkout, filled, offer } from './logic/draft.js';
const raw = x => JSON.parse(JSON.stringify(x));
const PLATES = { lb: [45, 35, 25, 10, 5, 2.5], kg: [25, 20, 15, 10, 5, 2.5, 1.25] };
const defaults = { program: starter(), settings: { unit: 'lb', rule: { ...RULE }, rest: { auto: true, sound: true, buzz: true }, bar: { lb: 45, kg: 20 }, plates: PLATES }, drafts: {}, rest: null, outbox: [], exportedAt: '' };
function cleanSettings(s) {
  const num = (v, or) => { v = Number(v); return Number.isFinite(v) && v >= 0 && v <= 200 ? v : or; }, plates = (v, or) => { const l = clean.list(v, 14, x => Number.isFinite(x) && x > 0 && x <= 200 ? x : null); return l.length ? l : or; };
  return { unit: clean.one(s?.unit, ['lb', 'kg']), rule: cleanRule(s?.rule), rest: { auto: s?.rest?.auto !== false, sound: s?.rest?.sound !== false, buzz: s?.rest?.buzz !== false }, bar: { lb: num(s?.bar?.lb, 45), kg: num(s?.bar?.kg, 20) }, plates: { lb: plates(s?.plates?.lb, PLATES.lb), kg: plates(s?.plates?.kg, PLATES.kg) } };
}
/** Everything except finished workouts, which wait in `outbox` only until the vault confirms it has them. */
const store = createStore({ key: 'lb.weights', app: 'weights', defaults, check: d => ({ program: cleanProgram(d.program), settings: cleanSettings(d.settings), drafts: cleanDrafts(d.drafts), rest: null, outbox: cleanHistory(d.outbox ?? []), exportedAt: clean.str(d.exportedAt, 30) }) });
export const data = store.data;
export const save = store.save;
const rowsRef = shallowRef([]);
export const vaultState = reactive({ ready: false, blocked: false, oldProblem: false, moved: 0 });
/** Newest first. The outbox is included, so a workout shows even before (or without) the vault. */
export const history = computed(() => { const m = new Map(rowsRef.value.map(w => [w.id, w])); for (const w of data.outbox) if (!m.has(w.id)) m.set(w.id, w); return order([...m.values()]); });
export const sessions = computed(() => byExercise(history.value));
export const sessionsOf = name => sessions.value.get(norm(name))?.sessions ?? [];
export const kindOf = name => { for (const d of data.program.days) for (const e of d.ex) if (norm(e.name) === norm(name)) return e.kind; return known(name)?.kind || sessions.value.get(norm(name))?.k || 'free'; };
export const unit = computed(() => data.settings.unit);
export const unitArmor = computed(() => armor(history.value));

const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('lb.weights') : null;
if (channel) channel.onmessage = () => load();
const tell = () => channel?.postMessage('changed');
async function load() { try { rowsRef.value = await vault.all(); vaultState.blocked = false; } catch (e) { console.info('History storage is not available:', e?.message); vaultState.blocked = true; } }
const stored = async (work, fallback) => { try { await work(); vaultState.blocked = false; tell(); return true; } catch (e) { console.info('History was not saved to storage:', e?.message); vaultState.blocked = true; fallback?.(); return false; } };
const gone = new Set(); // Deleted during this visit, in case a save was still on its way.
/** Hands finished workouts to the vault. They leave the outbox only after the vault has them. */
export async function drain() {
  const list = raw(data.outbox); if (!list.length) return; const ids = new Set(list.map(w => w.id));
  if (await stored(() => vault.put(list))) { rowsRef.value = [...rowsRef.value.filter(w => !ids.has(w.id)), ...list.filter(w => !gone.has(w.id))]; data.outbox = data.outbox.filter(w => !ids.has(w.id)); save(); }
}
export async function begin() {
  for (const [id, d] of Object.entries(data.drafts)) if (!started(d) && d.day !== todayIso()) delete data.drafts[id];
  await load();
  if (!vaultState.blocked) { await drain(); try { const r = await vault.migrate(); vaultState.oldProblem = false; if (r.added) { vaultState.moved = r.added; await load(); tell(); say(`${r.added} workout${r.added === 1 ? '' : 's'} from the old tracker moved over.`); } } catch (e) { console.info('Old workouts will be tried again next time:', e?.message); vaultState.oldProblem = true; } }
  vaultState.ready = true;
}
export async function saveWorkout(w) { gone.delete(w.id); const i = data.outbox.findIndex(x => x.id === w.id); if (i >= 0) data.outbox.splice(i, 1, w); else data.outbox.push(w); rowsRef.value = rowsRef.value.filter(x => x.id !== w.id); save(); await drain(); }
export async function deleteWorkout(id) { data.outbox = data.outbox.filter(w => w.id !== id); save(); gone.add(id); rowsRef.value = rowsRef.value.filter(w => w.id !== id); if (vaultState.blocked) return; if (!await stored(() => vault.remove(id))) { gone.delete(id); await load(); say('That could not be deleted. Try again.'); } }

/** What DataBox needs: one file holding settings, program, work in progress and all history. */
export const dataStore = {
  status: reactive({ get ok() { return store.status.ok && !problem.value; }, get message() { return problem.value || store.status.message; }, get canUndoImport() { return store.status.canUndoImport; } }),
  exportText: () => { const p = JSON.parse(store.exportText()); p.data.history = raw(history.value); p.data.outbox = []; return JSON.stringify(p, null, 1); },
  exportFile() { data.exportedAt = todayIso(); saveFile(`weights-backup-${todayIso()}.json`, this.exportText(), 'application/json'); },
  importText(text) {
    try {
      if (text.length > 6e7) throw Error('That file is too large.'); let p; try { p = JSON.parse(text); } catch { throw Error('That file is not a backup from this app.'); }
      if (p?.app !== 'weights' || !p.data || typeof p.data !== 'object') throw Error('That file is not a backup from this app.');
      const list = cleanHistory(p.data.history), rest = { ...p, data: { ...p.data, outbox: [] } }; delete rest.data.history;
      const pending = raw(data.outbox); problem.value = '';
      const failed = store.importText(JSON.stringify(rest)); if (failed) return failed;
      queue(async () => { if (pending.length) await vault.put(pending); await vault.replaceAll(list); }, () => { data.outbox = list; }); return '';
    } catch (e) { return e.message || 'That file could not be read.'; }
  },
  undoImport() { store.undoImport(); if (vaultState.blocked) return; data.outbox = []; queue(() => vault.restore()); },
  reset() { const pending = raw(data.outbox); store.reset(); if (vaultState.blocked) return; queue(async () => { if (pending.length) await vault.put(pending); await vault.replaceAll([]); }); },
};
const problem = ref('');
let line = Promise.resolve();
function queue(work, fallback) { line = line.then(async () => { const ok = await stored(work, fallback); if (ok) await load(); else if (!fallback) problem.value = 'The browser refused to change the workout history. Nothing was removed.'; else rowsRef.value = []; }); return line; }
export const settled = () => line;

/* Today */
export const now = ref(Date.now());
export const todayDay = ref(todayIso());
const tick = () => { now.value = Date.now(); const t = todayIso(); if (t !== todayDay.value) todayDay.value = t; };
setInterval(tick, 500);
// A page brought back from the background may have missed changes made in another tab, so read them again.
const wake = () => { if (document.hidden) return; tick(); try { const v = localStorage.getItem('lb.weights'); if (v) dispatchEvent(new StorageEvent('storage', { key: 'lb.weights', newValue: v })); } catch { } if (vaultState.ready) load().then(drain); };
document.addEventListener('visibilitychange', wake); addEventListener('pageshow', e => e.persisted && wake());

export const picked = ref('');
export const upNext = computed(() => nextDay(data.program.days, history.value));
export const active = computed(() => Object.entries(data.drafts).filter(([, d]) => started(d)).sort((a, b) => b[1].touched - a[1].touched)[0]?.[0] ?? '');
export const currentId = computed(() => (picked.value && (data.program.days.some(d => d.id === picked.value) || started(data.drafts[picked.value]))) ? picked.value : active.value || upNext.value?.id || '');
export const dayOf = id => data.program.days.find(d => d.id === id) ?? null;
/** Days no longer in the program that still hold an unfinished workout. */
export const strays = computed(() => Object.entries(data.drafts).filter(([id, d]) => !dayOf(id) && started(d)).map(([id, d]) => ({ id, name: d.title })));
const barNow = () => data.settings.bar[unit.value];
export const target = ex => suggest(ex, sessionsOf(ex.name), cleanRule(data.settings.rule), unit.value, todayDay.value, barNow());

/** The stored set to write to, creating the draft and the exercise on first use. */
function cell(dayId, card, i) {
  const t = Date.now(); let d = data.drafts[dayId];
  if (!d || !started(d)) { const keep = d?.day === todayIso() ? d.items : {}; data.drafts[dayId] = { ...newDraft(dayOf(dayId) ?? { name: d?.title ?? 'Workout' }, t), items: keep, at: d?.at ?? null }; d = data.drafts[dayId]; }
  d.touched = t; d.items[card.key] ??= newItem(raw(card.ex), unit.value); const it = d.items[card.key]; while (it.sets.length <= i) it.sets.push(blank(unit.value)); return it.sets[i];
}
/** Each keystroke is written straight away. */
export function type(dayId, card, i, field, value, u = unit.value) { const s = cell(dayId, card, i); if (field === 'w' && s.w === '') s.u = u; s[field] = value.slice(0, 12); s.f = false; save(); }
export function setDone(dayId, card, i, on) {
  const s = cell(dayId, card, i), t = target(card.ex);
  if (on) { const o = offer(data.drafts[dayId].items[card.key].sets, i, t); if (s.w === '' && o.w !== '' && (card.ex.kind !== 'body' || o.w !== '0')) Object.assign(s, o); if (s.r === '') s.r = String(t.r); s.f = false; }
  s.d = on; save();
}
export function fillFrom(dayId, card, list) { cell(dayId, card, 0); list.forEach((x, i) => { const s = cell(dayId, card, i); if (s.d || !s.f && (s.w !== '' || s.r !== '')) return; if (x.w !== null) { s.w = String(x.w); s.u = x.u; } if (x.r !== null) s.r = String(x.r); s.f = true; }); save(); }
export function moreSets(dayId, card, n) { cell(dayId, card, 0); data.drafts[dayId].items[card.key].more = n; save(); }
export const leftOut = id => Object.values(data.drafts[id]?.items ?? {}).reduce((n, it) => n + it.sets.filter(filled).length, 0);
export function finish(id) {
  const d = data.drafts[id], day = dayOf(id), w = d && toWorkout(raw(d), id, day && raw(day), Date.now()); if (!w) return null; const back = raw(d); store.status.canUndoImport = false;
  data.outbox.push(w); delete data.drafts[id]; data.rest = null; picked.value = ''; save(); drain();
  return { w, undo() { data.drafts[id] = back; picked.value = id; save(); deleteWorkout(w.id); } };
}
export function discard(id) { const back = raw(data.drafts[id]); delete data.drafts[id]; data.rest = null; save(); return () => { data.drafts[id] = back; picked.value = id; save(); }; }

/* Rest timer: only start and end times are kept, so it is right after a refresh or a sleeping phone. */
let tab = 'x'; try { tab = sessionStorage.getItem('lb.weights.tab') || Math.random().toString(36).slice(2); sessionStorage.setItem('lb.weights.tab', tab); } catch { }
let audio = null, rung = 0;
export function wakeAudio() { try { audio ??= new AudioContext(); if (audio.state === 'suspended') audio.resume(); } catch { } }
export function startRest(sec, name) { if (!sec) return; const t = Date.now(); data.rest = { start: t, end: t + sec * 1000, by: tab, name: name ?? '' }; save(); }
export function shiftRest(sec) { if (data.rest) { data.rest.end = Math.max(Date.now(), data.rest.end + sec * 1000); save(); } }
export function stopRest() { data.rest = null; save(); }
export function ring() {
  const r = data.rest; if (!r || rung === r.end) return; rung = r.end; if (r.by !== tab || Date.now() - r.end > 4000) return; // Woke up late: show it, don't beep now.
  if (data.settings.rest.buzz) try { navigator.vibrate?.([180, 90, 180]); } catch { }
  if (data.settings.rest.sound && audio?.state === 'running') [0, .22].forEach(at => { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at; o.frequency.value = 660 + at * 1000; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.25, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .2); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .22); });
}
export { addMonths, cards, keyOf, started, starter };

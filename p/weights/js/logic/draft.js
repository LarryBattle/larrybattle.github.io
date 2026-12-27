// A workout in progress. Text is stored exactly as typed, so "62." survives a refresh as "62.".
import { iso, isDay } from '../../../shared/dates.js';
import { clean } from '../../../shared/share.js';
import { parse, parseReps } from './units.js';
import { cleanExercise, goodId, newId } from '../data/program.js';
import { readSet, counts } from './history.js';
export const keyOf = ex => `${ex.id}:${ex.name}`;
export const blank = u => ({ w: '', r: '', u, d: false, f: false });
/** f marks numbers put in by "Fill". They count once ticked or edited, never before. */
export const has = s => !!s && (s.d || !s.f && (s.w !== '' || s.r !== ''));
export const filled = s => !!s && s.f && !s.d && (s.w !== '' || s.r !== '');
export const started = d => !!d && Object.values(d.items).some(i => i.sets.some(has));
export const newDraft = (day, now) => ({ id: newId('w'), title: day.name, start: now, day: iso(new Date(now)), touched: now, at: null, items: {} });
export const newItem = (ex, unit) => ({ ...ex, more: 0, sets: Array.from({ length: ex.sets }, () => blank(unit)) });
/** Cards to show: the program's exercises, then any with sets that have since left the program. */
export function cards(day, draft) {
  const list = (day?.ex ?? []).map(ex => ({ key: keyOf(ex), ex, item: draft?.items[keyOf(ex)] ?? null, extra: false })), keys = new Set(list.map(c => c.key));
  for (const [key, item] of Object.entries(draft?.items ?? {})) if (!keys.has(key) && item.sets.some(has)) list.push({ key, ex: item, item, extra: true });
  return list;
}
export function rows(card, unit) { const s = card.item?.sets ?? [], last = s.findLastIndex(x => has(x) || filled(x)); return Array.from({ length: Math.max(card.extra ? 0 : card.ex.sets, card.item?.more ?? 0, last + 1) }, (_, i) => s[i] ?? blank(unit)); }
/** The finished record, or null when nothing was typed or ticked. */
export function toWorkout(draft, dayId, day, now) {
  const ex = cards(day, draft).filter(c => c.item?.sets.some(has)).map(c => ({ name: c.ex.name, k: c.ex.kind, sets: c.item.sets.filter(has).map(s => readSet(s.w, s.r, s.u, s.d)).filter(counts) })).filter(e => e.sets.length);
  return ex.length ? { id: draft.id, day: draft.day, start: draft.start, end: Math.max(draft.start, now), slot: dayId, title: day?.name ?? draft.title, src: '', ex } : null;
}
/** The weight to offer for set i: what the set before used, if it is in the current unit, otherwise the target. */
export function offer(rows, i, target) { for (let j = i - 1; j >= 0; j--) if (rows[j].w !== '' && rows[j].u === target.u && parse(rows[j].w) !== undefined) return { w: rows[j].w, u: rows[j].u }; return { w: target.w === null ? '' : String(target.w), u: target.u }; }
export const bad = s => ({ w: parse(s.w) === undefined, r: parseReps(s.r) === undefined });
export function cleanDrafts(x) {
  const out = {}; if (!x || typeof x !== 'object') return out;
  for (const [id, d] of Object.entries(x).slice(0, 20)) {
    if (!goodId(id) || !d || typeof d !== 'object' || !d.items || typeof d.items !== 'object') continue; const start = Number.isFinite(d.start) && d.start > 0 && d.start < 864e13 ? d.start : Date.now(), items = {};
    for (const it of Object.values(d.items).slice(0, 60)) { const e = cleanExercise(it); if (e) items[keyOf(e)] = { ...e, more: clean.int(it.more, 0, 40, 0), sets: clean.list(it.sets, 40, s => s && typeof s === 'object' ? { w: clean.str(s.w, 12), r: clean.str(s.r, 12), u: s.u === 'kg' ? 'kg' : 'lb', d: s.d === true, f: s.f === true } : null) }; }
    out[id] = { id: goodId(d.id) ? d.id : newId('w'), title: clean.str(d.title, 40) || 'Workout', start, day: isDay(d.day) ? d.day : iso(new Date(start)), touched: Number.isFinite(d.touched) ? d.touched : start, at: null, items };
  }
  return out;
}

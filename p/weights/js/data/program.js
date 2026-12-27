// The starter program and the exercise list, plus the one function that decides what a shared program may hold.
import { clean } from '../../../shared/share.js';
export const KINDS = { bar: 'Barbell', free: 'Dumbbell, cable or machine', added: 'Body weight, with added weight', body: 'Body weight' };
const ex = (name, sets, lo, hi, kind = 'free', rest = 90, step = 1, each = false) => ({ name, sets, lo, hi, kind, rest, step, each });
const face = ex('Face Pulls', 3, 15, 20, 'free', 60, .5), shrug = ex('Dumbbell Shrugs', 3, 12, 15, 'free', 60), hammer = ex('Hammer Curl', 2, 12, 12, 'free', 60, .5), pull = ex('Weighted Pull-ups', 3, 6, 8, 'added', 150, .5),
  row = ex('Cable Row (Close Grip)', 3, 10, 12, 'free', 90), lateral = ex('Cable Lateral Raise', 3, 15, 20, 'free', 60, .5), push = ex('Tricep Pushdown', 3, 10, 12, 'free', 60, .5), over = ex('Overhead Tricep Extension', 2, 12, 15, 'free', 60, .5),
  rdl = ex('Romanian Deadlift', 3, 8, 10, 'bar', 120), split = ex('Bulgarian Split Squat', 3, 8, 8, 'free', 90, 1, true), calf = ex('Standing Calf Raise', 4, 10, 15, 'free', 60);
const DAYS = [
  ['push-a', 'Push A', [ex('Barbell Bench Press', 4, 5, 5, 'bar', 180), ex('Overhead Press', 3, 6, 8, 'bar', 150, .5), ex('Incline DB Press', 3, 8, 12), lateral, push, over]],
  ['pull-a', 'Pull A', [ex('Deadlift (Conventional)', 3, 5, 5, 'bar', 180), pull, row, face, shrug, ex('Barbell Curl', 3, 10, 12, 'bar', 60, .5), hammer]],
  ['legs-a', 'Legs A', [ex('Barbell Back Squat', 4, 5, 5, 'bar', 180), rdl, split, ex('Leg Curl (Seated)', 3, 10, 12), calf, ex('Ab Wheel Rollout', 3, 10, 15, 'body', 60)]],
  ['push-b', 'Push B', [ex('Incline DB Press', 3, 8, 10, 'free', 120), ex('DB Overhead Press', 3, 10, 10), ex('Dips (Weighted)', 3, 8, 12, 'added', 120, .5), lateral, push, over]],
  ['pull-b', 'Pull B', [ex('Barbell Row', 4, 6, 6, 'bar', 150), pull, row, face, shrug, ex('Dumbbell Curl', 3, 10, 12, 'free', 60, .5), hammer]],
  ['legs-b', 'Legs B', [ex('Front Squat', 3, 6, 6, 'bar', 180), rdl, split, ex('Leg Curl (Lying)', 3, 10, 12), calf, ex('Hanging Leg Raise', 3, 10, 15, 'body', 60)]],
];
export const starter = () => ({ name: 'Push, pull, legs', days: DAYS.map(([id, name, list]) => ({ id, name, ex: list.map((e, i) => ({ id: `${id}-${i + 1}`, ...e })) })) });
export const CATALOG = [...new Map([...DAYS.flatMap(d => d[2]), ex('Close-Grip Bench Press', 3, 8, 10, 'bar', 120), ex('Machine Chest Press', 3, 8, 12), ex('Cable Fly', 3, 12, 15, 'free', 60, .5), ex('Push-ups', 3, 10, 20, 'body', 60), ex('Seated Shoulder Press', 3, 8, 12), ex('Lat Pulldown', 3, 8, 12), ex('Chin-ups', 3, 5, 10, 'body', 120), ex('Inverted Row', 3, 8, 15, 'body', 90), ex('One-Arm Dumbbell Row', 3, 8, 12, 'free', 90, 1, true), ex('Rear Delt Fly', 3, 12, 20, 'free', 60, .5), ex('Preacher Curl', 3, 10, 12, 'free', 60, .5), ex('Trap Bar Deadlift', 3, 5, 5, 'bar', 180), ex('Hip Thrust', 3, 8, 12, 'bar', 120), ex('Leg Press', 3, 8, 12, 'free', 120), ex('Goblet Squat', 3, 8, 12), ex('Leg Extension', 3, 10, 15, 'free', 60), ex('Walking Lunge', 3, 10, 12, 'free', 90, 1, true), ex('Seated Calf Raise', 3, 12, 20, 'free', 60), ex('Back Extension', 3, 10, 15, 'body', 60)].map(e => [e.name, e])).values()].sort((a, b) => a.name.localeCompare(b.name));
export const norm = name => String(name).trim().replace(/\s+/g, ' ').toLowerCase();
export const known = name => CATALOG.find(e => norm(e.name) === norm(name));
export const newId = (p = 'x') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const goodId = v => typeof v === 'string' && /^[a-z0-9][\w.-]{0,79}$/i.test(v);
export const reps = e => (e.lo === e.hi ? `${e.lo}` : `${e.lo} to ${e.hi}`) + (e.each ? ' each side' : '');
const STEPS = [1, .5, 2];
export function cleanExercise(e) {
  if (!e || typeof e !== 'object') return null; const name = clean.str(e.name, 60).trim(); if (!name) return null;
  const lo = clean.int(e.lo, 1, 100, 8), hi = Math.max(lo, clean.int(e.hi, 1, 100, lo));
  return { id: goodId(e.id) ? e.id : newId('e'), name, sets: clean.int(e.sets, 1, 12, 3), lo, hi, kind: clean.one(e.kind, ['free', 'bar', 'added', 'body']), rest: clean.int(e.rest, 0, 900, 90), step: clean.one(e.step, STEPS), each: clean.bool(e.each) };
}
/** Any program from outside: a link, a backup or old storage. freshIds is for links, so nothing can land on existing work. */
export function cleanProgram(p, freshIds = false) {
  const ids = new Set(), own = (id, k) => { let v = freshIds || ids.has(id) ? newId(k) : id; ids.add(v); return v; };
  return { name: clean.str(p?.name, 60).trim() || 'Program', days: clean.list(p?.days, 14, d => { if (!d || typeof d !== 'object') return null; const list = clean.list(d.ex, 24, cleanExercise).map(e => ({ ...e, id: own(e.id, 'e') })); return { id: own(goodId(d.id) ? d.id : newId('d'), 'd'), name: clean.str(d.name, 40).trim() || 'Workout', ex: list }; }) };
}
/** Exactly what goes in a link. Built field by field, so nothing else can slip in. */
export const forLink = p => ({ name: p.name, days: p.days.map(d => ({ name: d.name, ex: d.ex.map(e => ({ name: e.name, sets: e.sets, lo: e.lo, hi: e.hi, kind: e.kind, rest: e.rest, step: e.step, each: e.each })) })) });

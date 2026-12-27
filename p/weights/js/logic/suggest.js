// Double progression: first add reps inside a range, then add weight. Arithmetic, not coaching.
import { convert, toKg, floorTo, tidy } from './units.js';
import { diffDays } from '../../../shared/dates.js';
export const RULE = { stepLb: 5, stepKg: 2.5, misses: 2, lighter: 10, breakDays: 21, breakLighter: 10 };
export const RULE_LIMITS = { stepLb: [0.5, 50], stepKg: [0.25, 25], misses: [1, 5], lighter: [0, 50], breakDays: [7, 365], breakLighter: [0, 50] };
export function cleanRule(r) {
  const out = {}; for (const k in RULE) { const [lo, hi] = RULE_LIMITS[k], v = Number(r?.[k]); out[k] = r?.[k] === '' || r?.[k] == null || !Number.isFinite(v) ? RULE[k] : Math.min(hi, Math.max(lo, k === 'misses' || k === 'breakDays' ? Math.round(v) : tidy(v))); }
  return out;
}
export const stepFor = (ex, rule, unit) => tidy((unit === 'kg' ? rule.stepKg : rule.stepLb) * (ex.step || 1));
const same = (a, b) => Math.abs(a - b) < 0.05;
const isBody = k => k === 'body' || k === 'added';
const plural = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
/** The sets done at the heaviest weight of one session, which is what the rule judges. */
export function working(session, kind) {
  const usable = session.sets.filter(s => s.r !== null && s.r !== undefined && (isBody(kind) || (s.w !== null && s.w !== undefined)));
  if (!usable.length) return null;
  const kg = s => toKg(s.w ?? 0, s.u), top = Math.max(...usable.map(kg)), sets = usable.filter(s => same(kg(s), top)), reps = sets.map(s => s.r);
  return { kg: top, w: sets[0].w ?? 0, u: sets[0].u, count: sets.length, min: Math.min(...reps), reps, day: session.day };
}
/**
 * ex: { sets, lo, hi, kind, step }. sessions: newest first, each { day, sets:[{w,r,u}] }.
 * Returns { act, w, r, u, why }. w is null when there is nothing to base a weight on.
 */
export function suggest(ex, sessions, rule, unit, today, bar = 0) {
  const last = sessions.map(s => working(s, ex.kind)).filter(Boolean), one = last[0], body = isBody(ex.kind);
  if (!one) return { act: 'first', w: body ? 0 : null, r: ex.lo, u: unit, why: sessions.length && !body ? 'No weight was recorded last time, so there is nothing to work from yet.' : body ? 'No record yet. Start with the low end of the range.' : 'No record yet. Pick a weight that leaves you a few reps in hand.' };
  const step = stepFor(ex, rule, unit), base = one.u === unit ? tidy(one.w) : floorTo(convert(one.w, one.u, unit), step), out = (act, w, r, why) => ({ act, w: tidy(w), r, u: unit, why });
  const down = pct => { if (!pct) return base; let w = floorTo(base * (1 - pct / 100), step); if (ex.kind === 'bar' && w < bar && base >= bar) w = bar; return w > 0 ? w : base; };
  const byReps = body && (one.kg === 0) && (ex.kind === 'body'); // No load to change, so reps move instead.
  const gap = one.day ? diffDays(one.day, today) : 0, all = `${one.count === 1 ? 'Your set' : `All ${one.count} sets`} reached`;
  let missed = 0; for (const s of last) { if (same(s.kg, one.kg) && s.min < ex.lo) missed++; else break; }
  if (gap >= rule.breakDays && rule.breakLighter) {
    if (byReps || base === 0) return out('break', base, Math.max(1, Math.min(ex.hi, Math.floor(one.min * (1 - rule.breakLighter / 100)))), `Last done ${gap} days ago, so this starts with fewer reps.`);
    const w = down(rule.breakLighter); return out('break', w, ex.lo, w < base ? `Last done ${gap} days ago, so this starts about ${tidy(rule.breakLighter)}% lighter.` : `Last done ${gap} days ago. This is already as light as the steps allow.`);
  }
  if (missed) {
    if (missed >= rule.misses && rule.lighter) {
      if (byReps || base === 0) return out('lighter', base, Math.max(1, Math.min(ex.lo, one.min)), `Under ${ex.lo} reps ${plural(missed, 'time')} running, so aim for ${Math.max(1, one.min)} in every set.`);
      const w = down(rule.lighter); return out(w < base ? 'lighter' : 'same', w, ex.lo, w < base ? `Under ${ex.lo} reps ${plural(missed, 'time')} running, so go about ${tidy(rule.lighter)}% lighter.` : `Under ${ex.lo} reps last time. This is already as light as the steps allow.`);
    }
    return out('same', base, ex.lo, `A set was under ${ex.lo} reps last time, so repeat this weight.`.replace('repeat this weight', byReps ? 'repeat this target' : 'repeat this weight'));
  }
  if (one.count < ex.sets) return out('same', base, Math.min(ex.hi, Math.max(ex.lo, one.min)), `${plural(one.count, 'set')} of ${ex.sets} recorded at the top weight, so repeat it.`);
  if (one.min >= ex.hi) {
    if (byReps) return out('reps', 0, Math.min(200, one.min + 1), `${all} ${ex.hi} reps, so try one more.`);
    return out('up', base + step, ex.lo, `${all} ${ex.hi} reps, so add ${step} ${unit}.`);
  }
  return out('reps', base, one.min + 1, `Every set was in range. Keep the weight and aim for ${one.min + 1} to ${ex.hi} reps.`.replace('Keep the weight and aim', byReps ? 'Aim' : 'Keep the weight and aim'));
}

// One session: settle in, breathe, finish on a whole round. It knows nothing about pictures or sound.
import { reactive } from '../../../shared/vue.js';
import { locate, total, shift, label } from './breath.js';

const SETTLE = 4; // seconds to breathe out before the first round
/** For the interface. `rounds` is how many are finished, `of` how many are planned (0 if open-ended). */
export const session = reactive({ status: 'idle', side: 'in', count: 1, rounds: 0, of: 0, left: 0, seconds: 0, settle: 0, pattern: null, next: null });
/** For drawing. Changes every frame, so it is deliberately not reactive. `journey` is 0..1 through the session. */
export const now = { ...locate({ in: 4, hold: 4, out: 4, rest: 4 }, 0), journey: 0, t: 0 };
/** Set by main.js. */
export const hooks = { side() { }, change() { }, done() { } };

let elapsed = 0, target = 0, last = '';
const set = status => { session.status = status; hooks.change(status); };
export const active = () => ['settle', 'run', 'paused'].includes(session.status);

export function start(pattern, minutes, settle = SETTLE) {
  elapsed = 0; target = minutes * 60; last = ''; now.t = 0;
  Object.assign(session, { pattern: { ...pattern }, next: null, rounds: 0, seconds: 0, settle, side: 'in', count: 1 });
  session.left = plan(); session.of = Math.round(session.left / total(pattern));
  Object.assign(now, locate(pattern, 0), { journey: 0 });
  set('settle');
}
let before = 'run';
export function pause() { if (session.status === 'run' || session.status === 'settle') { before = session.status; set('paused'); } }
export function resume() { if (session.status === 'paused') set(before); }
export function stop() { session.status !== 'idle' && set('idle'); }
/** Make every side a second shorter (-1) or longer (+1), from the next round. */
export function nudge(by) {
  if (!session.pattern) return;
  const next = shift(session.next ?? session.pattern, by);
  session.next = label(next) === label(session.pattern) ? null : next;
}
/** Length in seconds once rounded to whole rounds. 0 means open-ended. */
function plan() {
  if (!target) return 0;
  const T = total(session.pattern ?? { in: 4, hold: 4, out: 4, rest: 4 }), start = elapsed - now.t;
  return start + Math.max(1, Math.round((target - start) / T)) * T;
}
export function tick(dt) {
  if (session.status === 'settle') {
    const left = session.settle - dt; session.settle = Math.max(0, left);
    if (left > 0) return; set('run');
  } else if (session.status !== 'run') return;
  else { elapsed += dt; now.t += dt; }
  let T = total(session.pattern);
  if (now.t >= T) {
    now.t -= T; session.rounds++; session.seconds = Math.round(elapsed - now.t);
    if (session.next) { session.pattern = session.next; session.next = null; T = total(session.pattern); }
    if (target && elapsed + T / 2 >= target) {
      Object.assign(now, locate(session.pattern, 0), { journey: 1 }); set('done'); hooks.done(); return;
    }
  }
  Object.assign(now, locate(session.pattern, now.t));
  const end = plan(); now.journey = Math.min(1, elapsed / (end || 300));
  session.of = end ? session.rounds + Math.round((end - elapsed + now.t) / T) : 0;
  session.side = now.side; session.count = now.count; session.left = end ? Math.max(0, Math.ceil(end - elapsed)) : 0;
  if (now.side !== last) { last = now.side; hooks.side(now.side, session.pattern[now.side]); }
}

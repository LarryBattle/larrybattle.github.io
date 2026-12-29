// The breathing maths. No Vue, no drawing, no clock: give it a pace and a time, get back where you are.
export const SIDES = ['in', 'hold', 'out', 'rest'];
export const WORDS = { in: 'Breathe in', hold: 'Hold', out: 'Breathe out', rest: 'Hold' };
export const total = p => SIDES.reduce((sum, k) => sum + p[k], 0);
export const label = p => SIDES.map(k => p[k]).join('-');
export const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

/**
 * Where a breath is, `t` seconds into a round.
 *   side   'in' | 'hold' | 'out' | 'rest'
 *   p      0..1 through this side
 *   count  1, 2, 3… the second being counted
 *   level  0 empty .. 1 full. This is what most scenes follow.
 *   full   0..1, rises during the full hold and fades as you breathe out
 *   empty  0..1, the same for the empty hold
 *   box    0..4, position around the square: up the left, over the top, down the right, back along the bottom
 * Every value is continuous, so nothing on screen jumps.
 */
export function locate(pattern, t) {
  const T = total(pattern); t = ((t % T) + T) % T;
  let i = 0; while (i < 3 && t >= pattern[SIDES[i]]) t -= pattern[SIDES[i++]];
  const side = SIDES[i], len = pattern[side] || 1, p = clamp(t / len), wave = .5 - .5 * Math.cos(Math.PI * p);
  return {
    side, p, count: Math.min(Math.floor(t) + 1, Math.max(1, Math.ceil(len))),
    level: [wave, 1, 1 - wave, 0][i],
    full: side === 'hold' ? smooth(0, .5, p) : side === 'out' && pattern.hold ? 1 - smooth(0, .45, p) : 0,
    empty: side === 'rest' ? smooth(0, .5, p) : side === 'in' && pattern.rest ? 1 - smooth(0, .45, p) : 0,
    // A missing hold gives its side of the square to the breath before it.
    box: [p * (pattern.hold ? 1 : 2), 1 + p, 2 + p * (pattern.rest ? 1 : 2), 3 + p][i],
  };
}

/** The same pace with each side `by` seconds longer or shorter. Sides that are 0 stay 0. */
export function shift(pattern, by) {
  const next = { ...pattern }; for (const k of SIDES) if (next[k]) next[k] = clamp(next[k] + by, 2, 12);
  return next;
}

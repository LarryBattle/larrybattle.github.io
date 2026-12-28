// Drawing helpers for the guide pictures. Everything is in a 400-unit-wide box, and text is placed by its middle.
// The drawing without its animation must be the finished picture: that is what "pause", reduced motion and print show.
export let C;
let css, T, at, lead;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'), n = v => Math.round(v * 100) / 100;

export function render(colors, h, draw) {
  C = colors; css = ''; T = 8; at = 0; lead = 0; const body = draw(), moves = !!css;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" id="still" viewBox="0 0 400 ${h}" width="400" height="${h}" font-family="${C.font ?? "system-ui,-apple-system,'Segoe UI',Roboto,sans-serif"}">`
    + (moves ? `<style>${css}@media (prefers-reduced-motion:reduce){*{animation:none!important}}#still:target *{animation:none!important}</style>` : '')
    + `<rect x="1" y="1" width="398" height="${h - 2}" rx="10" fill="${C.bg}" stroke="${C.line}" stroke-width="1.5"/>${body}</svg>\n`;
  return { svg, moves };
}

const paint = (o, f = 'none') => `fill="${o.f ?? f}"${o.s ? ` stroke="${o.s}" stroke-width="${o.sw ?? 2}"` : ''}${o.d ? ` stroke-dasharray="${o.d}"` : ''}${o.o != null ? ` opacity="${o.o}"` : ''}`;
export const t = (x, y, s, o = {}) => String(s).split('\n').map((l, i) => { const z = o.z ?? 16; return `<text x="${n(x)}" y="${n(y + z * .35 + i * z * 1.2)}" font-size="${z}" font-weight="${o.w ?? 600}" fill="${o.f ?? C.ink}" text-anchor="${o.a ?? 'middle'}"${o.i ? ' font-style="italic"' : ''}${o.x ? ' text-decoration="line-through"' : ''}${o.lang ? ` xml:lang="${o.lang}"` : ''}>${esc(l)}</text>`; }).join('');
export const r = (x, y, w, h, o = {}) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${o.rx ?? 5}" ${paint(o, C.card)}/>`;
export const c = (x, y, q, o = {}) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(q)}" ${paint(o, C.card)}/>`;
export const p = (d, o = {}) => `<path d="${d}" ${paint({ sw: 2.5, s: o.f ? undefined : C.ink, ...o })} stroke-linecap="round" stroke-linejoin="round"/>`;
export const g = (x, y, s, body) => `<g transform="translate(${n(x)} ${n(y)}) scale(${s})">${body}</g>`;
export const rng = (k, f) => Array.from({ length: k }, (_, i) => f(i)).join('');
export function arrow(x, y, X, Y, col = C.soft, sw = 2.5) { const a = Math.atan2(Y - y, X - x), q = d => `${n(X - 9 * Math.cos(a + d))} ${n(Y - 9 * Math.sin(a + d))}`; return p(`M${n(x)} ${n(y)}L${n(X)} ${n(Y)}M${q(.5)}L${n(X)} ${n(Y)}L${q(-.5)}`, { s: col, sw }); }
export const jump = (x, X, y, h, col = C.a) => p(`M${x} ${y}Q${(x + X) / 2} ${y - h * 2} ${X} ${y}`, { s: col }) + p(`M${X - 8} ${y - 7}L${X} ${y}L${X + 2} ${y - 10}`, { s: col });
export const chip = (x, y, w, s, o = {}) => r(x - w / 2, y - (o.h ?? 28) / 2, w, o.h ?? 28, { f: o.f ?? C.card, s: o.s ?? C.line, rx: o.rx ?? 6, d: o.d }) + t(x, y, s, { z: o.z ?? 15, f: o.tf ?? C.ink, w: o.w, lang: o.lang, x: o.x });
export const bubble = (x, y, w, h, s, o = {}) => p(`M${x + 8} ${y}H${x + w - 8}Q${x + w} ${y} ${x + w} ${y + 8}V${y + h - 8}Q${x + w} ${y + h} ${x + w - 8} ${y + h}H${x + (o.right ? w - 18 : 32)}L${x + (o.right ? w - 14 : 14)} ${y + h + 12}L${x + (o.right ? w - 34 : 16)} ${y + h}H${x + 8}Q${x} ${y + h} ${x} ${y + h - 8}V${y + 8}Q${x} ${y} ${x + 8} ${y}Z`, { f: o.f ?? C.card, s: C.line, sw: 2 }) + t(x + w / 2, y + h / 2, s, { z: o.z ?? 16, f: o.tf, lang: o.lang, w: o.w });
export const person = (x, y, s, col = C.a) => g(x, y, s, c(0, -14, 11, { f: '#e9b98f', s: C.ink }) + p('M-20 24Q-20 1 0 1T20 24Z', { f: col, s: C.ink, sw: 2 }));
export const tick = (x, y, s = 1, col = C.b) => p(`M${x - 7 * s} ${y}L${x - 2 * s} ${y + 6 * s}L${x + 8 * s} ${y - 7 * s}`, { s: col, sw: 3.5 * s });
export const cross = (x, y, s = 1, col = C.a) => p(`M${x - 6 * s} ${y - 6 * s}L${x + 6 * s} ${y + 6 * s}M${x + 6 * s} ${y - 6 * s}L${x - 6 * s} ${y + 6 * s}`, { s: col, sw: 3.5 * s });
export const lines = (x, y, w, k, gap = 9, col = C.line) => rng(k, i => p(`M${x} ${y + i * gap}h${i === k - 1 && k > 1 ? w * .6 : w}`, { s: col, sw: 3 }));
export const fbar = (x, y, w, h, den, num, col = C.a) => rng(den, i => r(x + i * w / den, y, w / den, h, { f: i < num ? col : C.card, s: C.ink, rx: 1, sw: 1.8 }));
export const frac = (x, y, a, b, o = {}) => { const z = o.z ?? 20; return t(x, y - z * .62, a, { ...o, z, w: 700 }) + p(`M${x - z * .65} ${y}h${z * 1.3}`, { s: o.f ?? C.ink }) + t(x, y + z * .68, b, { ...o, z, w: 700 }); };

// Clock faces. Angles run clockwise from 12.
export const polar = (x, y, q, deg) => [n(x + q * Math.sin(deg * Math.PI / 180)), n(y - q * Math.cos(deg * Math.PI / 180))];
export const hand = (x, y, len, deg, sw, col) => { const [X, Y] = polar(x, y, len, deg); return p(`M${x} ${y}L${X} ${Y}`, { s: col, sw }); };
export const dial = (x, y, q, h, m, o = {}) => c(x, y, q, { f: C.card, s: C.ink, sw: 2.5 }) + (o.under ?? '') + rng(12, i => { const [X, Y] = polar(x, y, q * .8, i * 30), [a, b] = polar(x, y, q * .93, i * 30); return q > 38 ? t(X, Y, i || 12, { z: q * .2, w: 700 }) : c(a, b, 1.6, { f: C.ink }); })
  + (h == null ? '' : hand(x, y, q * .48, h % 12 * 30 + m / 2, q * .1, C.a)) + (m == null || o.noMinute ? '' : hand(x, y, q * .68, m * 6, q * .055, C.b)) + c(x, y, q * .07, { f: C.ink });
export const wedge = (x, y, q, a, b, o) => { const [X, Y] = polar(x, y, q, a), [U, V] = polar(x, y, q, b); return p(`M${x} ${y}L${X} ${Y}A${q} ${q} 0 ${b - a > 180 ? 1 : 0} 1 ${U} ${V}Z`, o); };
/** A month or part of one. mark(day) returns { f, tf, x } or nothing. */
export const month = (x, y, w, h, first, days, mark = () => 0, o = {}) => (o.heads === false ? '' : [...'SMTWTFS'].map((d, i) => t(x + (i + .5) * w, y - 9, d, { z: o.hz ?? 13, f: C.soft })).join('')) + rng(days, i => { const k = i + first, X = x + k % 7 * w, Y = y + Math.floor(k / 7) * h, m = mark(i + 1) || {}, cell = r(X + 1, Y + 1, w - 2, h - 2, { f: m.f ?? C.card, s: m.f ? undefined : C.line, sw: 1, rx: 3 }) + (o.nums === false ? '' : t(X + w / 2, Y + h / 2, i + 1, { z: o.z ?? 13, f: m.tf ?? (m.f ? C.on : C.ink) })) + (m.x ? cross(X + w / 2, Y + h / 2, 1, C.a) : ''); return m.step != null ? r(X + 1, Y + 1, w - 2, h - 2, { s: C.line, sw: 1, rx: 3 }) + (o.nums === false ? '' : t(X + w / 2, Y + h / 2, i + 1, { z: o.z ?? 13 })) + step(m.step, cell) : cell; });

// Movement. Call steps(count) first. The loop opens on the finished picture (lead), then builds it again from step 0.
export const steps = (k, each = 1.2, hold = 3) => { T = k * each + hold; at = each; lead = -n(k * each + .3); return ''; };
const pc = s => n(Math.min(99, s / T * 100));
let uid = 0;
export const reset = () => { uid = 0; };
export const custom = (frames, body, { origin, ease = 'ease-in-out', opacity } = {}) => { const k = `k${++uid}`; css += `@keyframes ${k}{${frames}}.${k}{animation:${k} ${n(T)}s ${ease} ${lead}s infinite${origin ? `;transform-origin:${origin[0]}px ${origin[1]}px` : ''}}`; return `<g class="${k}"${opacity != null ? ` opacity="${opacity}"` : ''}>${body}</g>`; };
/** Fades in at step i and stays. */
export const step = (i, body, dy = 6) => custom(`0%,${pc(i * at + .3)}%{opacity:0;transform:translateY(${dy}px)}${pc(i * at + .7)}%,97%{opacity:1;transform:none}100%{opacity:0;transform:none}`, body);
/** Seen only during step i, never in the still picture. */
export const only = (i, body) => custom(`0%,${pc(i * at + .2)}%{opacity:0}${pc(i * at + .4)}%,${pc((i + 1) * at)}%{opacity:1}${pc((i + 1) * at + .2)}%,100%{opacity:0}`, body, { opacity: 0 });
/** Starts moved by dx, dy and travels to its place at step i. */
export const slide = (i, dx, dy, body) => custom(`0%,${pc(i * at + .3)}%{transform:translate(${dx}px,${dy}px)}${pc(i * at + 1.1)}%,97%{transform:none}100%{transform:translate(${dx}px,${dy}px)}`, body);
/** Draws a line during step i. */
export const trace = (i, d, o = {}, len = 1) => { const k = `k${++uid}`; css += `@keyframes ${k}{0%,${pc(i * at + .3)}%{stroke-dashoffset:1}${pc((i + len) * at + .1)}%,100%{stroke-dashoffset:0}}.${k}{stroke-dasharray:1;animation:${k} ${n(T)}s linear ${lead}s infinite}`; return `<path class="${k}" pathLength="1" d="${d}" fill="none" stroke="${o.s ?? C.a}" stroke-width="${o.sw ?? 4}" stroke-linejoin="round"/>`; };

// Small pictures in a 48-unit box around 0,0.
const I = () => ({
  phone: r(-13, -22, 26, 44, { f: C.card, s: C.ink, rx: 5 }) + r(-9, -16, 18, 28, { f: C.a, rx: 1 }) + c(0, 17, 2, { f: C.ink }),
  laptop: r(-19, -16, 38, 26, { f: C.card, s: C.ink, rx: 3 }) + r(-15, -12, 30, 18, { f: C.b, rx: 1 }) + p('M-24 15H24', { sw: 5 }),
  link: p('M-3 6L6 -3M-6 -1L-12 5A8 8 0 0 0 -1 16L5 10M6 1L12 -5A8 8 0 0 0 1 -16L-5 -10', { s: C.a, sw: 4 }),
  print: r(-12, -20, 24, 14, { s: C.ink, rx: 1 }) + r(-20, -8, 40, 20, { f: C.b, s: C.ink, rx: 4 }) + r(-12, 4, 24, 17, { s: C.ink, rx: 1 }) + lines(-7, 10, 14, 2, 6),
  people: person(-10, 0, .7, C.b) + person(10, 2, .7, C.a), one: person(0, 0, .95, C.a),
  list: r(-15, -20, 30, 40, { s: C.ink, rx: 3 }) + rng(3, i => c(-8, -10 + i * 10, 2.2, { f: C.a }) + p(`M-2 ${-10 + i * 10}h11`, { s: C.soft })),
  checks: r(-15, -20, 30, 40, { s: C.ink, rx: 3 }) + rng(3, i => tick(-7, -10 + i * 10, .5, C.b) + p(`M1 ${-10 + i * 10}h9`, { s: C.soft })),
  file: p('M-14 -20H6L15 -11V20H-14Z', { f: C.card, s: C.ink }) + p('M6 -20V-11H15') + lines(-8, -2, 16, 3, 7), backup: p('M-14 -20H6L15 -11V20H-14Z', { f: C.card, s: C.ink }) + arrow(0, -8, 0, 11, C.a, 4),
  save: p('M0 -20V4M-8 -4L0 5L8 -4', { s: C.a, sw: 4 }) + p('M-18 4V18H18V4', { sw: 3 }),
  nocloud: p('M-14 11A9 9 0 0 1 -13 -7A13 13 0 0 1 11 -8A10 10 0 0 1 14 11Z', { f: C.card, s: C.ink }) + p('M-18 -16L18 17', { s: C.a, sw: 4 }), cloud: p('M-14 11A9 9 0 0 1 -13 -7A13 13 0 0 1 11 -8A10 10 0 0 1 14 11Z', { f: C.card, s: C.ink }),
  calendar: r(-18, -16, 36, 34, { s: C.ink, rx: 4 }) + r(-18, -16, 36, 10, { f: C.a, rx: 3 }) + rng(6, i => r(-13 + i % 3 * 10, -2 + (i > 2) * 9, 6, 6, { f: i === 4 ? C.b : C.line, rx: 1 })),
  clock: c(0, 0, 19, { s: C.ink, sw: 3 }) + p('M0 -11V0L8 5', { s: C.a, sw: 3.5 }), book: p('M0 -12Q-10 -19 -22 -14V14Q-10 9 0 16Q10 9 22 14V-14Q10 -19 0 -12V16', { f: C.card, s: C.ink }) + lines(-17, -6, 11, 2, 7) + lines(6, -6, 11, 2, 7),
  pencil: p('M-16 16L-12 4L10 -18L18 -10L-4 12Z', { f: C.c, s: C.ink }) + p('M5 -13L13 -5'), speaker: p('M-18 -7H-9L3 -17V17L-9 7H-18Z', { f: C.a, s: C.ink }) + p('M9 -8Q14 0 9 8M15 -14Q24 0 15 14', { s: C.b, sw: 3 }),
  mic: r(-7, -20, 14, 25, { f: C.a, s: C.ink, rx: 7 }) + p('M-13 -2A13 13 0 0 0 13 -2M0 11V20M-8 20H8'), ear: p('M-8 14Q-2 24 5 14Q7 9 12 3A14 14 0 1 0 -12 -8M-5 -7A7 7 0 0 1 8 -5Q7 1 1 3', { s: C.ink, sw: 3.5 }),
  bulb: p('M-7 9Q-14 2 -14 -6A14 14 0 0 1 14 -6Q14 2 7 9Z', { f: C.c, s: C.ink }) + p('M-6 14H6M-4 19H4', { sw: 3 }), star: p('M0 -19L6 -6L20 -5L9 4L13 18L0 10L-13 18L-9 4L-20 -5L-6 -6Z', { f: C.c, s: C.ink }),
  moon: p('M6 -18A18 18 0 1 0 17 8A15 15 0 0 1 6 -18Z', { f: C.c, s: C.ink }), sun: c(0, 0, 10, { f: C.c, s: C.ink }) + rng(8, i => { const [a, b] = polar(0, 0, 14, i * 45), [d, e] = polar(0, 0, 20, i * 45); return p(`M${a} ${b}L${d} ${e}`, { s: C.c, sw: 3 }); }),
  yes: c(0, 0, 18, { f: C.b }) + tick(0, 0, 1.3, C.on), no: c(0, 0, 18, { f: C.a }) + cross(0, 0, 1.2, C.on), eye: p('M-21 0Q0 -23 21 0Q0 23 -21 0Z', { f: C.card, s: C.ink }) + c(0, 0, 7, { f: C.b }),
  cover: p('M-21 0Q0 23 21 0', { sw: 3 }) + p('M-14 7L-18 14M0 11V19M14 7L18 14', { sw: 3 }), screen: r(-23, -18, 46, 29, { f: C.card, s: C.ink, rx: 2 }) + t(0, -4, '?', { z: 20, f: C.a, w: 800 }) + p('M0 11V20M-10 20H10', { sw: 3 }),
  cart: p('M-21 -14H-14L-9 8H13L18 -8H-13', { f: C.c, s: C.ink }) + c(-6, 15, 3.5, { f: C.ink }) + c(10, 15, 3.5, { f: C.ink }), pot: p('M-17 -4V9Q-17 17 -9 17H9Q17 17 17 9V-4Z', { f: C.a, s: C.ink }) + p('M-21 -4H21M-7 -11Q-3 -15 -7 -20M5 -11Q9 -15 5 -20', { sw: 3 }),
  bowl: p('M-21 -2H21Q20 17 6 18H-6Q-20 17 -21 -2Z', { f: C.a, s: C.ink }) + p('M-15 -2Q-10 -14 -2 -9Q6 -18 15 -2Z', { f: C.c, s: C.ink }), box: p('M-18 -8L0 -16L18 -8V12L0 20L-18 12Z', { f: C.c, s: C.ink }) + p('M-18 -8L0 0L18 -8M0 0V20'),
  bed: p('M-22 -14V16M-22 6H22V16M22 6V0Q22 -4 16 -4H-6V6', { sw: 3 }) + r(-19, -4, 12, 9, { f: C.c, s: C.ink, rx: 4 }), brush: p('M-20 12L12 -12', { s: C.a, sw: 6 }) + p('M4 -13L10 -20M9 -10L16 -17', { s: C.ink, sw: 3 }), shirt: p('M-8 -17L-21 -8L-15 1L-11 -2V18H11V-2L15 1L21 -8L8 -17Q0 -9 -8 -17Z', { f: C.b, s: C.ink }),
  bag: p('M-7 -14Q-7 -21 0 -21T7 -14') + r(-15, -14, 30, 33, { f: C.a, s: C.ink, rx: 8 }) + r(-9, 2, 18, 11, { f: C.c, s: C.ink, rx: 3 }), shoe: p('M-19 -10V12H20Q21 3 8 0Q1 -2 -3 -10Z', { f: C.b, s: C.ink }) + p('M-19 12H20', { sw: 5 }),
  toy: c(0, 1, 13, { f: C.c, s: C.ink }) + c(-11, -11, 5, { f: C.c, s: C.ink }) + c(11, -11, 5, { f: C.c, s: C.ink }) + c(-5, -1, 1.8, { f: C.ink }) + c(5, -1, 1.8, { f: C.ink }) + p('M-3 6Q0 9 3 6'), broom: p('M14 -20L-4 4', { sw: 4 }) + p('M-10 -1L3 9L-6 20L-20 9Z', { f: C.c, s: C.ink }),
  washer: r(-17, -20, 34, 40, { s: C.ink, rx: 4 }) + c(0, 4, 11, { f: C.b, s: C.ink }) + c(-10, -13, 2.5, { f: C.a }), money: r(-20, -12, 40, 24, { f: C.b, s: C.ink, rx: 3 }) + c(0, 0, 7, { f: C.card }) + t(0, 0, '$', { z: 12 }),
  weight: p('M-15 0H15', { sw: 5 }) + r(-21, -13, 8, 26, { f: C.a, s: C.ink, rx: 2 }) + r(13, -13, 8, 26, { f: C.a, s: C.ink, rx: 2 }), key: c(-9, 0, 8, { f: C.c, s: C.ink }) + p('M-1 0H19V8M11 0V6', { sw: 3.5 }), find: c(-3, -4, 12, { s: C.ink, sw: 3.5 }) + p('M6 5L18 18', { sw: 5 }),
  door: r(-13, -20, 26, 40, { f: C.c, s: C.ink, rx: 1 }) + c(7, 1, 2.2, { f: C.ink }), rain: p('M-14 3A8 8 0 0 1 -13 -12A12 12 0 0 1 10 -13A8 8 0 0 1 14 3Z', { f: C.card, s: C.ink }) + p('M-9 9L-12 17M1 9L-2 17M11 9L8 17', { s: C.b, sw: 3 }), hill: p('M-23 17L-6 -14L4 3L10 -5L23 17Z', { f: C.b, s: C.ink }),
  bike: c(-12, 8, 9, { s: C.ink, f: 'none' }) + c(12, 8, 9, { s: C.ink, f: 'none' }) + p('M-12 8L-4 -6H8L12 8M-4 -6L2 8L8 -6M-4 -6L-6 -11H-10M8 -6L6 -13H12', { s: C.a, sw: 3 }), note: p('M-6 13V-16L13 -20V8', { sw: 3 }) + c(-11, 13, 5.5, { f: C.a }) + c(8, 9, 5.5, { f: C.a }),
  shield: p('M0 -20L17 -13Q18 12 0 20Q-18 12 -17 -13Z', { f: C.b, s: C.ink }) + tick(0, 0, 1.1, C.on), medal: p('M-8 -20L0 -4L8 -20', { s: C.b, sw: 5 }) + c(0, 6, 12, { f: C.c, s: C.ink }) + t(0, 6, '1', { z: 14 }), mail: r(-20, -13, 40, 27, { s: C.ink, rx: 2 }) + p('M-20 -12L0 4L20 -12'), scissors: p('M-8 6L12 -18M8 6L-12 -18', { sw: 3.5 }) + c(-10, 12, 6, { s: C.a, sw: 3.5, f: 'none' }) + c(10, 12, 6, { s: C.a, sw: 3.5, f: 'none' }),
});
export const ic = (name, x, y, s = 1) => { const body = I()[name]; if (!body) throw Error('No icon ' + name); return g(x, y, s, body); };
/** Icons joined by arrows, with a short label under each. */
export const flow = (items, o = {}) => { const w = 380 / items.length, y = o.y ?? 54, z = o.z ?? 14.5; return items.map(([icon, label], i) => { const x = 10 + w * (i + .5), one = c(x, y, 33, { f: C.card, s: C.line }) + ic(icon, x, y) + t(x, y + 51, label, { z }); return (i && !o.plain ? arrow(x - w + 38, y, x - 38, y) : '') + (o.move ? step(i, one) : one); }).join(''); };

// The same lake, cottage and tree in every month of the year. Original artwork drawn in code.
import { h, computed, Transition } from '../../shared/vue.js';

const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const r1 = n => Math.round(n * 10) / 10;
// sky top, middle, horizon | far, near mountain | hill, hill shade | bank, bank shade | water, shine | tree dark, middle, light
const M = [
  { name: 'Snow on the lake', sky: ['#7fa3c4', '#b9cfdf', '#f3e3d8'], far: ['#a9bccd', '#879fb6'], hill: ['#e8eff4', '#c4d3df'], bank: ['#f7fafb', '#d5e0e8'], water: ['#bcd3df', '#e6f1f5'], sun: [1080, 150, 24, '#fff4dc'], snow: 1, ice: 1, smoke: 1, snowman: 1, caps: 70 },
  { name: 'Red berries in the frost', sky: ['#8f9fc4', '#d3c4d4', '#f8dcc9'], far: ['#b0b3cc', '#8f98b8'], hill: ['#dfe6ea', '#b5c3cf'], bank: ['#edf1f2', '#c5d0d8'], water: ['#b3c4d6', '#dfe8ef'], sun: [360, 165, 26, '#ffe9c9'], snow: 1, ice: 1, smoke: 1, berries: 1, caps: 64 },
  { name: 'First flowers after the thaw', sky: ['#8ab6cc', '#c4dcdd', '#f4ecd4'], far: ['#9fb6bd', '#7d9aa2'], hill: ['#a9b98a', '#879a6e'], bank: ['#b9c288', '#93a066'], water: ['#7fabb9', '#bcdadd'], sun: [420, 95, 28, '#fff3c9'], tree: ['#8f9a5b', '#aeb870', '#ccd291'], sparse: 1, crocus: 1, caps: 46, birds: 1 },
  { name: 'Blossom and showers', sky: ['#7b9db5', '#b4c9d3', '#e9e4dc'], far: ['#8fa9b4', '#6d8c98'], hill: ['#93b877', '#6f9a5e'], bank: ['#9cc472', '#76a358'], water: ['#6f9fb0', '#b0cfd6'], tree: ['#d489a2', '#eeb0c2', '#fbdbe2'], rain: 1, petals: 1, tulips: 1, caps: 34, rainbow: 1 },
  { name: 'Meadow flowers', sky: ['#5fa4cf', '#a5d0e2', '#eef3dc'], far: ['#8bb0b5', '#5f8f91'], hill: ['#79ad5f', '#558a4c'], bank: ['#86bc5c', '#5f9947'], water: ['#4f97b5', '#a6d5de'], sun: [400, 80, 30, '#fff6d0'], tree: ['#4d8a45', '#6fab52', '#9acb68'], meadow: 1, birds: 1, caps: 20, boat: 1 },
  { name: 'Long light evenings', sky: ['#5b8fc0', '#f0b99a', '#ffe0a8'], far: ['#9a97a8', '#75808e'], hill: ['#6d9c55', '#4b7a48'], bank: ['#78ab52', '#548843'], water: ['#7f9db4', '#ffd9a6'], sun: [560, 178, 34, '#fff0b8'], tree: ['#3c7443', '#56924a', '#83b55a'], boat: 1, reeds: 1, meadow: 1 },
  { name: 'Sunflowers by the water', sky: ['#3c93cc', '#86c6e3', '#e9f4e2'], far: ['#7ea9ae', '#4f8587'], hill: ['#5f9c4c', '#3f7a42'], bank: ['#7fae48', '#588a3c'], water: ['#2f86ad', '#93d2de'], sun: [430, 70, 34, '#fff6c4'], tree: ['#2f6a3f', '#478a46', '#72ae55'], sunflowers: 1, boat: 1, reeds: 1, clouds: 2 },
  { name: 'Fireflies and falling stars', sky: ['#1d2b52', '#3f4f80', '#b98a93'], far: ['#4a5580', '#364269'], hill: ['#2f5550', '#213f42'], bank: ['#38614c', '#274a40'], water: ['#33497a', '#8d86a8'], moon: [420, 104, 24, '#fdf3d0'], tree: ['#1c3f3a', '#2a564a', '#3f7058'], stars: 1, fireflies: 1, boat: 1, reeds: 1, lit: 1, night: 1 },
  { name: 'Hay bales and kites', sky: ['#5c9cc0', '#b4d2d4', '#fbe9bf'], far: ['#8fa8a4', '#6a8a86'], hill: ['#c2ac58', '#9c8a48'], bank: ['#cdb158', '#a18d43'], water: ['#5593a8', '#b8d9d6'], sun: [380, 105, 30, '#fff2c0'], tree: ['#5b7a3a', '#86983f', '#b9b552'], hay: 1, kite: 1, reeds: 1, clouds: 2 },
  { name: 'Leaves on the wind', sky: ['#6c93b4', '#d9c9b5', '#fbdca6'], far: ['#9c98a0', '#7b7a88'], hill: ['#b98a45', '#93683a'], bank: ['#b79045', '#8a6a38'], water: ['#5f8a9c', '#ecc793'], sun: [400, 130, 30, '#ffeab5'], tree: ['#a8431f', '#d2692a', '#f0a03d'], leaves: 1, pumpkins: 1, smoke: 1, caps: 14 },
  { name: 'Mist and geese', sky: ['#8c99a8', '#bfc3c5', '#e8ddcf'], far: ['#a3acb5', '#87939f'], hill: ['#8f8362', '#6f684f'], bank: ['#93835a', '#706444'], water: ['#8296a0', '#cdd3d1'], sun: [1060, 120, 24, '#f8ecd6'], tree: ['#7d4a2b', '#9c6433', '#bd8745'], sparse: 1, mist: 1, geese: 1, smoke: 1, caps: 36, lit: 1 },
  { name: 'First snow at dusk', sky: ['#16233f', '#36507a', '#d59a84'], far: ['#566a8f', '#3f5378'], hill: ['#a9bcd3', '#7f95b3'], bank: ['#c8d6e6', '#93a7c2'], water: ['#3d5a80', '#c49a93'], moon: [430, 104, 24, '#fdf6df'], snow: 1, falling: 1, smoke: 1, stars: 1, lit: 1, night: 1, lights: 1, caps: 78 },
];
/** Accent for light and dark backgrounds, one pair per month. */
export const ACCENTS = [['#2c5f82', '#9cc8e4'], ['#6a4b8c', '#cbb4ea'], ['#4f6420', '#bfd184'], ['#a03a5e', '#f4aac3'], ['#2f6d33', '#9bd690'], ['#1f6670', '#8fd3d6'], ['#0f6390', '#8bcdf0'], ['#4a4d96', '#b9bdf6'], ['#7c5a0c', '#e6c468'], ['#a3420f', '#f7ad72'], ['#7a4a2c', '#dfb18d'], ['#2f4d86', '#a8c3f3']];
export const sceneMonth = (month, south) => ((+month.slice(5) - 1) + (south ? 6 : 0)) % 12;
export const sceneName = (month, south) => M[sceneMonth(month, south)].name;

const g = (kids, a = {}) => h('g', a, kids);
const p = (d, fill, a = {}) => h('path', { d, fill, ...a });
const c = (cx, cy, r, fill, a = {}) => h('circle', { cx: r1(cx), cy: r1(cy), r: r1(r), fill, ...a });
const line = (d, stroke, w, a = {}) => h('path', { d, stroke, 'stroke-width': r1(w), fill: 'none', 'stroke-linecap': 'round', ...a });

// Tree skeleton, grown once: the trunk splits into branches that lean and taper.
const LIMBS = []; {
  const R = rng(77);
  const grow = (x, y, a, len, w, depth) => {
    const bend = (R() - .5) * .35, x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len, mx = (x + x2) / 2 + Math.cos(a + 1.57) * len * bend, my = (y + y2) / 2 + Math.sin(a + 1.57) * len * bend;
    LIMBS.push({ d: `M${r1(x)} ${r1(y)}Q${r1(mx)} ${r1(my)} ${r1(x2)} ${r1(y2)}`, w, depth, x: x2, y: y2, flat: Math.abs(Math.cos(a)) });
    if (depth < 6) { const n = depth < 1 ? 3 : R() < .3 ? 3 : 2; for (let i = 0; i < n; i++) { const s = (i - (n - 1) / 2) * (depth < 1 ? .72 : .62 + R() * .3); grow(x2, y2, a + s + (R() - .5) * .16 + (Math.cos(a) > 0 ? -.03 : .03), len * (.7 + R() * .14), w * .62, depth + 1); } }
  };
  grow(962, 300, -1.6, 62, 17, 0);
}
const PUFFS = (() => { const R = rng(9), out = []; for (const l of LIMBS) if (l.depth >= 3 && R() < (l.depth === 3 ? 1 : .42)) out.push([l.x + (R() - .5) * 12, l.y + (R() - .5) * 10, 13 + R() * 13, R()]); return out; })();

function tree(m) {
  const bark = m.night ? '#2b2a35' : m.snow ? '#5a4a44' : '#5e4636', out = [h('ellipse', { cx: 968, cy: 303, rx: 92, ry: 9, fill: '#1c2b2b', opacity: .14 })];
  out.push(p('M940 306Q956 284 953 236L970 236Q971 284 988 306Q965 299 940 306Z', bark));
  for (const l of LIMBS) out.push(line(l.d, bark, Math.max(.8, l.w)));
  if (m.snow) for (const l of LIMBS) if (l.depth > 0 && l.depth < 5 && l.flat > .3) out.push(line(l.d, '#fbfdfe', Math.max(1, l.w * .5), { transform: `translate(0 ${r1(-l.w * .4)})` }));
  if (m.tree) {
    const [dark, mid, light] = m.tree, k = m.sparse ? .5 : 1, set = PUFFS.filter((_, i) => !m.sparse || i % 2);
    if (!m.sparse) out.push(g(set.map(([x, y, r]) => c(x + 4, y + 8, r * 1.12, dark))));
    out.push(g(set.map(([x, y, r, q]) => c(x, y, r * k, q > .5 ? mid : dark, { opacity: m.sparse ? .75 : 1 }))), g(set.filter(q => q[3] > .25).map(([x, y, r, q]) => c(x - r * .3, y - r * .36, r * k * .56, light, { opacity: q > .6 ? .95 : .6 }))));
  }
  if (m.berries) out.push(g(LIMBS.filter((l, i) => l.depth > 4 && i % 5 === 0).map(l => c(l.x, l.y, 2.6, '#c0392f'))));
  if (m.lights) { const cols = ['#ffd37a', '#ff9d7a', '#9fe0d0']; out.push(g(LIMBS.filter((l, i) => l.depth > 3 && i % 6 === 0).map((l, i) => [c(l.x, l.y, 7, cols[i % 3], { opacity: .22 }), c(l.x, l.y, 2.5, cols[i % 3], { class: 'twinkle', style: `animation-delay:${i % 7 * -.6}s` })]).flat())); }
  return g(out);
}
function pine(x, y, s, m) {
  const col = m.night ? ['#1d3a3d', '#27494a'] : m.snow ? ['#4c6f6c', '#5f827c'] : ['#3d6a55', '#4e7d61'], out = [h('rect', { x: x - 2 * s, y: y - 4 * s, width: 4 * s, height: 9 * s, fill: '#5a4636' })];
  for (let i = 0; i < 4; i++) { const w = (20 - i * 4) * s, t = y - (8 + i * 11) * s; out.push(p(`M${r1(x - w)} ${r1(t)}Q${r1(x)} ${r1(t + 5 * s)} ${r1(x + w)} ${r1(t)}Q${r1(x + w * .3)} ${r1(t - 8 * s)} ${r1(x)} ${r1(t - 21 * s)}Q${r1(x - w * .3)} ${r1(t - 8 * s)} ${r1(x - w)} ${r1(t)}Z`, col[i % 2])); if (m.snow) out.push(p(`M${r1(x - w * .62)} ${r1(t - 4.5 * s)}Q${r1(x - w * .2)} ${r1(t - 4 * s)} ${r1(x)} ${r1(t - 7 * s)}Q${r1(x + w * .1)} ${r1(t - 3 * s)} ${r1(x + w * .34)} ${r1(t - 8 * s)}L${r1(x)} ${r1(t - 21 * s)}Z`, '#f5f9fb')); }
  return g(out);
}
function cottage(m) {
  const wall = m.night ? '#8f8492' : '#f1e4cd', side = m.night ? '#6f6880' : '#dcc7a6', roof = m.snow ? '#f7fafc' : '#a5513c', glow = m.lit ? '#ffd877' : '#6b8794', out = [];
  if (m.smoke) out.push(g([0, 1, 2].map(i => p('M0 0q-7 -8 0 -15t2 -16q9 7 3 16t2 15z', '#fff', { class: 'smoke', opacity: .5, style: `animation-delay:${i * -2.2}s` })), { transform: 'translate(512 147)' }));
  out.push(h('rect', { x: 505, y: 148, width: 12, height: 24, fill: '#8a5a48' }), h('rect', { x: 503, y: 146, width: 16, height: 5, fill: m.snow ? '#fff' : '#754a3b' }));
  out.push(p('M452 180L452 214L496 218L496 180Z', wall), p('M496 180L496 218L536 211L536 176Z', side), p('M452 182L474 156L496 182Z', wall), p('M474 150L518 148L543 178L498 184Z', roof), p('M474 150L446 184L452 187L475 160L496 186L500 184Z', m.snow ? '#e3ebf2' : '#8c4331'));
  if (m.snow) out.push(p('M498 184q6 6 11 0t11 -1t11 -2t12 -3l-2 5l-42 7z', '#e8f0f6'));
  if (m.lit) out.push(c(474, 194, 22, '#ffd877', { opacity: .2 }), c(518, 194, 18, '#ffd877', { opacity: .18 }));
  out.push(h('rect', { x: 459, y: 188, width: 11, height: 12, fill: glow }), line('M464.500 188v12M459 194h11', wall, 1.3), p('M478 217v-19q6 -6 12 0v20z', m.night ? '#4d3a42' : '#7a4c3a'), h('circle', { cx: 487.500, cy: 208, r: 1, fill: '#f3d68a' }), p('M507 189l12 -1.500v12l-12 1.500z', glow), line('M513 188v12M507 195l12 -1.500', side, 1.2));
  return g(out);
}
const cloud = (x, y, s, o = .85) => g([p('M0 0q-16 -1 -15 -11q3 -11 15 -9q5 -15 21 -13q13 -13 28 0q15 -5 20 8q15 0 15 12q-1 12 -15 13z', '#fff')], { transform: `translate(${x} ${y}) scale(${s})`, opacity: o, class: 'drift' });

const flower = {
  crocus: (x, y, q) => [line(`M${x} ${y}v-7`, '#6f8f4f', 1.4), p(`M${x - 4} ${y - 13}q1 8 4 8t4 -8l-2.300 3l-1.700 -5l-1.700 5z`, q > .5 ? '#8a63b8' : '#f2c14a')],
  tulips: (x, y, q) => [line(`M${x} ${y}v-14m0 9q5 -2 6 -8`, '#4f8a48', 1.6), p(`M${x - 4.500} ${y - 22}q-1 10 4.500 10t4.500 -10l-2.600 3.500l-1.900 -5l-1.900 5z`, q > .6 ? '#d8483f' : q > .3 ? '#f1b83f' : '#e587a0')],
  meadow: (x, y, q) => q > .55 ? [line(`M${x} ${y}v-10`, '#4c8443', 1.2), ...[0, 1, 2, 3, 4].map(i => c(x + Math.cos(i * 1.257) * 2.8, y - 11 + Math.sin(i * 1.257) * 2.8, 2, '#fff')), c(x, y - 11, 1.7, '#f2c14a')] : [line(`M${x} ${y}v-9`, '#4c8443', 1.2), c(x, y - 10, 3.1, q > .28 ? '#d9493d' : '#6d86d6'), c(x, y - 10, 1, '#3a2b3a')],
  sunflowers: (x, y, q) => { const t = 28 + q * 20; return [line(`M${x} ${y}q2 ${-t / 2} 0 ${-t}`, '#4d7f38', 2.4), p(`M${x} ${y - t * .45}q9 -9 14 -2q-6 6 -14 2zM${x} ${y - t * .3}q-9 -9 -14 -2q6 6 14 2z`, '#4d7f38'), ...Array.from({ length: 11 }, (_, i) => h('ellipse', { cx: x, cy: y - t - 7.500, rx: 2.3, ry: 4.6, fill: i % 2 ? '#f6bd2f' : '#eda31d', transform: `rotate(${i * 32.7} ${x} ${y - t})` })), c(x, y - t, 5, '#5b3a22')]; },
};
function scatter(kind, spots) { const R = rng(31); return g(spots.map(([x, y]) => flower[kind](x, y, R())).flat()); }
const spots = (n, seed, x0 = 20, x1 = 1420) => { const R = rng(seed); return Array.from({ length: n }, (_, i) => [Math.round(x0 + (i + R() * .9) / n * (x1 - x0)), Math.round(309 + R() * 34)]).filter(([x]) => x < 935 || x > 995); };

function particles(m) {
  const R = rng(5), out = [], many = (n, fn) => { for (let i = 0; i < n; i++) out.push(fn(R, i)); };
  if (m.falling || (m.snow && m.snowman)) many(m.falling ? 70 : 34, (R, i) => c(R() * 1440, R() * 330, 1.2 + R() * 2.4, '#fff', { opacity: .6 + R() * .4, class: 'fall', style: `animation-duration:${r1(9 + R() * 9)}s;animation-delay:${r1(-R() * 18)}s` }));
  if (m.petals) many(26, () => h('ellipse', { cx: r1(700 + R() * 520), cy: r1(120 + R() * 210), rx: 3.4, ry: 2, fill: R() > .5 ? '#f6c3d0' : '#fde4ea', class: 'blow', style: `animation-duration:${r1(8 + R() * 8)}s;animation-delay:${r1(-R() * 16)}s` }));
  if (m.leaves) many(30, () => p('M0 0q5 -6 11 0q-6 5 -11 0z', ['#d2692a', '#f0a03d', '#a8431f'][R() * 3 | 0], { transform: `translate(${r1(560 + R() * 700)} ${r1(130 + R() * 200)}) rotate(${r1(R() * 180)})` }));
  if (m.rain) many(60, () => { const x = R() * 1440, y = R() * 300; return line(`M${r1(x)} ${r1(y)}l-3 13`, '#eaf4f8', 1.2, { opacity: .55, class: 'rainy', style: `animation-duration:${r1(.9 + R() * .5)}s;animation-delay:${r1(-R())}s` }); });
  if (m.fireflies) many(24, () => { const x = 330 + R() * 900, y = 230 + R() * 100; return g([c(x, y, 7, '#f7e27a', { opacity: .25 }), c(x, y, 2, '#fff3a8')], { class: 'twinkle', style: `animation-delay:${r1(-R() * 5)}s` }); });
  return g(out);
}
function draw(m, id) {
  const R = rng(12), sun = m.sun ?? m.moon, u = n => `url(#${n}${id})`;
  const far = 'M0 214V148L70 118L128 146L205 92L262 128L318 104L402 156L470 122L548 160L640 96L704 132L758 104L846 158L930 118L1002 150L1096 84L1172 134L1236 108L1330 154L1440 112V214Z';
  const near = 'M0 220V176L96 150L190 182L300 146L396 186L520 164L640 192L760 160L872 190L1010 156L1130 190L1262 148L1366 180L1440 160V220Z';
  const kids = [
    h('defs', [h('linearGradient', { id: 'sky' + id, x1: 0, y1: 0, x2: 0, y2: 1 }, m.sky.map((s, i) => h('stop', { offset: [0, .5, 1][i], 'stop-color': s }))), h('linearGradient', { id: 'water' + id, x1: 0, y1: 0, x2: 0, y2: 1 }, [h('stop', { offset: 0, 'stop-color': m.water[1] }), h('stop', { offset: .55, 'stop-color': m.water[0] }), h('stop', { offset: 1, 'stop-color': m.water[0] })]), h('clipPath', { id: 'caps' + id }, [h('path', { d: far })])]),
    h('rect', { width: 1440, height: 232, fill: u('sky') }),
  ];
  if (m.stars) kids.push(g(Array.from({ length: 60 }, (_, i) => c(R() * 1440, R() * 130, .7 + R() * 1.2, '#fff', { opacity: .4 + R() * .6, class: i % 4 ? null : 'twinkle', style: i % 4 ? null : `animation-delay:${-i % 5}s` }))));
  if (m.fireflies) kids.push(line('M780 30L700 66', '#fff', 1.6, { opacity: .8 }), line('M890 62L834 88', '#fff', 1.2, { opacity: .55 }));
  if (sun) kids.push(c(sun[0], sun[1], sun[2] * 2.6, sun[3], { opacity: .18 }), c(sun[0], sun[1], sun[2] * 1.6, sun[3], { opacity: .28 }), m.moon ? p('M10 -22A24 24 0 1 0 22 10A19 19 0 1 1 10 -22Z', sun[3], { transform: `translate(${sun[0]} ${sun[1]})` }) : c(sun[0], sun[1], sun[2], sun[3]));
  if (m.rainbow) kids.push(g(['#e58b8b', '#efc27d', '#e9e19a', '#9dcb9a', '#8cb4d6'].map((s, i) => h('circle', { cx: 700, cy: 262, r: 214 - i * 6, fill: 'none', stroke: s, 'stroke-width': 6, opacity: .5 }))));
  if (!m.stars) kids.push(cloud(190, 74, 1), cloud(735, 56, .8, .7), cloud(1190, 82, 1.1, .75)); if (m.clouds) kids.push(cloud(560, 92, 1.3), cloud(980, 48, .9));
  kids.push(p(far, m.far[0]));
  if (m.caps) kids.push(g([p([[205, 92], [640, 96], [1096, 84], [70, 118], [318, 104], [758, 104], [930, 118], [1236, 108], [470, 122]].map(([x, y]) => { const s = m.caps * (y > 100 ? .6 : 1); return `M${x} ${y - 6}l${r1(-s)} ${r1(s * .62)}l${r1(s * .34)} ${r1(-s * .1)}l${r1(s * .22)} ${r1(s * .2)}l${r1(s * .3)} ${r1(-s * .2)}l${r1(s * .32)} ${r1(s * .24)}l${r1(s * .28)} ${r1(-s * .18)}l${r1(s * .4)} ${r1(s * .1)}Z`; }).join(''), '#fff', { opacity: .88 })], { 'clip-path': u('caps') }));
  kids.push(p(near, m.far[1]), h('rect', { y: 214, width: 1440, height: 112, fill: u('water') }));
  // water lines, ice or sun path
  if (m.ice) kids.push(line('M560 246q60 -10 130 6t150 -8M640 268q50 12 120 -2M700 236q30 8 80 0', '#fff', 1.6, { opacity: .8 })); else kids.push(g(Array.from({ length: 26 }, () => { const x = R() * 1440, y = 224 + R() * 74, w = 14 + R() * 46; return line(`M${r1(x)} ${r1(y)}h${r1(w)}`, m.water[1], 1.4 + R(), { opacity: .5, class: 'ripple', style: `animation-delay:${r1(-R() * 6)}s` }); })));
  if (sun && !m.ice) kids.push(g(Array.from({ length: 7 }, (_, i) => h('rect', { x: sun[0] - 20 + i * 1.500 + (i % 2) * 5, y: 218 + i * 10, width: 40 - i * 3, height: 3, rx: 1.5, fill: sun[3], opacity: .75 - i * .07 }))));
  if (m.birds) kids.push(line('M660 84q6 -6 11 0q5 -6 11 0M700 66q5 -5 9 0q4 -5 9 0M622 62q4 -4 8 0q4 -4 8 0', '#3f5560', 1.8));
  if (m.geese) kids.push(g([[0, 0], [22, 11], [44, 23], [66, 33], [-20, 13], [-40, 25], [-60, 38]].map(([x, y]) => line(`M${690 + x} ${58 + y}q7 -8 11 0q5 -7 12 -1`, '#4a4f58', 2.3))));
  if (m.kite) kids.push(line('M600 214Q700 190 742 84', '#6b6250', .9), p('M742 60L757 81L744 107L727 84Z', '#d4553f'), p('M742 60L757 81L744 107Z', '#f0b545'), line('M744 107q-10 10 0 18t-3 18', '#d4553f', 1.8));
  // far shore, hills and pines
  kids.push(p('M0 226V168Q120 150 230 178T440 196Q560 200 640 226Q600 238 500 236Q220 246 0 240Z', m.hill[1]), p('M0 232V182Q110 166 236 194T470 212Q560 216 604 228Q470 246 300 244Q120 252 0 250Z', m.hill[0]));
  kids.push(p('M1440 226V176Q1330 170 1240 198T1080 224Q1240 240 1440 240Z', m.hill[1]));
  kids.push(...[[60, 190, 1.1], [104, 194, .85], [152, 190, 1.25], [300, 204, .95], [340, 210, 1.2], [376, 212, .8], [560, 222, .75], [584, 225, .6], [1250, 206, .9], [1290, 204, 1.2], [1352, 202, 1], [1400, 204, 1.3]].map(a => pine(...a, m)));
  kids.push(cottage(m), line('M486 220Q496 233 534 238', m.snow ? '#dfe7ec' : '#d8c39a', 5, { opacity: .8 }));
  // pier and boat
  const wood = m.night ? '#4a4552' : '#8b6a4c'; kids.push(p('M612 300L690 262L712 262L650 306Z', m.snow ? '#eef4f7' : wood), ...[[640, 290], [664, 279], [690, 266], [672, 293], [700, 272]].map(([x, y]) => h('rect', { x, y, width: 3.5, height: 15, fill: m.night ? '#35313e' : '#6b4f39' })));
  if (m.boat) kids.push(g([h('ellipse', { cx: 768, cy: 271, rx: 38, ry: 4, fill: '#1c3a45', opacity: .2 }), p('M730 258q38 9 76 0q-6 15 -18 15h-42q-12 0 -16 -15z', '#b8503d'), p('M730 258q38 9 76 0l-2 5q-36 8 -73 0z', '#f1e4cd'), line('M752 262l-16 -14M784 262l18 -15', '#8b6a4c', 2)], { class: 'bob' }));
  if (m.mist) kids.push(g([210, 228, 252].map((y, i) => h('rect', { x: -60 + i * 80, y, width: 1400, height: 15, rx: 8, fill: '#fff', opacity: .3 })), { class: 'drift' }));
  // near bank
  kids.push(p('M0 306Q180 286 380 300T720 306Q840 300 960 288T1240 290Q1360 286 1440 296V360H0Z', m.bank[1]), p('M0 314Q180 296 380 309T720 315Q850 311 970 299T1240 301Q1360 297 1440 307V360H0Z', m.bank[0]));
  if (!m.snow) { const T = rng(44); kids.push(g(Array.from({ length: 90 }, () => { const x = T() * 1440, y = 308 + T() * 40; return line(`M${r1(x)} ${r1(y)}l-2.500 -7m2.500 7l.5 -9m-.5 9l3.500 -6`, m.bank[1], 1.4); }))); }
  if (m.reeds) kids.push(g([330, 342, 351, 366, 830, 842, 856, 1180, 1192].map((x, i) => [line(`M${x} 312q${i % 2 ? 4 : -4} -22 0 -${36 + i % 3 * 7}`, m.bank[1], 2.2), h('ellipse', { cx: x, cy: 272 - i % 3 * 7, rx: 2.8, ry: 8, fill: m.night ? '#4b3a35' : '#7d5735' })]).flat()));
  kids.push(tree(m));
  for (const k of Object.keys(flower)) if (m[k]) kids.push(scatter(k, k === 'sunflowers' ? spots(20, 8, 20, 860).filter(([x]) => x < 580 || x > 760) : spots(k === 'meadow' ? 70 : 46, 21)));
  if (m.hay) kids.push(g([[250, 322, 1], [790, 326, 1.15], [1180, 322, 1]].map(([x, y, s]) => g([h('ellipse', { cx: 0, cy: 2, rx: 36, ry: 5, fill: '#5c4b22', opacity: .25 }), h('rect', { x: -30, y: -38, width: 48, height: 40, rx: 10, fill: '#d9b24e' }), h('ellipse', { cx: 18, cy: -18, rx: 14, ry: 20, fill: '#efcf74' }), line('M18 -30q9 10 0 22q-8 -10 0 -16M-22 -30h30M-24 -18h30M-22 -6h30', '#b08a35', 1.6)], { transform: `translate(${x} ${y}) scale(${s})` }))));
  if (m.pumpkins) kids.push(g([[822, 330, 1.15], [856, 334, .8], [560, 332, .95], [1110, 330, 1]].map(([x, y, s]) => g([h('ellipse', { cx: 0, cy: 1, rx: 24, ry: 4, fill: '#3d2a17', opacity: .25 }), h('ellipse', { cx: -9, cy: -13, rx: 11, ry: 13, fill: '#cf5f1c' }), h('ellipse', { cx: 9, cy: -13, rx: 11, ry: 13, fill: '#cf5f1c' }), h('ellipse', { cx: 0, cy: -13, rx: 10, ry: 14, fill: '#ec8430' }), line('M0 -26q-1 -7 5 -9', '#5e7436', 3.4)], { transform: `translate(${x} ${y}) scale(${s})` }))));
  if (m.leaves) { const T = rng(3); kids.push(g(Array.from({ length: 70 }, () => p('M0 0q4 -5 9 0q-5 4 -9 0z', ['#d2692a', '#f0a03d', '#a8431f'][T() * 3 | 0], { transform: `translate(${r1(800 + T() * 360)} ${r1(306 + T() * 34)}) rotate(${r1(T() * 180)})` })))); }
  if (m.snowman) kids.push(g([h('ellipse', { cx: 0, cy: 1, rx: 26, ry: 4, fill: '#7f95a8', opacity: .35 }), c(0, -16, 18, '#fff'), c(0, -43, 12.5, '#fff'), p('M-15 -10q15 14 31 0q-1 8 -7 12h-17q-6 -5 -7 -12z', '#d8e4ec', { opacity: .8 }), p('M-13 -35q13 8 26 0l1 5q-14 8 -28 0z', '#c0483b'), p('M7 -31l9 14l-7 2l-6 -14z', '#a83a30'), c(-4, -46, 1.5, '#2c3440'), c(4, -46, 1.5, '#2c3440'), p('M0 -43l13 3l-13 2z', '#ea8a35'), c(0, -20, 1.5, '#2c3440'), c(0, -12, 1.5, '#2c3440'), line('M-16 -22l-17 -11m7 4l-2 -8M16 -22l17 -9', '#6b4f39', 2), p('M-9 -53h18l-2 -13h-14z', '#3a4a63'), h('rect', { x: -14, y: -55, width: 28, height: 4, rx: 2, fill: '#3a4a63' })], { transform: 'translate(800 328)' }));
  if (m.berries) kids.push(g([p('M0 0q-9 -1 -9 -10q1 -9 10 -9q9 1 9 10q0 8 -10 9z', '#7a5a45'), p('M-1 0q-7 -2 -7 -9q3 -5 9 -4q6 3 5 8q-2 5 -7 5z', '#d9593a'), c(4, -15, 6.5, '#7a5a45'), c(6, -13.5, 4, '#d9593a'), c(6, -16.5, 1.2, '#1d1d22'), p('M10 -16l6 2l-6 1.500z', '#3a3430'), p('M-8 -8l-12 5l10 2z', '#63483a'), line('M-1 0v6M3 0v6', '#4a3a30', 1.3)], { transform: 'translate(690 256)' }));
  kids.push(particles(m)); return kids;
}
/** <season-scene month="2026-12" :south="false" /> Decoration only, hidden from screen readers. */
export const SeasonScene = {
  props: { month: String, south: Boolean },
  setup(props) {
    const at = computed(() => sceneMonth(props.month, props.south));
    return () => h('div', { class: 'scene', 'aria-hidden': 'true' }, [h(Transition, { name: 'season' }, () => h('svg', { key: at.value, viewBox: '0 0 1440 360', preserveAspectRatio: 'xMidYMax slice', focusable: 'false' }, draw(M[at.value], at.value)))]);
  },
};

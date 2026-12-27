// All drawings, made for this app. Nothing here copies a real coin or bill.
import { h } from '../../shared/vue.js';
import { piece } from './money.js';
const at = (n, r, from = -90) => Array.from({ length: n }, (_, i) => { const a = (from + i * 360 / n) * Math.PI / 180; return [50 + r * Math.cos(a), 50 + r * Math.sin(a)]; });
const f = n => n.toFixed(2);
/** Seven curved sides, or twelve straight ones. */
const sides = (n, r, bulge) => { const p = at(n, r), c = at(n, bulge * r, -90 + 180 / n); return `M${p[0].map(f).join(' ')}` + p.map((_, i) => `Q${c[i].map(f).join(' ')} ${p[(i + 1) % n].map(f).join(' ')}`).join('') + 'Z'; };
const ring = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const METAL = {
  copper: { rim: '#8a4a24', face: '#cb7d44', art: '#6f3617', hi: '#efb98c' }, silver: { rim: '#717a84', face: '#ccd2d8', art: '#4c5560', hi: '#f7f9fb' },
  nickel: { rim: '#7b7768', face: '#c3c0b2', art: '#54503f', hi: '#eeecdf' }, gold: { rim: '#91691a', face: '#deb44c', art: '#6b4a0a', hi: '#f9e39c' },
};
// d: solid shapes, s: lines, l: light shapes on top.
const MOTIF = {
  acorn: { d: ['M29 46Q50 20 71 46Z', 'M33 50H67Q66 69 50 80Q34 69 33 50Z'], s: ['M50 32V21'], l: ['M40 55Q42 66 48 71Q41 65 40 55Z'] },
  teapot: { d: ['M32 48Q28 74 50 74Q72 74 68 48Z', 'M36 44Q50 31 64 44Z', ring(50, 32, 4)], s: ['M66 63Q76 60 79 46', 'M33 51Q19 50 22 61Q25 69 35 67'], l: ['M39 53Q38 64 44 68Q42 60 43 53Z'] },
  lantern: { d: ['M36 41H64L69 69H31Z', 'M29 73H71V79H29Z'], s: ['M38 38Q50 14 62 38'], l: ['M50 45Q59 56 50 65Q41 56 50 45Z'] },
  bird: { d: ['M21 60Q33 57 40 47Q32 38 30 24Q46 28 55 44Q63 36 73 39L82 44L73 48Q70 64 53 67Q36 70 21 60Z'], s: ['M52 67L49 78M60 65L60 77'], l: [ring(69, 44, 1.8), 'M40 33Q48 38 51 48Q44 43 40 33Z'] },
  ship: { d: ['M22 63H78L69 77H31Z', 'M48 22V58H27Z', 'M53 28L74 58H53Z'], s: [], l: ['M36 67H64V69H36Z'] },
  sun: { d: [ring(50, 50, 15)], s: at(8, 30).map(([x, y], i) => { const [a, b] = at(8, 21)[i]; return `M${f(a)} ${f(b)}L${f(x)} ${f(y)}`; }), l: [ring(45, 47, 1.8), ring(55, 47, 1.8), 'M43 53Q50 61 57 53Q50 57 43 53Z'] },
  leaf: { d: ['M50 22Q76 42 50 74Q24 42 50 22Z'], s: ['M50 74V82'], l: ['M49 32H51V70H49Z', 'M50 48L60 41L60 43L50 51Z', 'M50 58L40 50L40 52L50 61Z'] },
  mushroom: { d: ['M24 52Q26 24 50 24Q74 24 76 52Z', 'M42 55H58L61 78H39Z'], s: [], l: [ring(42, 40, 4), ring(58, 36, 3), ring(62, 46, 2.5)] },
  fish: { d: ['M24 50Q44 28 64 50Q44 72 24 50Z', 'M62 50L78 36V64Z'], s: [], l: [ring(36, 47, 2.5), 'M46 40Q53 50 46 60Q50 50 46 40Z'] },
  bridge: { d: ['M20 44H80V52H72V70H64V62Q50 44 36 62V70H28V52H20Z'], s: ['M22 77Q30 72 38 77T54 77T70 77T80 76'], l: [] },
  windmill: { d: ['M42 48H58L63 80H37Z', 'M40 47Q50 36 60 47Z'], s: ['M50 44L30 26M50 44L72 28M50 44L34 62M50 44L68 60'], l: ['M46 68H54V80H46Z'] },
  tower: { d: ['M38 36H62V80H38Z', 'M35 35L50 18L65 35Z'], s: ['M30 80H70'], l: [ring(50, 47, 7), 'M46 64H54V80H46Z'] },
  balloon: { d: ['M50 20Q74 22 70 44Q66 56 56 64H44Q34 56 30 44Q26 22 50 20Z', 'M44 71H56V80H44Z'], s: ['M45 64V71M55 64V71'], l: ['M47 24Q38 40 47 60Q43 42 47 24Z', 'M53 24Q62 40 53 60Q57 42 53 24Z'] },
  whale: { d: ['M22 56Q22 38 44 38Q62 38 66 52Q74 52 76 40L82 36L80 48Q76 68 52 70Q22 72 22 56Z'], s: ['M42 34Q40 26 34 26M44 34Q46 26 52 26'], l: [ring(34, 52, 2.2), 'M26 60Q36 66 48 62Q38 69 26 60Z'] },
  button: { d: [ring(50, 50, 27)], s: [], l: [ring(42, 42, 4), ring(58, 42, 4), ring(42, 58, 4), ring(58, 58, 4)] },
  umbrella: { d: ['M22 50Q26 24 50 24Q74 24 78 50Q71 44 64 50Q57 44 50 50Q43 44 36 50Q29 44 22 50Z'], s: ['M50 48V72Q50 79 43 79Q38 79 38 73', 'M50 24V19'], l: ['M38 31Q32 37 31 43Q32 36 38 31Z'] },
  boot: { d: ['M34 24H54V54Q74 56 76 70H34Z', 'M32 72H77V78H32Z'], s: [], l: ['M34 30H54V34H34Z'] },
  lighthouse: { d: ['M42 38H58L64 78H36Z', 'M40 25H60V35H40Z', 'M38 23L50 15L62 23Z'], s: ['M34 28L20 23M34 32L20 36M66 28L80 23M66 32L80 36'], l: ['M41 47H59L60 54H40Z', 'M39 62H61L62 69H38Z'] },
  bell: { d: ['M28 68Q36 60 36 44Q36 28 50 28Q64 28 64 44Q64 60 72 68Z', ring(50, 74, 5)], s: ['M50 28V20'], l: ['M43 40Q41 52 38 60Q46 52 43 40Z'] },
  kite: { d: ['M50 18L70 42L50 68L30 42Z'], s: ['M50 68Q42 74 50 78T50 86', 'M44 76L56 80'], l: ['M49 22H51V64H49Z', 'M33 41H67V43H33Z'] },
  key: { d: ['M46 48H54V80H46Z', 'M54 66H64V72H54Z', 'M54 75H61V80H54Z', ring(50, 35, 15)], s: [], l: [ring(50, 35, 7)] },
  wheel: { d: [ring(50, 50, 6)], s: [ring(50, 50, 24), ...at(8, 24).map(([x, y]) => `M50 50L${f(x)} ${f(y)}`)], l: [ring(50, 50, 2)] },
};
const coinArt = (name, m, small) => { const a = MOTIF[name]; return h('g', { transform: `translate(50 50) scale(${small ? .72 : .92}) translate(-50 -50)`, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, [
  h('g', { transform: 'translate(1.6 1.8)', fill: m.hi, stroke: m.hi }, [...a.d.map(d => h('path', { d, stroke: 'none' })), ...a.s.map(d => h('path', { d, fill: 'none', 'stroke-width': 4 }))]),
  h('g', { fill: m.art, stroke: m.art }, [...a.d.map(d => h('path', { d, stroke: 'none' })), ...a.s.map(d => h('path', { d, fill: 'none', 'stroke-width': 4 }))]),
  h('g', { fill: m.hi }, a.l.map(d => h('path', { d })))]); };
const word = (t, x, y, size, fill, more = {}) => h('text', { x, y, 'font-size': size, fill, 'text-anchor': 'middle', 'font-weight': 700, ...more }, t);

/** A coin or bill. Width follows its real size: set --mm on any parent. */
export const MoneyPiece = {
  props: { set: String, id: String, back: Boolean },
  setup: p => () => {
    const c = piece(p.set, p.id); if (!c) return null;
    if (c.kind === 'bill') {
      const W = c.w, H = c.h, n = String(c.v / 100), sign = p.set === 'usd' ? '$' : p.set === 'eur' ? '€' : '£', ink = '#2f2b3a';
      return h('svg', { class: 'money bill', viewBox: `0 0 ${W} ${H}`, style: { '--w': W }, 'aria-hidden': 'true' }, [
        h('rect', { x: 1, y: 1, width: W - 2, height: H - 2, rx: 6, fill: '#fbf3dc', stroke: ink, 'stroke-width': 2 }),
        h('rect', { x: 6, y: 6, width: W - 12, height: H - 12, rx: 3, fill: c.tint }),
        ...(p.back ? Array.from({ length: 9 }, (_, i) => h('path', { d: `M${18 + i * (W - 24) / 9} 6h${(W - 24) / 20}l-10 ${H - 12}h${-(W - 24) / 20}Z`, fill: '#fbf3dc', opacity: .45 }))
          : [0, 1].flatMap(k => [22, 14, 7].map((r, i) => h('circle', { cx: k ? W - 24 : 24, cy: H / 2, r: r * .85, fill: i % 2 ? c.tint : '#fbf3dc' })))),
        h('ellipse', { cx: W / 2, cy: H / 2, rx: W * .25, ry: H * .4, fill: '#fbf3dc', stroke: ink, 'stroke-width': 1.5 }),
        word(p.back ? n : sign + n, W / 2, H / 2 + 7, 29, ink), word(p.back ? 'SHOP PLAY MONEY' : 'PLAY MONEY', W / 2, H / 2 + 17, 6, ink),
      ]);
    }
    const m = METAL[c.metal], core = c.core && METAL[c.core], seven = sides(7, 49, 1.02), shape = (r, props) => c.shape === 'seven' ? h('path', { d: seven, transform: `translate(50 50) scale(${r / 49}) translate(-50 -50)`, ...props }) : c.shape === 'twelve' ? h('path', { d: sides(12, 49, .966), transform: `translate(50 50) scale(${r / 49}) translate(-50 -50)`, ...props }) : h('circle', { cx: 50, cy: 50, r, ...props });
    const top = core ?? m, words = c.back;
    return h('svg', { class: 'money coin', viewBox: '0 0 100 100', style: { '--w': c.mm }, 'aria-hidden': 'true' }, [
      shape(49, { fill: m.rim }), c.ridges && h('circle', { cx: 50, cy: 50, r: 47, fill: 'none', stroke: m.hi, 'stroke-width': 4, 'stroke-dasharray': '2 2.92', opacity: .75 }),
      shape(44, { fill: m.face }), h('path', { d: 'M14 42A37 37 0 0 1 42 14', fill: 'none', stroke: m.hi, 'stroke-width': 3, 'stroke-linecap': 'round' }),
      c.shape === 'notch' && at(7, 47).map(([x, y]) => h('circle', { cx: x, cy: y, r: 3.6, fill: m.face })),
      core && h('circle', { cx: 50, cy: 50, r: 32, fill: core.face, stroke: m.rim, 'stroke-width': 1.5 }),
      !p.back ? coinArt(c.art, top, core) : words ? [word(words[0], 50, 47, words[0].length > 5 ? 15 : 20, top.art), word(words[1], 50, 66, words[1].length > 5 ? 15 : 20, top.art), h('path', { d: 'M34 75H66M34 27H66', stroke: top.art, 'stroke-width': 2.5 })]
        : [word(c.v < 100 ? c.v : (p.set === 'eur' ? '€' : '£') + c.v / 100, 50, core ? 61 : 64, core ? 32 : 42, top.art), !core && h('path', { d: 'M36 75H64', stroke: top.art, 'stroke-width': 3 })],
    ]);
  },
};

// Things for sale, on a 64 by 64 grid: [tag, attributes].
const K = '#2f2b3a', P = d => ({ d }), line = (d, w = 3, stroke = K, more = {}) => ['path', { d, fill: 'none', stroke, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...more }], solid = (d, fill) => ['path', { d, fill, stroke: K, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }], dot = (x, y, r, fill, edge = true) => ['circle', { cx: x, cy: y, r, fill, ...(edge ? { stroke: K, 'stroke-width': 2.5 } : {}) }];
const THINGS = {
  lolly: [line('M32 38V61', 4), dot(32, 23, 19, '#d8483a'), line('M32 23Q38 20 36 27Q31 33 26 27Q22 17 32 13Q44 12 45 24Q45 35 33 37', 4, '#fff2d6')],
  candy: [solid('M4 20L20 29V35L4 44L9 32Z', '#e2a63a'), solid('M60 20L44 29V35L60 44L55 32Z', '#e2a63a'), dot(32, 32, 15, '#2b8a80'), line('M24 23Q34 30 28 45M36 18Q44 30 38 45', 4, '#fff2d6')],
  choc: [solid('M14 6H50V38H14Z', '#6b3f28'), line('M26 7V32M38 7V32M15 18H49', 2.5, '#a8714d'), solid('M11 30L17 26L23 30L29 26L35 30L41 26L47 30L53 26V58H11Z', '#d8483a'), solid('M18 38H46V50H18Z', '#fff2d6')],
  cookie: [dot(32, 32, 25, '#dba35f'), ...[[22, 22], [40, 20], [30, 34], [46, 36], [20, 42], [36, 49]].map(([x, y]) => dot(x, y, 3.8, '#5b3422', false))],
  cone: [solid('M18 30H46L32 61Z', '#dfa55a'), line('M24 32L38 48M40 32L27 48', 2, '#9c6424'), dot(23, 25, 11, '#f0a7a0'), dot(41, 25, 11, '#fff2d6'), dot(32, 14, 11, '#8fcbb4')],
  soda: [solid('M25 4H39V16Q47 23 47 32V59H17V32Q17 23 25 16Z', '#e2783a'), solid('M17 33H47V49H17Z', '#fff2d6'), solid('M23 3H41V9H23Z', '#c9d2d6'), ...[[26, 41], [32, 41], [38, 41]].map(([x, y]) => dot(x, y, 2.4, '#d8483a', false))],
  cake: [solid('M14 36H50L44 60H20Z', '#7fb7a4'), line('M25 38L27 58M32 38V58M39 38L37 58', 2), solid('M10 37Q8 26 20 25Q22 12 33 13Q45 13 45 25Q56 27 54 37Z', '#f0a7a0'), dot(33, 10, 5, '#c33a2d')],
  jam: [solid('M14 18H50Q54 22 54 28V56Q54 60 50 60H14Q10 60 10 56V28Q10 22 14 18Z', '#b8324a'), solid('M12 6H52V17H12Z', '#e9c15a'), solid('M17 30H47V50H17Z', '#fff2d6'), dot(32, 41, 6, '#b8324a', false)],
  apple: [solid('M32 20Q46 10 55 22Q61 40 45 56Q38 62 32 57Q26 62 19 56Q3 40 9 22Q18 10 32 20Z', '#d8483a'), line('M32 20Q32 10 38 4', 4), solid('M38 11Q48 2 54 8Q48 17 38 11Z', '#5d9f58'), line('M16 27Q15 35 19 42', 3.5, '#f6a89f')],
  banana: [solid('M12 8L20 6Q22 30 40 40Q50 45 60 42L61 49Q46 62 28 50Q10 37 12 8Z', '#f0c945'), line('M17 14Q20 38 42 48', 2, '#9a7413')],
  bread: [solid('M10 30Q2 14 20 11H44Q62 14 54 30V56H10Z', '#cf8d4a'), solid('M17 29Q12 19 22 18H42Q52 19 47 29V49H17Z', '#f8dfae')],
  milk: [solid('M16 24L24 8H42L48 24V60H16Z', '#f6f3ea'), solid('M22 3H44V10H22Z', '#4f86b8'), solid('M16 34H48V50H16Z', '#4f86b8'), line('M17 24H47', 2.5)],
  pencil: [solid('M10 54L14 40L45 9L56 20L25 51Z', '#ecb83f'), solid('M10 54L14 40L25 51Z', '#f8dfae'), solid('M45 9L50 4Q55 4 60 10L61 15L56 20Z', '#e07d74'), line('M20 45L50 15', 2)],
  ball: [dot(32, 32, 26, '#f6f3ea'), solid('M32 6Q18 20 20 34Q22 48 32 58Q6 58 6 32Q6 6 32 6Z', '#d8483a'), solid('M32 6Q46 20 44 34Q42 48 32 58Q58 58 58 32Q58 6 32 6Z', '#4f86b8')],
  book: [solid('M8 12Q20 6 32 14Q44 6 56 12V52Q44 47 32 55Q20 47 8 52Z', '#fff2d6'), line('M32 14V54'), line('M15 22Q21 20 26 23M15 31Q21 29 26 32M38 23Q43 20 49 22M38 32Q43 29 49 31', 2.5, '#8d8570')],
  box: [solid('M8 22L32 32V60L8 48Z', '#c98f55'), solid('M56 22L32 32V60L56 48Z', '#b27a43'), solid('M8 22L32 10L56 22L32 32Z', '#e4b57f'), line('M20 16L44 27V36', 3, '#fff2d6')],
};
export const Thing = { props: { art: String }, setup: p => () => h('svg', { class: 'thing', viewBox: '0 0 64 64', 'aria-hidden': 'true' }, (THINGS[p.art] ?? THINGS.box).map(([t, a]) => h(t, a))) };

const el = (t, a, k) => h(t, a, k), ink = (d, w = 3, stroke = K) => h('path', { d, fill: 'none', stroke, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }), fill = (d, c, edge = true) => h('path', { d, fill: c, ...(edge ? { stroke: K, 'stroke-width': 3, 'stroke-linejoin': 'round' } : {}) }), ball = (cx, cy, rx, ry, c, edge = true) => h('ellipse', { cx, cy, rx, ry, fill: c, ...(edge ? { stroke: K, 'stroke-width': 3 } : {}) });
/** Tanpo the tanuki, in a paper hat and waistcoat. mood: 'hi', 'think' or 'yay'. */
export const Tanpo = {
  props: { mood: { type: String, default: 'hi' } },
  setup: p => () => {
    const fur = '#a8784f', dark = '#4b352d', cream = '#f7e6c6', yay = p.mood === 'yay', think = p.mood === 'think';
    const eye = x => yay ? ink(`M${x - 8} 91Q${x} 81 ${x + 8} 91`, 4, cream) : h('g', { class: 'blink' }, [ball(x, 88, 8.5, 9.5, '#fffdf5', false), ball(x + (think ? 2 : 0), think ? 85 : 89, 5, 6, '#1f1a22', false), ball(x + 2 + (think ? 2 : 0), think ? 82.5 : 86, 1.8, 1.8, '#fff', false)]);
    return h('svg', { class: 'tanpo', viewBox: '0 0 220 232', 'aria-hidden': 'true' }, [
      // Tail, striped and curled up behind.
      h('g', { class: 'tail' }, [fill('M158 214Q214 214 211 166Q208 132 182 134Q172 136 176 148Q184 176 150 188Z', fur), fill('M176 134Q190 128 201 141Q190 146 178 150Q173 141 176 134Z', dark, false), fill('M209 157Q213 168 210 181Q197 178 182 168Q183 162 181 155Q196 160 209 157Z', dark, false), ink('M158 214Q214 214 211 166Q208 132 182 134Q172 136 176 148Q184 176 150 188')]),
      fill('M52 232Q42 168 72 148H148Q178 168 168 232Z', fur), fill('M84 150H136L128 232H92Z', '#fffaf0'), fill('M72 149Q56 168 60 232H98L102 196L84 150Z', '#1f6f69'), fill('M148 149Q164 168 160 232H122L118 196L136 150Z', '#1f6f69'),
      ink('M64 196H88M132 196H156', 2.5, '#0f4844'), ball(110, 190, 3, 3, '#e0a52f'), ball(110, 210, 3, 3, '#e0a52f'),
      // Arms.
      yay ? [fill('M66 170Q34 158 26 122Q24 110 34 110Q44 112 46 124Q52 146 78 156Z', fur), fill('M26 122Q22 108 34 107Q46 109 46 124Q36 130 26 122Z', dark), fill('M154 170Q186 158 194 122Q196 110 186 110Q176 112 174 124Q168 146 142 156Z', fur), fill('M194 122Q198 108 186 107Q174 109 174 124Q184 130 194 122Z', dark)]
        : [think ? null : [fill('M66 170Q34 160 22 130Q18 117 28 115Q38 116 42 127Q52 146 78 156Z', fur), fill('M22 130Q15 114 28 111Q41 113 42 127Q32 136 22 130Z', dark)], fill('M158 172Q176 192 164 214Q150 222 132 214L134 202Q150 202 146 180Z', fur), fill('M134 201Q121 202 122 210Q124 218 138 217Z', dark)],
      // Ears and head.
      fill('M56 66Q40 36 58 30Q76 32 86 52Z', dark), fill('M61 56Q54 41 61 39Q69 42 74 52Z', '#d9a98a', false), fill('M164 66Q180 36 162 30Q144 32 134 52Z', dark), fill('M159 56Q166 41 159 39Q151 42 146 52Z', '#d9a98a', false),
      fill('M110 44Q160 44 168 82Q184 96 186 108Q172 110 166 116Q150 140 110 140Q70 140 54 116Q48 110 34 108Q36 96 52 82Q60 44 110 44Z', fur),
      fill('M110 96Q132 96 140 114Q134 137 110 137Q86 137 80 114Q88 96 110 96Z', cream, false), fill('M58 98Q44 100 38 107Q50 109 57 116Q66 126 78 131Q62 116 58 98Z', cream, false), fill('M162 98Q176 100 182 107Q170 109 163 116Q154 126 142 131Q158 116 162 98Z', cream, false),
      fill('M100 78Q82 68 68 82Q56 98 66 108Q80 112 92 102Q102 92 100 78Z', dark, false), fill('M120 78Q138 68 152 82Q164 98 154 108Q140 112 128 102Q118 92 120 78Z', dark, false),
      fill('M110 62Q104 76 104 92H116Q116 76 110 62Z', cream, false), ink(think ? 'M70 72Q80 62 92 68M128 64Q140 60 150 68' : 'M72 68Q82 62 92 67M128 67Q138 62 148 68', 4, dark), eye(81), eye(139),
      ball(110, 104, 9, 6.5, '#2a1d1d', false), ball(107, 102, 2.6, 1.6, '#8d7a78', false), yay ? fill('M96 115Q110 122 124 115Q122 131 110 131Q98 131 96 115Z', '#8f2a24') : think ? ink('M102 122Q110 118 118 122', 3.5) : [ink('M110 110V115M110 115Q103 123 95 117M110 115Q117 123 125 117', 3.5)],
      ball(66, 114, 6, 3.5, '#e08f74', false), ball(154, 114, 6, 3.5, '#e08f74', false),
      // Paper hat.
      fill('M70 50Q90 58 110 58Q130 58 150 50L142 18Q110 4 78 18Z', '#fffaf0'), fill('M72 44L70 50Q90 58 110 58Q130 58 150 50L148 44Q110 58 72 44Z', '#c33a2d'), ink('M94 14L97 49M126 14L123 49', 3, '#c33a2d'),
      // Bow tie, over the chin.
      fill('M108 148L88 139V161Z', '#c33a2d'), fill('M112 148L132 139V161Z', '#c33a2d'), ball(110, 149, 6, 6, '#e0a52f'),
      think ? [fill('M62 178Q50 200 66 208Q86 204 100 152L86 148Q80 170 72 176Z', fur), fill('M84 153Q80 138 92 135Q104 137 102 151Q94 160 84 153Z', dark)] : null,
    ]);
  },
};
// Six customers. Each has its own coat, ears and clothes.
const FOLK = [
  { name: 'Rabbit', coat: '#e9dfd2', in: '#eeb0a5', wear: '#c33a2d', back: c => [fill('M40 52Q26 10 40 5Q54 8 56 48Z', c.coat), fill('M43 44Q34 16 41 13Q48 18 51 44Z', c.in, false), fill('M80 52Q100 12 88 5Q72 6 64 48Z', c.coat), fill('M76 44Q90 18 85 13Q76 18 69 44Z', c.in, false)], front: () => [fill('M34 102Q60 116 86 102L88 112Q60 126 32 112Z', '#e0a52f'), fill('M74 110L84 130L70 132L66 114Z', '#e0a52f')] },
  { name: 'Cat', coat: '#5a5f73', in: '#e9a89e', wear: '#e0a52f', back: c => [fill('M30 58L30 20L56 40Z', c.coat), fill('M90 58L90 20L64 40Z', c.coat), fill('M35 45L35 30L47 40Z', c.in, false), fill('M85 45L85 30L73 40Z', c.in, false)], front: () => [ink('M20 78L36 80M20 90L36 87M100 78L84 80M100 90L84 87', 2, '#e8e3d8'), fill('M52 34L60 48L68 34Q60 30 52 34Z', '#e8e3d8', false)] },
  { name: 'Frog', coat: '#79ad5e', in: '#cfe3a8', wear: '#eac64f', wide: 1, back: c => [ball(40, 42, 15, 15, c.coat), ball(80, 42, 15, 15, c.coat)], front: () => [ball(60, 130, 4, 4, '#2f2b3a', false)] },
  { name: 'Bear', coat: '#8a5a3c', in: '#d9ab82', wear: '#4f86b8', back: c => [ball(32, 44, 13, 13, c.coat), ball(32, 44, 6, 6, c.in, false), ball(88, 44, 13, 13, c.coat), ball(88, 44, 6, 6, c.in, false)], front: () => [ink('M26 126Q60 138 94 126', 5, '#fff2d6')] },
  { name: 'Hen', coat: '#f3ead6', in: '#e59a3a', wear: '#7a5a8c', beak: 1, back: () => [fill('M44 40Q40 20 52 26Q56 8 66 22Q80 16 76 40Z', '#c33a2d')], front: () => [fill('M30 108Q60 128 90 108L94 124Q60 146 26 124Z', '#d8899b')] },
  { name: 'Sheep', coat: '#d9b99a', in: '#b98e72', wear: '#2b8a80', back: c => [fill('M32 66Q8 62 12 76Q22 86 36 78Z', c.coat), fill('M88 66Q112 62 108 76Q98 86 84 78Z', c.coat)], front: () => [fill('M34 58Q22 48 34 40Q34 26 48 30Q58 18 70 28Q86 24 86 40Q98 48 86 58Q78 66 70 58Q60 66 50 58Q42 66 34 58Z', '#fbf4e4')] },
];
export const folkName = i => FOLK[i]?.name ?? FOLK[0].name;
export const Customer = {
  props: { who: Number, happy: Boolean },
  setup: p => () => {
    const c = FOLK[p.who] ?? FOLK[0], y = c.wide ? 42 : 72, x = c.wide ? 20 : 13;
    return h('svg', { class: 'customer', viewBox: '0 0 120 140', 'aria-hidden': 'true' }, [
      c.back(c), fill('M18 146Q16 108 44 102H76Q104 108 102 146Z', c.wear), ball(60, 74, c.wide ? 40 : 34, c.wide ? 30 : 33, c.coat),
      !c.beak && ball(60, 86, c.wide ? 30 : 15, 11, c.name === 'Cat' ? '#e8e3d8' : c.in, false), c.front(c),
      [60 - x, 60 + x].map(q => p.happy ? ink(`M${q - 5} ${y}Q${q} ${y - 7} ${q + 5} ${y}`, 3.5) : h('g', { class: 'blink' }, [c.wide && ball(q, y, 9, 10, '#fffdf5', false), ball(q, y, 4.5, 5.5, '#1f1a22', false), ball(q + 1.6, y - 2, 1.5, 1.5, '#fff', false)])),
      c.beak ? [fill('M50 80Q60 74 70 80L60 95Z', c.in), fill('M56 94Q60 106 65 94Z', '#c33a2d', false)] : c.wide ? ink('M38 80Q60 98 82 80', 3.5) : [ball(60, 81, 4.5, 3.2, '#3a2626', false), p.happy ? fill('M52 88Q60 91 68 88Q66 98 60 98Q54 98 52 88Z', '#8f2a24', false) : ink('M52 89Q56 93 60 88Q64 93 68 89', 2.8)],
      [36, 84].map(q => ball(q, c.wide ? 74 : 84, 4.5, 2.8, '#e08f74', false)),
    ]);
  },
};

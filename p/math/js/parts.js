// Pieces used in several places: fractions in text, figures, and the column board.
import { computed, ref, watch, nextTick, onMounted } from '../../shared/vue.js';
import { animate, reduced } from '../../shared/motion.js';
import { work, problem } from './logic/column.js';
import { PerryAnt } from './art.js';

/** Text with fractions stacked. Screen readers get the plain form. */
export const MText = {
  props: { t: [String, Number] },
  setup(p) { return { parts: computed(() => String(p.t).split(/(\d+\/\d+)/).map((x, i) => i % 2 ? { f: x.split('/'), x } : { x })) }; },
  template: `<span class="mt"><template v-for="(p,i) in parts" :key="i"><span v-if="p.f" class="fr"><span class="lb-sr">{{p.x}}</span><span aria-hidden="true" class="fr-n">{{p.f[0]}}</span><span aria-hidden="true" class="fr-d">{{p.f[1]}}</span></span><template v-else>{{p.x}}</template></template></span>`,
};
/** An expression, written in columns when that is how the sum is worked. */
export const BigSum = {
  components: { MText }, props: { q: Object, small: Boolean },
  setup(p) { return { tall: computed(() => p.q.tall && { a: p.q.lab[1], b: p.q.lab[2], op: p.q.lab[0] === '-' ? '−' : p.q.lab[0] }), size: computed(() => { const n = p.q.big.length; return n > 26 ? 'xs' : n > 15 ? 's' : n > 9 ? 'm' : 'l'; }) }; },
  template: `<p v-if="tall" class="tall" :class="{small}"><span class="lb-sr">{{q.big}}</span><span aria-hidden="true">{{tall.a}}</span><span aria-hidden="true"><i>{{tall.op}}</i>{{tall.b}}</span></p><p v-else-if="q.big" class="big" :class="[small?'small':size, {words:q.wordy}]"><m-text :t="q.big"/></p>`,
};

const DOTS = {
  'paw prints': 'M10 9.5C13.5 9.5 16 13 15.5 15.5C15 18 12 16.8 10 16.8C8 16.8 5 18 4.5 15.5C4 13 6.5 9.5 10 9.5ZM5 5.2A1.9 2.4 0 1 0 5 10A1.9 2.4 0 1 0 5 5.2ZM15 5.2A1.9 2.4 0 1 0 15 10A1.9 2.4 0 1 0 15 5.2ZM8 2A1.8 2.4 0 1 0 8 6.8A1.8 2.4 0 1 0 8 2ZM12 2A1.8 2.4 0 1 0 12 6.8A1.8 2.4 0 1 0 12 2Z',
  lanterns: 'M7 2H13V4.4H7ZM5 5.4H15C18.4 8.4 18.4 12.6 15 15.6H5C1.6 12.6 1.6 8.4 5 5.4ZM7 16.6H13V19H7Z',
  'rice cakes': 'M10 2.4C13 2.4 18.4 12 18.4 14.6C18.4 17.6 16 17.8 14 17.8V12.4H6V17.8C4 17.8 1.6 17.6 1.6 14.6C1.6 12 7 2.4 10 2.4ZM7 13.4H13V18H7Z',
  acorns: 'M9.2 1.2H10.8V3.6C15 3.8 17.6 6 17.6 8.6H2.4C2.4 6 5 3.8 9.2 3.6ZM3.8 9.8H16.2C16.2 14.6 12.6 17 10 19.2C7.4 17 3.8 14.6 3.8 9.8Z',
};
const sidesText = f => { const n = f.pts.length; return f.pts.map((p, i) => { const q = f.pts[(i + 1) % n], len = Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]); return f.show[i] === 1 ? `${len} ${f.unit}` : f.show[i] === 2 ? 'one side marked with a question mark' : 'one side with no label'; }).join(', '); };
export const describe = f => ({
  dots: () => `${f.r} rows with ${f.c} ${f.what} in each row`, poly: () => `A ${f.pts.length === 4 ? 'four-sided shape' : 'shape with six sides'}. Sides in order: ${sidesText(f)}`, tri: () => `A triangle with sides ${f.sides.join(', ')} ${f.unit}`,
  box: () => `A box ${f.l} by ${f.w} by ${f.h} ${f.unit}`, grid: () => `A grid from 0 to 10 with one point, ${f.x} across and ${f.y} up`, machine: () => f.in === null ? `A machine. Rule: ${f.rule}. A question mark goes in and ${f.out} comes out.` : `A machine. Rule: ${f.rule}. ${f.in} goes in and a question mark comes out.`, around: () => 'Two pictures: a line around the edge of a square, and a square that is filled in',
}[f.type]());
export const MathFigure = {
  props: { f: Object, print: Boolean },
  setup(p) {
    const g = computed(() => {
      const f = p.f;
      if (f.type === 'dots') return { box: `0 0 ${f.c * 24 + 4} ${f.r * 24 + 4}`, w: f.c * 24 + 4, marks: Array.from({ length: f.r * f.c }, (_, i) => `translate(${i % f.c * 24 + 4} ${Math.floor(i / f.c) * 24 + 4})`), d: DOTS[f.what] };
      if (f.type === 'poly' || f.type === 'tri') {
        let pts, names, show;
        if (f.type === 'tri') { const [a, b, c] = f.sides, x = (a * a + c * c - b * b) / (2 * a), y = Math.sqrt(c * c - x * x); pts = [[0, y], [x, 0], [a, y]]; names = [c, b, a]; show = [1, 1, 1]; const min = Math.min(0, x); pts = pts.map(q => [q[0] - min, q[1]]); }
        else { pts = f.pts; show = f.show; names = pts.map((q, i) => { const n = pts[(i + 1) % pts.length]; return Math.abs(q[0] - n[0]) + Math.abs(q[1] - n[1]); }); }
        const X = Math.max(...pts.map(q => q[0])), Y = Math.max(...pts.map(q => q[1])), s = Math.min(230 / X, 150 / Y, 40), P = pts.map(q => [q[0] * s + 60, q[1] * s + 34]);
        const labels = P.map((q, i) => { const n = P[(i + 1) % P.length], dx = n[0] - q[0], dy = n[1] - q[1], len = Math.hypot(dx, dy); return show[i] ? { x: (q[0] + n[0]) / 2 + dy / len * 14, y: (q[1] + n[1]) / 2 - dx / len * 17 + 6, a: dy / len > .5 ? 'start' : dy / len < -.5 ? 'end' : 'middle', t: show[i] === 2 ? '?' : `${names[i]} ${f.unit}`, ask: show[i] === 2 } : null; }).filter(Boolean);
        const w = X * s + 120, h = Y * s + 68, tiles = f.tiles ? [...Array.from({ length: X - 1 }, (_, i) => `M${(i + 1) * s + 60} 34v${Y * s}`), ...Array.from({ length: Y - 1 }, (_, i) => `M60 ${(i + 1) * s + 34}h${X * s}`)].join('') : '';
        return { box: `0 0 ${w} ${h}`, w, d: 'M' + P.map(q => q.map(v => v.toFixed(1)).join(' ')).join('L') + 'Z', labels, tiles };
      }
      if (f.type === 'box') { const s = Math.min(150 / f.l, 110 / f.h, 22), a = f.l * s, b = f.h * s, k = f.w * s * .5, x = 60, y = 24 + k * .8; return { box: `0 0 ${a + k + 130} ${b + k * .8 + 64}`, w: a + k + 130, front: `M${x} ${y}h${a}v${b}h${-a}Z`, top: `M${x} ${y}l${k} ${-k * .8}h${a}l${-k} ${k * .8}Z`, side: `M${x + a} ${y}l${k} ${-k * .8}v${b}l${-k} ${k * .8}Z`, layers: Array.from({ length: f.h - 1 }, (_, i) => `M${x} ${y + (i + 1) * b / f.h}h${a}l${k} ${-k * .8}`).join(''), labels: [{ x: x + a / 2, y: y + b + 24, a: 'middle', t: `${f.l} ${f.unit}` }, { x: x + a + k / 2 + 10, y: y + b - k * .4 + 16, a: 'start', t: `${f.w} ${f.unit}` }, { x: x - 8, y: y + b / 2 + 6, a: 'end', t: `${f.h} ${f.unit}` }] }; }
      if (f.type === 'grid') return { box: '0 0 280 276', w: 280, n: Array.from({ length: 11 }, (_, i) => i), px: 30 + f.x * 23, py: 246 - f.y * 23 };
      return {};
    });
    return { g, label: computed(() => describe(p.f)) };
  },
  template: `<div v-if="f.type==='machine'" class="machine" role="img" :aria-label="label"><b :class="{ask:f.in===null}">{{f.in??'?'}}</b><i aria-hidden="true">→</i><span>{{f.rule}}</span><i aria-hidden="true">→</i><b :class="{ask:f.out===null}">{{f.out??'?'}}</b></div>
<svg v-else-if="f.type==='around'" class="fig" viewBox="0 0 260 100" style="width:260px" role="img" :aria-label="label"><path class="f-edge" d="M20 14h80v72h-80z"/><path class="f-fill" d="M160 14h80v72h-80z"/></svg>
<svg v-else class="fig" :class="'fig-'+f.type" :viewBox="g.box" :style="{width:g.w+'px'}" role="img" :aria-label="label">
<template v-if="f.type==='dots'"><path v-for="(m,i) in g.marks" :key="i" class="f-dot" :transform="m" :d="g.d"/></template>
<template v-else-if="f.type==='grid'"><path v-for="i in g.n" :key="i" class="f-thin" :d="'M'+(30+i*23)+' 16V246M30 '+(16+i*23)+'H260'"/><path class="f-axis" d="M30 16V246H260"/><text v-for="i in g.n" :key="'x'+i" :x="30+i*23" y="264" text-anchor="middle" class="f-num">{{i}}</text><text v-for="i in g.n.slice(1)" :key="'y'+i" x="22" :y="251-i*23" text-anchor="end" class="f-num">{{i}}</text><circle class="f-point" :cx="g.px" :cy="g.py" r="8"/></template>
<template v-else-if="f.type==='box'"><path class="f-top" :d="g.top"/><path class="f-side" :d="g.side"/><path class="f-shape" :d="g.front"/><path class="f-thin" :d="g.layers"/></template>
<template v-else><path class="f-shape" :d="g.d"/><path v-if="g.tiles" class="f-thin" :d="g.tiles"/></template>
<text v-for="(l,i) in g.labels" :key="'l'+i" :x="l.x" :y="l.y" :text-anchor="l.a" class="f-label" :class="{ask:l.ask}">{{l.t}}</text></svg>`,
};

/** One written sum, worked a step at a time. Digits travel when a ten moves next door. */
export const ColumnWork = {
  props: { op: String, a: Number, b: Number, step: { type: Number, default: 0 }, ask: Boolean }, emits: ['update:step'],
  setup(p, { emit }) {
    const w = computed(() => work(p.op, p.a, p.b)), at = computed(() => Math.min(p.step, w.value.frames.length - 1)), frame = computed(() => w.value.frames[at.value]), next = computed(() => w.value.frames[at.value + 1]);
    const board = ref(null), reply = ref(''), note = ref(''), tries = ref(0), field = ref(null), go = ref(null), playing = ref(false); let timer;
    const asking = computed(() => p.ask && next.value?.ask);
    const move = (n, by = 1) => { reply.value = ''; note.value = ''; tries.value = 0; emit('update:step', Math.max(0, Math.min(w.value.frames.length - 1, n))); if (by > 0) fly(n); };
    async function fly(n) {
      await nextTick(); if (!board.value || reduced()) return; const cell = board.value.querySelector('.cell'); if (!cell) return; const c = cell.getBoundingClientRect();
      for (const t of w.value.frames[n]?.tokens ?? []) if (t.from) animate(board.value.querySelector(`[data-id="${t.id}"]`), [{ transform: `translate(${(t.from[1] - t.c) * c.width}px,${(t.from[0] - t.r) * c.height}px) scale(1.25)` }, { transform: 'none' }], 650);
    }
    function check() { const s = reply.value.trim(); if (!s) { note.value = 'Type a number first.'; return; } if (+s === next.value.ask.a) { move(at.value + 1); nextTick(() => (field.value ?? go.value)?.focus()); } else { tries.value++; note.value = tries.value > 1 ? `It is ${next.value.ask.a}. Type it to go on.` : 'Not quite. Try once more.'; } }
    const stop = () => { clearInterval(timer); playing.value = false; };
    function play() { if (playing.value) return stop(); playing.value = true; if (!next.value) move(0, 0); timer = setInterval(() => { if (!next.value || !board.value) return stop(); move(at.value + 1); }, 2600); }
    watch(() => [p.op, p.a, p.b], stop);
    return { w, at, frame, next, board, reply, note, field, go, asking, move, check, play, stop, playing, shown: computed(() => `${p.a} ${p.op === '-' ? '−' : p.op} ${p.b}`) };
  },
  beforeUnmount() { this.stop(); },
  template: `<div class="cw"><div class="cw-wrap"><div class="cw-board" ref="board" role="img" :aria-label="shown+', step '+(at+1)+' of '+w.frames.length" :style="{'--cols':w.cols,'--rows':w.rows}"><span v-for="l in frame.lines" :key="l.r+'-'+l.c1" class="cw-line" :style="{'--r':l.r,'--c':l.c1,'--n':l.c2-l.c1+1}"></span><span v-for="t in frame.tokens" :key="t.id" class="cell" :class="['k-'+t.k,{off:t.off,hot:t.hot}]" :data-id="t.id" :style="{'--r':t.r,'--c':t.c}">{{t.t}}</span></div></div>
<div class="cw-say"><p class="cw-count">Step {{at+1}} of {{w.frames.length}}</p><div aria-live="polite"><p class="cw-title">{{frame.title}}</p><p class="cw-text">{{frame.text}}</p></div>
<form v-if="asking" class="cw-ask" @submit.prevent="check" novalidate><label>{{next.ask.q}}<span aria-hidden="true"> = </span><input ref="field" v-model="reply" inputmode="numeric" maxlength="7" autocomplete="off"></label><button class="btn main">Check</button><p role="status">{{note}}</p></form>
<div class="cw-move"><button type="button" class="btn" :disabled="!at" @click="stop();move(at-1,0)">Back</button><button v-if="!asking" ref="go" type="button" class="btn main" :disabled="!next" @click="stop();move(at+1)">Next step</button><button v-if="!ask" type="button" class="btn quiet" @click="play">{{playing?'Pause':'Play all'}}</button><button v-if="!next" type="button" class="btn quiet" @click="move(0,0)">From the start</button></div></div></div>`,
};
export { problem };

/** A brush stroke: one per question, green with a tick when right, hollow when missed. */
export const StrokeRow = {
  props: { ans: Array, n: Number, at: Number, hide: Boolean },
  template: `<div class="strokes" role="img" :aria-label="'Question '+Math.min(at+1,n)+' of '+n+(hide?'':', '+ans.filter(a=>a.ok).length+' right so far')"><span v-for="i in n" :key="i" :class="{now:i-1===at,done:hide&&ans[i-1],ok:!hide&&ans[i-1]?.ok,no:!hide&&ans[i-1]&&!ans[i-1].ok}"><svg viewBox="0 0 24 12" aria-hidden="true"><path class="s-line" d="M2 7C7 3 15 9 22 5"/><path v-if="!hide&&ans[i-1]?.ok" class="s-tick" d="M8 6L11 9L17 2"/></svg></span></div>`,
};
export { PerryAnt };

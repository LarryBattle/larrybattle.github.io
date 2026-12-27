import { ref, computed, onMounted, onBeforeUnmount } from '../../../shared/vue.js';
import { big } from '../logic/units.js';
import { fmt, day } from '../../../shared/dates.js';
/** Round axis numbers covering lo..hi. */
export function ticks(lo, hi, n = 4) {
  if (!(hi > lo)) { const pad = Math.max(1, Math.abs(hi) * .1); lo -= pad; hi += pad; if (lo < 0) lo = 0; } const rough = (hi - lo) / n, p = 10 ** Math.floor(Math.log10(rough)), s = [1, 2, 2.5, 5, 10].map(m => m * p).find(x => x >= rough);
  const out = []; for (let v = Math.floor(lo / s + 1e-9) * s; v < hi + s - 1e-9; v += s) out.push(Math.round(v * 1000) / 1000); return out;
}
const short = (v, top) => top >= 10000 ? (v ? `${Math.round(v / 100) / 10}K` : '0') : v >= 1000 ? big(v) : String(v);
/** One series, one axis. points: [{ day, v, note }]. kind 'line' or 'bar'. */
export const ChartBox = {
  props: { points: Array, kind: String, unit: String, title: String, monthly: Boolean },
  setup(p) {
    const box = ref(null), w = ref(340), at = ref(-1), H = 210, L = 46, R = 16, T = 22, B = 28; let ro;
    onMounted(() => { ro = new ResizeObserver(e => { w.value = Math.max(240, e[0].contentRect.width); }); ro.observe(box.value); }); onBeforeUnmount(() => ro?.disconnect());
    const vals = computed(() => p.points.map(x => x.v)), axis = computed(() => p.kind === 'bar' ? ticks(0, Math.max(...vals.value)) : ticks(Math.min(...vals.value), Math.max(...vals.value))), inner = computed(() => w.value - L - R), slot = computed(() => inner.value / Math.max(1, p.points.length));
    const x = i => L + slot.value * (i + .5), y = v => { const a = axis.value; return T + (H - T - B) * (1 - (v - a[0]) / (a.at(-1) - a[0])); };
    const barW = computed(() => Math.min(24, Math.max(1.5, slot.value - 2)));
    const bar = i => { const top = y(p.points[i].v), b = barW.value, l = x(i) - b / 2, base = y(axis.value[0]), r = Math.min(4, b / 2, Math.max(0, base - top)); return `M${l} ${base}V${top + r}q0 ${-r} ${r} ${-r}h${b - 2 * r}q${r} 0 ${r} ${r}V${base}z`; };
    const label = d => p.monthly ? fmt(d, { month: 'short', year: 'numeric' }) : fmt(d, { month: 'short', day: 'numeric', ...(day(d).getFullYear() !== new Date().getFullYear() ? { year: '2-digit' } : {}) });
    const move = e => { const r = e.currentTarget.getBoundingClientRect(); at.value = Math.min(p.points.length - 1, Math.max(0, Math.floor((e.clientX - r.left - L) / slot.value))); };
    const key = e => { const n = p.points.length, i = at.value < 0 ? n - 1 : at.value, to = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: n - 1 }[e.key]; if (to === undefined) return; e.preventDefault(); at.value = Math.min(n - 1, Math.max(0, to)); };
    const tip = computed(() => { const q = p.points[at.value]; return q && { v: `${big(q.v) === '0' ? q.v : big(Math.round(q.v))} ${p.unit}`, d: label(q.day), n: q.note, left: Math.min(w.value - 80, Math.max(80, x(at.value))) }; });
    const ends = computed(() => { const n = p.points.length; return n === 1 ? [0] : w.value > 520 && n > 4 ? [0, Math.floor((n - 1) / 2), n - 1] : [0, n - 1]; });
    return { box, w, at, H, L, R, T, B, axis, x, y, bar, label, move, key, tip, ends, short, big };
  },
  template: `<figure class="chart"><figcaption>{{title}} <span>{{unit}}{{monthly?', by month':', by workout'}}</span></figcaption><div ref="box" class="chart-in">
<svg :width="w" :height="H" tabindex="0" role="img" :aria-label="title+': '+points.length+' points, from '+big(points[0].v)+' to '+big(points.at(-1).v)+' '+unit+'. Use the arrow keys to read each one.'" @pointermove="move" @pointerdown="move" @pointerleave="at=-1" @focus="at<0&&(at=points.length-1)" @blur="at=-1" @keydown="key">
<g v-for="t in axis" :key="t"><line :x1="L" :x2="w-R" :y1="y(t)" :y2="y(t)" class="c-grid"/><text :x="L-8" :y="y(t)+4" text-anchor="end">{{short(t,axis.at(-1))}}</text></g>
<text v-for="(i,n) in ends" :key="'e'+i" :x="ends.length===1?x(i):n===0?L:n===ends.length-1?w-R:x(i)" :y="H-8" :text-anchor="ends.length===1?'middle':n===0?'start':n===ends.length-1?'end':'middle'">{{label(points[i].day)}}</text>
<template v-if="kind==='bar'"><path v-for="(q,i) in points" :key="i" :d="bar(i)" class="c-bar" :class="{on:at===i}"/></template>
<template v-else><line v-if="at>=0" :x1="x(at)" :x2="x(at)" :y1="T" :y2="H-B" class="c-cross"/><path class="c-line" :d="points.map((q,i)=>(i?'L':'M')+x(i)+' '+y(q.v)).join('')"/><circle v-for="i in [...new Set([points.length-1,at])].filter(i=>i>=0)" :key="'p'+i" :cx="x(i)" :cy="y(points[i].v)" r="5" class="c-dot"/><text v-if="at<0" class="c-end" :x="Math.min(w-R,x(points.length-1)+12)" :y="y(points.at(-1).v)-11" text-anchor="end">{{big(points.at(-1).v)}}</text></template></svg>
<div v-if="tip" class="chart-tip" :style="{left:tip.left+'px'}"><b>{{tip.v}}</b><span>{{tip.d}}</span><span v-if="tip.n">{{tip.n}}</span></div><p class="lb-sr" role="status">{{tip?tip.d+': '+tip.v+'. '+(tip.n||''):''}}</p></div></figure>`,
};

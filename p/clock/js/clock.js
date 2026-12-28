// The clock, drawn from scratch as SVG. The hour hand always follows from the time, so the hands cannot disagree.
import { ref, computed, watch, onBeforeUnmount } from '../../shared/vue.js';
import { reduced } from '../../shared/motion.js';
import { angles, digital, describe, mod, HALF, minuteOf, hourOf } from './time.js';
const at = (deg, r) => [Math.sin(deg * Math.PI / 180) * r, -Math.cos(deg * Math.PI / 180) * r];
const TICKS = Array.from({ length: 60 }, (_, i) => ({ i, big: i % 5 === 0, a: at(i * 6, 104), b: at(i * 6, i % 5 ? 99 : 94) }));
const NUMBERS = Array.from({ length: 12 }, (_, i) => ({ n: i + 1, p: at((i + 1) * 30, 79) }));
const FIVES = Array.from({ length: 12 }, (_, i) => ({ n: (i + 1) * 5, p: at((i + 1) * 30, 116) }));
export const ClockFace = {
  props: { t: { type: Number, default: 0 }, live: Boolean, grain: { type: Number, default: 5 }, labels: Boolean, colors: { type: Boolean, default: true }, names: Boolean, halves: Boolean, blank: Boolean, still: Boolean, hidden: Boolean, trace: Boolean },
  emits: ['update:t'],
  setup(props, { emit }) {
    const svg = ref(null), shown = ref(props.t), held = ref(''); let frame = 0, last = props.t;
    // Both hands turn together to a new time. That movement is the lesson: a full turn of one is one step of the other.
    watch(() => props.t, t => {
      cancelAnimationFrame(frame); if (held.value || props.still || reduced() || document.hidden) { shown.value = t; return; }
      const from = shown.value, way = mod(t - from + HALF / 2, HALF) - HALF / 2, ms = Math.min(1300, 260 + Math.abs(way) * 4), start = performance.now();
      const step = now => { const x = Math.min(1, Math.max(0, (now - start) / ms)), e = x < .5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2; shown.value = x < 1 ? from + way * e : t; if (x < 1) frame = requestAnimationFrame(step); };
      frame = requestAnimationFrame(step);
    });
    onBeforeUnmount(() => cancelAnimationFrame(frame));
    const a = computed(() => angles(shown.value));
    const set = t => { const v = mod(Math.round(t), HALF); if (v !== props.t) emit('update:t', v); };
    const minutes = by => { const g = props.grain, m = minuteOf(props.t), base = props.t - m; set(base + (by > 0 ? Math.floor(m / g) * g + by : Math.ceil(m / g) * g + by)); };
    const pointer = e => { const r = svg.value.getBoundingClientRect(); return mod(Math.atan2(e.clientX - r.left - r.width / 2, r.top + r.height / 2 - e.clientY) * 180 / Math.PI, 360); };
    function down(which, e) { if (!props.live || e.button > 0) return; e.preventDefault(); held.value = which; last = props.t; e.currentTarget.setPointerCapture(e.pointerId); e.currentTarget.focus({ preventScroll: true }); }
    function move(e) {
      if (!held.value) return; const deg = pointer(e), m = minuteOf(last);
      if (held.value === 'minute') { const next = Math.round(deg / 6 / props.grain) * props.grain, by = mod(next - m + 30, 60) - 30; last = mod(last + by, HALF); }
      else last = mod(Math.round((deg - m / 2) / 30) * 60 + m, HALF);
      shown.value = last; set(last);
    }
    // Browsers do not reliably honor touch-action on parts of an SVG, so a finger on a hand must stop the page from scrolling here.
    const hold = e => { if (props.live && e.cancelable) e.preventDefault(); };
    const up = () => { held.value = ''; };
    function key(which, e) {
      const by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key], page = { PageUp: 1, PageDown: -1 }[e.key], m = minuteOf(props.t);
      if (by) which === 'hour' ? set(props.t + by * 60) : minutes(by * props.grain);
      else if (page) which === 'hour' ? set(props.t + page * 180) : set(props.t + page * 15);
      else if (e.key === 'Home') which === 'hour' ? set(m) : set(props.t - m);
      else if (e.key === 'End') which === 'hour' ? set(660 + m) : set(props.t - m + 60 - props.grain);
      else return; e.preventDefault();
    }
    // Hand names sit on the outer side of each hand so they never cover each other.
    const tags = computed(() => {
      const { hour, minute } = a.value, side = mod(minute - hour, 360) < 180 ? 1 : -1;
      const tag = (deg, r, s, half, clear) => { const [x, y] = at(deg, r), [ox, oy] = at(deg + 90 * s, 1), far = clear + Math.abs(ox) * half + Math.abs(oy) * 8; return [x + ox * far, y + oy * far]; };
      return { hour: tag(hour, 28, -side, 17, 7), minute: tag(minute, 50, side, 21, 5) };
    });
    return { svg, shown, a, TICKS, NUMBERS, FIVES, hold, down, move, up, key, tags, held, text: computed(() => digital(props.t)), told: computed(() => describe(props.t)), m: computed(() => minuteOf(props.t)), h: computed(() => hourOf(props.t)) };
  },
  template: `<svg ref="svg" class="clock" :class="{live, plain:!colors, held}" viewBox="-130 -130 260 260" :role="hidden?null:live?'group':'img'" :aria-hidden="hidden||null" :aria-label="hidden?null:live?'Clock with hands you can move':blank?'Clock face with no hands':told">
  <circle r="129" class="c-edge"/><circle r="126" class="c-rim"/><circle r="107.5" class="c-lip"/><circle r="106" class="c-face"/>
  <g v-if="halves"><path d="M0-105A105 105 0 0 1 0 105Z" class="c-past"/><path d="M0 105A105 105 0 0 1 0-105Z" class="c-to"/><text x="34" y="42" class="c-half">past</text><text x="-34" y="42" class="c-half">to</text></g>
  <line v-for="k in TICKS" :key="k.i" :x1="k.a[0]" :y1="k.a[1]" :x2="k.b[0]" :y2="k.b[1]" :class="k.big?'c-tick big':'c-tick'"/>
  <text v-for="k in NUMBERS" :key="k.n" :x="k.p[0]" :y="k.p[1]" class="c-num">{{k.n}}</text>
  <template v-if="labels"><text v-for="k in FIVES" :key="k.n" :x="k.p[0]" :y="k.p[1]" class="c-five">{{k.n}}</text></template>
  <template v-else><circle v-for="k in FIVES" :key="k.n" :cx="k.p[0]" :cy="k.p[1]" r="2.6" class="c-stud"/></template>
  <path v-if="trace" d="M-55.43 32A64 64 0 0 1-61.82 16.56" fill="none" stroke="#b8321f" stroke-width="5" stroke-linecap="round" pathLength="30" :stroke-dasharray="(shown-480)+' 30'"/>
  <template v-if="!blank">
  <g class="c-hand minute" :transform="'rotate('+a.minute+')'" :tabindex="live?0:null" :role="live?'slider':null" :aria-label="live?'Minute hand':null" :aria-valuemin="live?0:null" :aria-valuemax="live?59:null" :aria-valuenow="live?m:null" :aria-valuetext="live?text:null" @keydown="live&&key('minute',$event)" @touchstart="hold" @pointerdown="down('minute',$event)" @pointermove="move" @pointerup="up" @pointercancel="up" @lostpointercapture="up">
    <path class="c-shape" d="M-3 20L-2.6-84L0-96L2.6-84L3 20Z"/><circle v-if="live" class="c-grip" cy="-56" r="7"/><line v-if="live" class="c-hit" y1="-8" y2="-110"/></g>
  <g class="c-hand hour" :transform="'rotate('+a.hour+')'" :tabindex="live?0:null" :role="live?'slider':null" :aria-label="live?'Hour hand':null" :aria-valuemin="live?1:null" :aria-valuemax="live?12:null" :aria-valuenow="live?h:null" :aria-valuetext="live?text:null" @keydown="live&&key('hour',$event)" @touchstart="hold" @pointerdown="down('hour',$event)" @pointermove="move" @pointerup="up" @pointercancel="up" @lostpointercapture="up">
    <path class="c-shape" d="M-4.5 14L-3.8-30C-12-33-12.5-43-6-47C-3-49-1-52 0-58C1-52 3-49 6-47C12.5-43 12-33 3.8-30L4.5 14Z"/><line v-if="live" class="c-hit" y1="4" y2="-54"/></g>
  <circle r="7" class="c-pin"/><circle r="2.4" class="c-pin2"/>
  <g v-if="names" class="c-names" aria-hidden="true"><g :transform="'translate('+tags.hour+')'"><rect x="-17" y="-8" width="34" height="16" rx="8" class="hour"/><text y=".5">hour</text></g><g :transform="'translate('+tags.minute+')'"><rect x="-21" y="-8" width="42" height="16" rx="8" class="minute"/><text y=".5">minute</text></g></g>
  </template></svg>`,
};
/** A clock with moving hands plus buttons, for anyone who cannot or would rather not drag. */
export const ClockSetter = {
  components: { ClockFace }, props: { t: Number, grain: { type: Number, default: 5 }, labels: Boolean, colors: Boolean, names: Boolean, halves: Boolean }, emits: ['update:t'],
  setup: (props, { emit }) => ({ by: n => emit('update:t', mod(props.t + n, HALF)) }),
  template: `<div class="setter"><clock-face live :t="t" :grain="grain" :labels="labels" :colors="colors" :names="names" :halves="halves" @update:t="$emit('update:t',$event)"/>
  <div class="nudge"><div role="group" aria-label="Hour hand"><button type="button" aria-label="Hour hand back 1 hour" @click="by(-60)">−</button><span>Hour</span><button type="button" aria-label="Hour hand forward 1 hour" @click="by(60)">+</button></div>
  <div role="group" aria-label="Minute hand"><button type="button" :aria-label="'Minute hand back '+grain+(grain>1?' minutes':' minute')" @click="by(-grain)">−</button><span>{{grain>1?grain+' min':'Minute'}}</span><button type="button" :aria-label="'Minute hand forward '+grain+(grain>1?' minutes':' minute')" @click="by(grain)">+</button></div></div></div>`,
};

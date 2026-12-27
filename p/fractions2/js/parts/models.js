// Movable models used by the lessons and by the cutting, joining and adding orders.
import { ref, reactive, computed, nextTick } from '../../../shared/vue.js';
import { Frac, Pieces, Stepper, Rich } from './bits.js';
import { animate } from '../../../shared/motion.js';
import { top, mixed, pieces, count, recut, cmp, lcm } from '../frac.js';
export const run = (n, d, atLeast = 1) => Array.from({ length: d * Math.max(atLeast, Math.ceil(n / d)) }, (_, i) => i < n);
const F = ([n, d]) => ({ n, d }), base = { Frac, Pieces, Stepper, Rich };

const Fair = { components: base, props: { d: Number }, setup(p) { const even = ref(false); return { even, cuts: computed(() => even.value ? Array(p.d).fill(2) : [5, 1, 1.6, 2.4]), on: Array(p.d).fill(true) }; },
  template: `<pieces :d="d" :on="on" :cuts="cuts" :label="even?'A bar in 4 equal pieces':'A bar in 4 pieces of different sizes'"/><div class="lb-row"><button type="button" class="btn" :aria-pressed="even" @click="even=!even">{{even?'Make the cuts uneven':'Make the cuts even'}}</button></div><p class="after" role="status">{{even?'Fair. Each friend gets one fourth.':'Not fair. These are 4 pieces, but they are not fourths.'}}</p>` };

const Explore = { components: base, props: { n: Number, d: Number, fixN: Boolean, fixD: Boolean, shape: String, max: { default: 0 }, words: String },
  setup(p) { const n = ref(p.n), d = ref(p.d), cap = computed(() => p.max ? Math.min(p.max, d.value * 4) : d.value); return { n, d, cap, on: computed(() => run(n.value, d.value)), setD(v) { d.value = v; if (n.value > cap.value) n.value = cap.value; }, top, mixed, count, pieces }; },
  template: `<pieces :d="d" :on="on" :shape="shape||'bar'"/><p class="readout"><frac :t="n+'/'+d"/><template v-if="n>=d"> <span>=</span> <frac :t="mixed({n,d})"/></template></p><div class="steppers"><stepper v-if="!fixN" v-model="n" :min="0" :max="cap" label="Top: pieces filled"/><stepper v-if="!fixD" :model-value="d" :min="2" :max="max?8:12" label="Bottom: pieces in one whole" @update:model-value="setD"/></div><p v-if="words==='pack'" class="soft">{{n}} ÷ {{d}} = {{Math.floor(n/d)}}<template v-if="n%d">, with {{n%d}} left over</template></p>` };

const Tap = { components: base, props: { d: Number, on: Array }, setup(p) { const on = reactive([...p.on]); return { mine: on, n: computed(() => on.filter(Boolean).length) }; }, created() { const s = new Set(this.on); for (let i = 0; i < this.d; i++) this.mine[i] = s.has(i); },
  template: `<pieces :d="d" :on="mine" live @toggle="mine[$event]=!mine[$event]"/><p class="readout"><frac :t="n+'/'+d"/></p>` };

/** Cuts every piece again. Before and after stay on screen together, so the change is clear without motion. */
export const Cutter = { components: base, props: { n: Number, d: Number, max: { default: 0 }, k: Number, disabled: Boolean, hit: Boolean, order: Boolean }, emits: ['update:k'],
  setup(p, { emit }) { const own = ref(1), k = computed(() => p.k ?? own.value), root = ref(null);
    return { root, now: k, a: computed(() => run(p.n, p.d)), b: computed(() => run(p.n * k.value, p.d * k.value)), most: computed(() => p.max || Math.min(6, Math.floor(24 / p.d))),
      async set(v) { p.k === undefined ? own.value = v : emit('update:k', v); await nextTick(); root.value?.querySelectorAll('.after-cut .pc').forEach((x, i) => { if (i % v) animate(x, [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0)' }], { duration: 380, delay: i % v * 40, fill: 'backwards', easing: 'ease-out' }); }); }, count, pieces }; },
  template: `<div ref="root" class="pair"><div><p class="tag">Before: <frac :t="n+'/'+d"/></p><pieces :d="d" :on="a"/></div><div class="after-cut"><p class="tag">After: <frac :t="n*now+'/'+d*now" :mark="hit?'bottom':''"/></p><pieces :d="d*now" :on="b" :group="now"/></div></div><div class="steppers"><stepper :model-value="now" :min="1" :max="most" :disabled="disabled" label="Cut each piece into" @update:model-value="set"/></div>` };

const Joiner = { components: base, props: { n: Number, d: Number }, setup(p) { const k = ref(1); return { k, on: computed(() => run(p.n, p.d)), after: computed(() => run(p.n / k.value, p.d / k.value)) }; },
  template: `<div class="pair"><div><p class="tag">Before: <frac :t="n+'/'+d"/></p><pieces :d="d" :on="on" :group="k"/></div><div><p class="tag">After: <frac :t="n/k+'/'+d/k"/></p><pieces :d="d/k" :on="after"/></div></div><div class="lb-row"><button type="button" class="btn" :aria-pressed="k===2" @click="k=k===2?1:2">{{k===2?'Cut them apart again':'Join in twos'}}</button></div>` };

export const Versus = { components: base, props: { a: Array, b: Array, half: Boolean, cut: Boolean, still: Boolean },
  setup(p) { const ka = ref(1), kb = ref(1), A = computed(() => recut(F(p.a), ka.value)), B = computed(() => recut(F(p.b), kb.value)); return { ka, kb, A, B, run, top, c: computed(() => cmp(A.value, B.value)), match: computed(() => A.value.d === B.value.d), pieces }; },
  template: `<div class="pair"><div><p class="tag"><frac :t="top(A)"/></p><pieces :d="A.d" :on="run(A.n,A.d)" :half="half" :group="ka"/></div><div><p class="tag"><frac :t="top(B)"/></p><pieces :d="B.d" :on="run(B.n,B.d)" :half="half" :group="kb"/></div></div><div v-if="cut" class="steppers"><stepper v-model="ka" :max="6" label="Cut each third into"/><stepper v-model="kb" :max="6" label="Cut each fourth into"/></div><p v-if="cut" class="after" role="status">{{match?'The pieces match. Count them.':'The pieces are different sizes.'}}</p>` };

const Pack = { components: base, props: { n: Number, d: Number, packed: Boolean },
  setup(p) { const done = ref(false), root = ref(null);
    return { root, done, run, mixed, top, async go() {
      const from = [...root.value.querySelectorAll('.from .on')].map(x => x.getBoundingClientRect()); done.value = !done.value; if (!done.value) return; await nextTick();
      root.value.querySelectorAll('.to .on').forEach((x, i) => { const r = x.getBoundingClientRect(), f = from[i]; if (f) animate(x, [{ transform: `translate(${f.left - r.left}px,${f.top - r.top}px)` }, { transform: 'none' }], { duration: 550, delay: i * 45, fill: 'backwards', easing: 'cubic-bezier(.3,.8,.3,1)' }); });
    } }; },
  template: `<div ref="root" class="pair"><div class="from"><p class="tag">Before: <frac :t="packed?mixed({n,d}):n+'/'+d"/></p><pieces v-if="packed" :d="d" :on="run(n,d)" plain/><loose v-else :n="n" :d="d"/></div><div v-if="done" class="to"><p class="tag">After: <frac :t="packed?n+'/'+d:mixed({n,d})"/></p><loose v-if="packed" :n="n" :d="d"/><pieces v-else :d="d" :on="run(n,d)"/></div></div><div class="lb-row"><button type="button" class="btn" @click="go">{{done?'Start again':packed?'Cut into pieces':'Pack into whole bars'}}</button></div>` };
/** Pieces that are not in a bar yet. */
export const Loose = { props: { n: Number, d: Number }, template: `<div class="loose" role="img" :aria-label="n+' loose pieces, each 1 over '+d" :style="{'--d':d}"><span v-for="i in n" :key="i" class="pc on"></span></div>` };
Pack.components = { ...base, Loose };

/** Two amounts whose pieces must match before they can be put together or taken away. */
export const JoinUp = { components: base, props: { a: Array, b: Array, op: String, work: Object, disabled: Boolean, mark: { default: () => ({}) } },
  setup(p) {
    const w = p.work ?? reactive({ ka: 1, kb: 1, joined: false }), root = ref(null), A = computed(() => recut(F(p.a), w.ka)), B = computed(() => recut(F(p.b), w.kb)), match = computed(() => A.value.d === B.value.d);
    const total = computed(() => p.op === '+' ? A.value.n + B.value.n : A.value.n), tones = computed(() => Array.from({ length: total.value }, (_, i) => p.op === '+' ? (i < A.value.n ? 'a' : 'b') : i >= A.value.n - B.value.n ? 'x' : 'a'));
    const cut = (k, v) => { w[k] = v; w.joined = false; };
    return { w, root, A, B, match, tones, total, cut, run, top, pieces, most: d => Math.min(12, Math.floor(24 / d)), label: computed(() => p.op === '+' ? `Together: ${total.value} pieces, each 1 over ${A.value.d}` : `${total.value} pieces with ${B.value.n} crossed out, each 1 over ${A.value.d}`),
      async join() { const from = [...root.value.querySelectorAll('.src .on')].map(x => x.getBoundingClientRect()); w.joined = true; await nextTick(); root.value.querySelectorAll('.sum .on').forEach((x, i) => { const f = from[i], r = x.getBoundingClientRect(); if (f && p.op === '+') animate(x, [{ transform: `translate(${f.left - r.left}px,${f.top - r.top}px)` }, { transform: 'none' }], { duration: 500, delay: i * 35, fill: 'backwards', easing: 'cubic-bezier(.3,.8,.3,1)' }); }); } };
  },
  template: `<div ref="root" class="joinup"><div class="pair"><div class="src"><p class="tag"><frac :t="top({n:a[0],d:a[1]})"/><template v-if="w.ka>1"> = <frac :t="top(A)"/></template></p><pieces :d="A.d" :on="run(A.n,A.d)" :group="w.ka"/><stepper :model-value="w.ka" :max="most(a[1])" :disabled="disabled" :hit="mark.cuts" label="Cut each piece into" @update:model-value="cut('ka',$event)"/></div><div class="src" :class="{away:op==='-'}"><p class="tag"><b>{{op==='-'?'Take away':'Add'}}</b> <frac :t="top({n:b[0],d:b[1]})"/><template v-if="w.kb>1"> = <frac :t="top(B)"/></template></p><pieces :d="B.d" :on="run(B.n,B.d)" :tones="op==='+'?run(B.n,B.d).map(()=>'b'):null" :group="w.kb"/><stepper :model-value="w.kb" :max="most(b[1])" :disabled="disabled" :hit="mark.cuts" label="Cut each piece into" @update:model-value="cut('kb',$event)"/></div></div>
    <div class="sum" :class="{hit:mark.result}"><p v-if="!match" class="soft" role="status">These pieces are different sizes ({{pieces(A.d)}} and {{pieces(B.d)}}), so they cannot be counted together yet.</p><button v-else-if="!w.joined" type="button" class="btn" :disabled="disabled" @click="join">{{op==='-'?'Take them away':'Put them together'}}</button><template v-else><p class="tag">{{op==='-'?'What is left':'All together'}} ({{pieces(A.d)}})</p><pieces :d="A.d" :on="run(total,A.d)" :tones="tones" :label="label"/></template></div></div>` };

export const MODELS = { fair: Fair, explore: Explore, tap: Tap, cutter: Cutter, joiner: Joiner, versus: Versus, pack: Pack, joinup: JoinUp };

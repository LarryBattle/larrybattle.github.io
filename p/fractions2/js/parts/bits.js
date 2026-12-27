// Small pieces used on every page: drawn fractions, bars and tarts, the answer box and the +/- control.
import { h, ref, computed, nextTick } from '../../../shared/vue.js';
import { spoken, parse, count } from '../frac.js';

/** One fraction, drawn stacked. Screen readers hear "2 and 1 third". */
export const Frac = {
  props: { t: String, mark: String, hide: String },
  render() {
    const m = /^(?:(\d+) )?(\d+)\/(\d+)$/.exec(this.t ?? ''); if (!m) return h('span', { class: 'num' }, this.t);
    const cell = (v, k) => h('span', { class: [k, this.mark === k && 'marked', this.hide === k && 'gap'] }, this.hide === k ? '?' : v);
    return h('span', { class: 'frac' }, [h('span', { class: 'lb-sr' }, this.hide ? `${this.hide === 'top' ? 'missing number' : m[2]} over ${this.hide === 'bottom' ? 'missing number' : m[3]}` : spoken(this.t)), h('span', { class: 'frac-in', 'aria-hidden': 'true' }, [m[1] && h('span', { class: 'whole' }, m[1]), h('span', { class: 'stack' }, [cell(m[2], 'top'), cell(m[3], 'bottom')])])]);
  },
};
/** Text in which {7/3} is drawn as a fraction. The text is always shown as text, never as HTML. */
export const Rich = { props: { t: String }, render() { return h('span', String(this.t ?? '').split(/\{([^{}]{1,12})\}/).map((x, i) => i % 2 ? h(Frac, { t: x }) : x)); } };

const at = (deg, r) => { const a = (deg - 90) * Math.PI / 180; return `${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`; };
export const wedge = (i, d, r = 50) => `M0 0L${at(i * 360 / d, r)}A${r} ${r} 0 ${d < 2 ? 1 : 0} 1 ${at((i + 1) * 360 / d, r)}Z`;
/**
 * Bars or tarts. on is a list of true/false, one for each piece; its length is a multiple of d.
 * live makes the pieces buttons: Tab reaches the set, arrow keys move, Space fills or empties.
 */
export const Pieces = {
  props: { d: Number, on: Array, shape: { default: 'bar' }, live: Boolean, mark: { default: () => ({}) }, tones: Array, group: { default: 1 }, cuts: Array, half: Boolean, plain: Boolean, label: String, fillAll: Boolean },
  emits: ['toggle', 'fill'],
  setup(props, { emit }) {
    const root = ref(null), here = ref(0), wholes = computed(() => Array.from({ length: Math.max(1, Math.ceil(props.on.length / props.d)) }, (_, i) => i));
    const thing = computed(() => props.shape === 'round' ? 'tart' : 'bar');
    const label = computed(() => { if (props.label) return props.label; const n = props.on.filter(Boolean).length, w = wholes.value.length; return `${w} ${thing.value}${w > 1 ? 's' : ''}${w > 1 ? ', each' : ''} cut into ${props.d} equal ${props.d === 1 ? 'piece' : 'pieces'}. ${n} filled.`; });
    async function key(e, i) {
      const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: props.shape === 'round' ? 1 : props.d, ArrowUp: props.shape === 'round' ? -1 : -props.d }[e.key], to = e.key === 'Home' ? 0 : e.key === 'End' ? props.on.length - 1 : step ? i + step : -1;
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) emit('toggle', i); return; }
      if (!step && e.key !== 'Home' && e.key !== 'End') return; e.preventDefault(); if (to < 0 || to >= props.on.length) return;
      here.value = to; await nextTick(); root.value.querySelector(`[data-i="${to}"]`)?.focus();
    }
    const tab = i => Math.min(here.value, props.on.length - 1) === i ? 0 : -1;
    const cls = i => ['pc', { on: props.on[i], hit: props.mark.piece === i || (props.mark.filled && props.on[i]) || (props.mark.rest && props.on[i] && i >= Math.floor(props.on.filter(Boolean).length / props.d) * props.d), seam: props.group > 1 && i % props.d && i % props.group === 0 }, props.on[i] && props.tones?.[i] ? 'tone-' + props.tones[i] : ''];
    const name = i => `Piece ${i % props.d + 1} of ${props.d}${wholes.value.length > 1 ? `, ${thing.value} ${Math.floor(i / props.d) + 1}` : ''}`;
    const isFull = w => props.on.slice(w * props.d, (w + 1) * props.d).every(Boolean);
    return { root, here, wholes, thing, label, key, tab, cls, name, wedge, isFull, tap: i => { here.value = i; emit('toggle', i); }, emit };
  },
  template: `<div ref="root" class="wholes" :class="[shape==='round'&&'round',{live}]" :role="live?'group':'img'" :aria-label="live?'Pieces. Use arrow keys to move and Space to fill.':label">
    <div v-for="w in wholes" :key="w" class="one" :class="{hit:mark.bar===w}">
      <div v-if="shape!=='round'" class="bar" :class="{plain}">
        <component :is="live?'button':'span'" v-for="j in d" :key="d+'-'+j" :type="live?'button':null" :data-i="w*d+j-1" :class="cls(w*d+j-1)" :style="{flexGrow:cuts?cuts[j-1]:1}" :tabindex="live?tab(w*d+j-1):null" :aria-pressed="live?on[w*d+j-1]:null" :aria-label="live?name(w*d+j-1):null" @click="live&&tap(w*d+j-1)" @keydown="live&&key($event,w*d+j-1)"></component>
        <i v-if="half" class="half" aria-hidden="true"></i>
      </div>
      <svg v-else viewBox="-58 -58 116 116" class="tart"><circle r="56" class="crust"/>
        <g v-for="j in d" :key="d+'-'+j" :data-i="w*d+j-1" :class="cls(w*d+j-1)" :tabindex="live?tab(w*d+j-1):null" :role="live?'button':null" :aria-pressed="live?on[w*d+j-1]:null" :aria-label="live?name(w*d+j-1):null" @click="live&&tap(w*d+j-1)" @keydown="live&&key($event,w*d+j-1)">
          <circle v-if="d===1" r="50" class="cut"/><path v-else :d="wedge(j-1,d)" class="cut"/>
          <circle v-if="on[w*d+j-1]" class="berry" :r="d>8?4:6" :cx="33*Math.sin((j-.5)*6.28318/d)" :cy="-33*Math.cos((j-.5)*6.28318/d)"/>
        </g></svg>
      <button v-if="live&&fillAll" type="button" class="all" @click="emit('fill',w,!isFull(w))">{{isFull(w)?'Empty':'Fill'}}<span class="lb-sr"> all of {{thing}} {{w+1}}</span></button>
    </div></div>`,
};
export const Stepper = {
  props: { modelValue: Number, min: { default: 1 }, max: { default: 12 }, label: String, disabled: Boolean, hit: Boolean, show: String }, emits: ['update:modelValue'],
  template: `<div class="stepper" :class="{hit}" role="group" :aria-label="label"><span class="step-name">{{label}}</span><button type="button" :disabled="disabled||modelValue<=min" :aria-label="label+': less'" @click="$emit('update:modelValue',modelValue-1)">−</button><output>{{show??modelValue}}</output><button type="button" :disabled="disabled||modelValue>=max" :aria-label="label+': more'" @click="$emit('update:modelValue',modelValue+1)">+</button></div>`,
};
const touch = matchMedia('(pointer:coarse)').matches;
/** Answer box. Understands 7/3, 2 1/3 and 14/6. pad shows keys, because phone number pads have no slash. */
export const FracField = {
  components: { Frac }, props: { modelValue: String, label: String, pad: Boolean, integer: Boolean, disabled: Boolean, bad: Boolean, describedby: String }, emits: ['update:modelValue', 'enter'],
  setup(props, { emit }) {
    const box = ref(null), put = v => emit('update:modelValue', v.slice(0, 14));
    return {
      box, touch, put, drawn: computed(() => { const t = String(props.modelValue ?? '').trim().replace(/\s*\/\s*/, '/').replace(/\s+/g, ' '); return parse(t).error ? '' : t; }),
      press(k) { const v = String(props.modelValue ?? ''); put(k === 'back' ? v.trimEnd().slice(0, -1) : k === ' ' ? (v && !v.endsWith(' ') ? v + ' ' : v) : v + k); },
    };
  },
  template: `<div class="field" :class="{bad}"><label><span>{{label}}</span><span class="field-row"><input ref="box" type="text" :value="modelValue" :disabled="disabled" :inputmode="pad&&touch?'none':integer?'numeric':'text'" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="14" :placeholder="integer?'?':''" :aria-invalid="bad||null" :aria-describedby="describedby" @input="put($event.target.value)" @keydown.enter.prevent="$emit('enter')"><span v-if="!integer" class="drawn" aria-hidden="true"><frac v-if="drawn" :t="drawn"/><span v-else class="soft">?</span></span></span></label>
    <div v-if="pad&&!disabled" class="pad" :class="{integer}" role="group" aria-label="Number keys"><button v-for="k in ['1','2','3','4','5','6','7','8','9','0']" :key="k" type="button" :disabled="disabled" @click="press(k)">{{k}}</button><button v-if="!integer" type="button" :disabled="disabled" aria-label="Slash, between top and bottom" @click="press('/')">/</button><button v-if="!integer" type="button" class="wide" :disabled="disabled" @click="press(' ')">space</button><button type="button" :disabled="disabled" aria-label="Delete last" @click="press('back')"><svg viewBox="0 0 24 18" width="22" aria-hidden="true"><path d="M8 1h15v16H8L1 9z M12 6l6 6 M18 6l-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg></button></div></div>`,
};

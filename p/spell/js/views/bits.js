// Small shared pieces: a word drawn letter by letter, and the writing pad.
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from '../../../shared/vue.js';

/** A word with its missed letters marked by a gold block and a thick underline. */
export const Letters = {
  props: { insertions: { type: Array, default: () => [] }, word: String, missed: { type: Array, default: () => [] }, rise: Boolean, note: { type: String, default: 'Tricky' } },
  setup: p => ({ chars: computed(() => [...p.word]), label: computed(() => { const c = [...p.word], m = p.missed.filter(i => c[i]); return p.word + (m.length ? `. ${p.note} letters: ${m.map(i => c[i]).join(', ')}` : ''); }) }),
  template: `<span class="letters" :class="{rise}"><span class="lb-sr">{{label}}</span><span aria-hidden="true"><i v-for="(ch,i) in chars" :key="i" :class="{hot:missed.includes(i),inserted:insertions.includes(i)}" :style="{'--i':i}">{{ch===' '?'\u00a0':ch}}</i></span></span>`,
};
/** Strokes are lists of whole numbers on a 1000-wide page, so they survive refresh and resizing. */
export const Pad = {
  props: { modelValue: { type: Array, default: () => [] }, readonly: Boolean, label: String }, emits: ['update:modelValue'],
  setup(p, { emit }) {
    const cv = ref(null); let line = null, seen;
    const draw = () => {
      const c = cv.value; if (!c) return; const w = c.clientWidth, h = c.clientHeight, k = Math.min(3, devicePixelRatio || 1), g = c.getContext('2d'); if (!w) return;
      c.width = w * k; c.height = h * k; g.scale(k, k); const s = w / 1000; g.lineCap = g.lineJoin = 'round';
      const rule = (y, dash, color) => { g.setLineDash(dash); g.strokeStyle = color; g.lineWidth = 1.5; g.beginPath(); g.moveTo(10, y); g.lineTo(w - 10, y); g.stroke(); };
      rule(h * .25, [], '#cdbfe6'); rule(h * .5, [8, 7], '#cdbfe6'); rule(h * .75, [], '#e8568f');
      g.setLineDash([]); g.strokeStyle = '#2a1747'; g.lineWidth = Math.max(3, 7 * s);
      for (const q of line ? [...p.modelValue, line] : p.modelValue) { g.beginPath(); g.moveTo(q[0] * s, q[1] * s); if (q.length === 2) g.lineTo(q[0] * s + .1, q[1] * s); for (let i = 2; i < q.length; i += 2) g.lineTo(q[i] * s, q[i + 1] * s); g.stroke(); }
    };
    const at = e => { const r = cv.value.getBoundingClientRect(), s = 1000 / r.width; return [Math.round((e.clientX - r.left) * s), Math.round((e.clientY - r.top) * s)]; };
    const down = e => { if (p.readonly || line || e.button) return; e.preventDefault(); cv.value.setPointerCapture(e.pointerId); line = at(e); draw(); };
    const move = e => { if (!line) return; for (const x of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const [a, b] = at(x), n = line.length; if (Math.hypot(a - line[n - 2], b - line[n - 1]) > 5 && n < 1200) line.push(a, b); } draw(); };
    const up = () => { if (!line) return; const l = line; line = null; if (p.modelValue.length < 120) emit('update:modelValue', [...p.modelValue, l]); else draw(); };
    onMounted(() => { draw(); seen = new ResizeObserver(draw); seen.observe(cv.value); }); onBeforeUnmount(() => seen?.disconnect()); watch(() => p.modelValue, () => nextTick(draw), { deep: true });
    return { cv, down, move, up, back: () => emit('update:modelValue', p.modelValue.slice(0, -1)), wipe: () => emit('update:modelValue', []) };
  },
  template: `<div class="pad"><canvas ref="cv" role="img" :aria-label="label||'Writing area'" :class="{ro:readonly}" @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="up"></canvas><div v-if="!readonly" class="lb-row"><button type="button" :disabled="!modelValue.length" @click="back">Undo last stroke</button><button type="button" :disabled="!modelValue.length" @click="wipe">Clear</button></div></div>`,
};

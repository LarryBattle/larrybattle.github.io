// A free workspace for explaining. Large and simple, so it can be put on a classroom screen.
import { computed, ref, nextTick, onMounted, onUnmounted } from '../../../shared/vue.js';
import { data } from '../state.js';
import { Pieces, Frac, Stepper } from '../parts/bits.js';
import { say } from '../../../shared/ui.js';
import { mixed } from '../frac.js';
export const Board = {
  components: { Pieces, Frac, Stepper },
  setup() {
    const b = data.board, root = ref(null), line = ref(null), W = ref(1000), big = ref(false), n = x => x.on.filter(Boolean).length, letter = i => 'ABCDEFGH'[i];
    async function add(shape) { if (b.items.length > 7) return say('Eight is the most the board can hold.'); b.items.push({ id: Math.max(0, ...b.items.map(x => x.id)) + 1, shape, d: 4, on: [true, false, false, false] }); await nextTick(); root.value.querySelector('.item:last-child')?.scrollIntoView({ block: 'nearest' }); }
    const recut = (x, d) => { const k = n(x), w = x.on.length / x.d; x.d = d; x.on = Array.from({ length: d * w }, (_, i) => i < k); };
    const split = (x, k) => { x.on = x.on.flatMap(v => Array(k).fill(v)); x.d *= k; }, canJoin = x => x.d % 2 === 0 && x.d > 1 && x.on.every((v, i) => i % 2 ? true : v === x.on[i + 1]);
    const join = x => { x.on = x.on.filter((_, i) => i % 2 === 0); x.d /= 2; }, whole = (x, v) => { x.on = v > x.on.length / x.d ? [...x.on, ...Array(x.d).fill(false)] : x.on.slice(0, x.d * v); };
    const drop = i => { const [x] = b.items.splice(i, 1); say('Removed.', () => b.items.splice(Math.min(i, b.items.length), 0, x)); };
    const clear = () => { const old = [...b.items]; b.items.splice(0); say('Board cleared.', () => b.items.splice(0, b.items.length, ...old)); };
    const marks = computed(() => { const rows = []; return b.items.map((x, i) => { const v = n(x) / x.d, over = v > b.line, px = 30 + Math.min(v, b.line) / b.line * (W.value - 60); let r = 0; while (rows[r]?.some(q => Math.abs(q - px) < 44)) r++; (rows[r] ??= []).push(px); return { i, px, r, over, t: `${n(x)}/${x.d}` }; }); });
    const ticks = computed(() => Array.from({ length: b.line * b.ticks + 1 }, (_, i) => ({ i, x: 30 + i / (b.line * b.ticks) * (W.value - 60), whole: i % b.ticks === 0 })));
    const full = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => say('This browser cannot fill the screen.'));
    // Draw the line at its real width, so letters stay readable on a phone.
    const size = new ResizeObserver(e => { const w = Math.max(240, Math.round(e[0].contentRect.width)); requestAnimationFrame(() => { W.value = w; }); }), screen = () => { big.value = !!document.fullscreenElement; document.body.classList.toggle('big', big.value); };
    onMounted(() => { size.observe(line.value); document.addEventListener('fullscreenchange', screen); }); onUnmounted(() => { size.disconnect(); document.removeEventListener('fullscreenchange', screen); document.body.classList.remove('big'); if (document.fullscreenElement) document.exitFullscreen(); });
    return { b, root, line, W, big, n, letter, add, recut, split, canJoin, join, whole, drop, clear, marks, ticks, full, mixed, canFull: !!document.documentElement.requestFullscreen, high: computed(() => 78 + Math.max(0, ...marks.value.map(m => m.r)) * 34) };
  },
  template: `<div ref="root" class="view board"><div class="board-top"><div><h2 class="view-h" tabindex="-1">Fraction board</h2><p class="lead">Tap pieces to fill them. Every amount is also marked on the number line.</p></div><div class="lb-row"><button type="button" class="btn" @click="add('bar')">Add a bar</button><button type="button" class="btn" @click="add('round')">Add a circle</button><label class="check"><input v-model="b.labels" type="checkbox"> Show numbers</label><button v-if="canFull" type="button" class="btn" @click="full">{{big?'Leave full screen':'Full screen'}}</button><button v-if="b.items.length" type="button" class="link" @click="clear">Clear</button></div></div>
    <figure class="line"><div ref="line"><svg :viewBox="'0 0 '+W+' '+(high+58)" role="img" :aria-label="'Number line from 0 to '+b.line+'. '+marks.map(m=>letter(m.i)+(b.labels?' at '+m.t:'')).join(', ')"><path :d="'M30 '+high+'H'+(W-30)" class="axis"/><g v-for="t in ticks" :key="t.i"><path :d="'M'+t.x+' '+(high-(t.whole?16:9))+'v'+(t.whole?32:18)" class="axis" :class="{thin:!t.whole}"/><text v-if="t.whole" :x="t.x" :y="high+44">{{t.i/b.ticks}}</text></g><path v-for="m in marks" :key="'s'+m.i" :d="'M'+m.px+' '+(high-m.r*34-26)+'V'+high" class="stem"/><g v-for="m in marks" :key="m.i"><circle :cx="m.px" :cy="high-m.r*34-38" r="17" class="pin"/><text :x="m.px" :y="high-m.r*34-31" class="pin-t">{{letter(m.i)}}</text><text v-if="m.over" :x="m.px-30" :y="high-m.r*34-31">→</text></g></svg></div>
      <figcaption class="steppers"><stepper v-model="b.line" :min="1" :max="3" label="Line goes up to"/><stepper v-model="b.ticks" :min="1" :max="24" label="Marks in each whole"/></figcaption></figure>
    <p v-if="!b.items.length" class="soft">The board is empty. Add a bar or a circle to begin.</p>
    <ul class="items"><li v-for="(x,i) in b.items" :key="x.id" class="item"><div class="item-h"><b class="pin-b">{{letter(i)}}</b><p v-if="b.labels" class="readout"><frac :t="n(x)+'/'+x.d"/><template v-if="n(x)>=x.d&&x.d>1"> = <frac :t="mixed({n:n(x),d:x.d})"/></template></p><button type="button" class="link" :aria-label="'Remove '+letter(i)" @click="drop(i)">Remove</button></div>
      <pieces :d="x.d" :on="x.on" :shape="x.shape" live @toggle="x.on[$event]=!x.on[$event]"/>
      <div class="steppers"><stepper :model-value="x.d" :min="1" :max="24" label="Pieces" @update:model-value="recut(x,$event)"/><stepper :model-value="x.on.length/x.d" :min="1" :max="3" label="Wholes" @update:model-value="whole(x,$event)"/></div><div class="lb-row"><button type="button" class="btn" :disabled="x.d*2>24" @click="split(x,2)">Cut each in 2</button><button type="button" class="btn" :disabled="x.d*3>24" @click="split(x,3)">Cut each in 3</button><button type="button" class="btn" :disabled="!canJoin(x)" @click="join(x)">Join in twos</button></div></li></ul></div>`,
};

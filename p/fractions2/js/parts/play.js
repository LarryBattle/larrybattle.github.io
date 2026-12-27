// One set of orders at the counter: ticket, tray, hints and the answer. Used for daily, practice, shared and lesson orders.
import { ref, computed, nextTick, watch } from '../../../shared/vue.js';
import { Rich, Frac, Pieces, FracField } from './bits.js';
import { Cutter, JoinUp, Loose, run } from './models.js';
import { Charlie } from './art.js';
import { ticket, choices, check, answer, solved, WHO, rightPick, target } from '../orders.js';
import { serve, askHint, finish, next } from '../state.js';
import { top, mixed, recut } from '../frac.js';
import { animate, burst } from '../../../shared/motion.js';

export const Play = {
  components: { Rich, Frac, Pieces, FracField, Cutter, JoinUp, Loose, Charlie },
  props: { set: Object, small: Boolean }, emits: ['how', 'next', 'send'],
  setup(props, { emit }) {
    const s = computed(() => props.set), o = computed(() => s.value.orders[s.value.i]), w = computed(() => s.value.work);
    const head = ref(null), nextBtn = ref(null), tray = ref(null), reply = ref(null), mark = ref({});
    // After a refresh, a finished order still shows its result.
    const restore = () => { mark.value = {}; reply.value = !s.value.solved ? null : s.value.shown ? { status: 'shown', text: answer(o.value) } : check(o.value, w.value); };
    watch(() => [props.set, s.value.i], restore, { immediate: true });
    watch(() => JSON.stringify(w.value), () => { if (!s.value.solved && reply.value?.status !== 'hint') reply.value = null; if (o.value?.type === 'build') mark.value = {}; });
    const mood = computed(() => reply.value?.status === 'right' ? 'cheer' : reply.value ? 'think' : 'happy');
    async function send() {
      if (s.value.solved) return go(); mark.value = {}; const r = serve(s.value); reply.value = r;
      if (r.status === 'right') { await nextTick(); nextBtn.value?.focus({ preventScroll: false }); burst(nextBtn.value, { colors: ['#f8dc92', '#fff', '#f1b5b0'], count: 10 }); }
      else if (r.status === 'wrong') animate(tray.value, [{ transform: 'none' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], 260);
    }
    function help() { const h = askHint(s.value); nextTick(() => { reply.value = { status: 'hint', text: h.text }; mark.value = h.mark ?? {}; }); }
    async function show() { Object.assign(w.value, solved(o.value)); finish(s.value, 'shown'); mark.value = {}; await nextTick(); reply.value = { status: 'shown', text: answer(o.value) }; nextBtn.value?.focus(); }
    async function go() { emit('next'); next(s.value); await nextTick(); head.value?.focus(); }
    const flip = i => { w.value.on[i] = !w.value.on[i]; }, fill = (b, v) => { for (let i = 0; i < o.value.a.d; i++) w.value.on[b * o.value.a.d + i] = v; };
    const bars = computed(() => w.value.on ? w.value.on.length / o.value.a.d : 0), n = computed(() => w.value.on?.filter(Boolean).length ?? 0);
    const addBar = () => { w.value.on.push(...Array(o.value.a.d).fill(false)); }, dropBar = () => { w.value.on.splice(-o.value.a.d); };
    const arr = f => [f.n, f.d], seen = computed(() => s.value.solved || s.value.hints > 1), helped = computed(() => s.value.solved || s.value.hints > 0);
    return { s, o, w, head, nextBtn, tray, reply, mark, mood, tk: computed(() => ticket(o.value)), opts: computed(() => choices(o.value)), send, help, show, go, flip, fill, bars, n, addBar, dropBar, arr, seen, helped, top, mixed, run, WHO, rightPick, target, recut, emit };
  },
  template: `<section class="play" :class="{small}" :aria-label="small?'Try it':'Order'">
  <div class="left">
    <article class="ticket"><p v-if="!small" class="who"><span>Order {{s.i+1}} of {{s.orders.length}}</span><span>for {{WHO[o.who]}}</span></p>
      <component :is="small?'h4':'h3'" ref="head" tabindex="-1"><rich :t="tk.title"/></component>
      <ol v-if="!small&&s.orders.length>1" class="dots" aria-hidden="true"><li v-for="(x,i) in s.orders" :key="i" :class="[s.marks[i],{now:i===s.i}]"></li></ol></article>
    <div class="talk"><charlie v-if="!small" :mood="mood"/><p class="bubble">{{tk.how}}</p></div>
  </div>
  <div ref="tray" class="tray" :class="{solved:s.solved}">
    <template v-if="o.type==='build'">
      <pieces :d="o.a.d" :on="w.on" :shape="o.shape" :live="!s.solved" :mark="mark" :fill-all="bars>1||o.a.n>o.a.d" @toggle="flip" @fill="fill"/>
      <p class="readout"><span>On the tray:</span> <frac :t="n+'/'+o.a.d"/><template v-if="n>=o.a.d"> <span>=</span> <frac :t="mixed({n,d:o.a.d})"/></template></p>
      <div v-if="!s.solved&&(o.a.n>o.a.d||bars>1)" class="lb-row"><button type="button" class="btn" :class="{hit:mark.addBar}" :disabled="bars>=5" @click="addBar">Add another</button><button v-if="bars>1" type="button" class="btn" @click="dropBar">Take one off</button></div>
    </template>
    <template v-else-if="o.type==='name'">
      <pieces :d="o.a.d" :on="run(o.a.n,o.a.d)" :shape="o.shape" :mark="mark"/>
      <frac-field v-model="w.text" label="Amount filled" pad :disabled="s.solved" :bad="reply?.status==='wrong'" describedby="reply" @enter="send"/>
    </template>
    <template v-else-if="o.type==='cut'"><cutter :n="o.a.n" :d="o.a.d" v-model:k="w.k" :max="Math.min(12,Math.floor(24/o.a.d))" :disabled="s.solved" :hit="mark.bottom"/></template>
    <template v-else-if="o.type==='fill'">
      <p class="sumline"><frac :t="top(o.a)" :mark="mark.row"/> <span>=</span> <frac :t="top(o.b)" :hide="s.solved?null:o.hide" :mark="mark.row"/></p>
      <div class="pair"><pieces :d="o.a.d" :on="run(o.a.n,o.a.d)"/><pieces v-if="helped" :d="o.b.d" :on="run(s.solved?o.b.n:0,o.b.d)" :label="s.solved?null:'The same bar cut into '+o.b.d+' pieces, not filled yet'"/></div>
      <frac-field v-model="w.text" label="Missing number" pad integer :disabled="s.solved" :bad="reply?.status==='wrong'" describedby="reply" @enter="send"/>
    </template>
    <template v-else-if="o.type==='idea'||o.type==='compare'">
      <p v-if="o.type==='compare'" class="sumline"><frac :t="top(o.a)" :mark="mark.row"/> <span class="soft">or</span> <frac :t="top(o.b)" :mark="mark.row"/></p>
      <div v-if="o.type==='compare'&&seen" class="pair"><div><p class="tag"><frac :t="top(o.a)"/></p><pieces :d="o.a.d" :on="run(o.a.n,o.a.d)"/></div><div><p class="tag"><frac :t="top(o.b)"/></p><pieces :d="o.b.d" :on="run(o.b.n,o.b.d)"/></div></div>
      <fieldset class="opts"><legend class="lb-sr">Your answer</legend><label v-for="c in opts" :key="c.id" class="opt" :class="{good:s.solved&&c.id===rightPick(o)}"><input v-model="w.pick" type="radio" :name="small?'pick-small':'pick'" :value="c.id" :disabled="s.solved"><rich v-if="c.text" :t="c.text"/><pieces v-else :d="c.cuts.length" :cuts="c.cuts" :on="run(c.on,c.cuts.length)" :label="c.id==='swap'?c.cuts.length+' pieces of different sizes, '+c.on+' filled':c.cuts.length+' equal pieces, '+c.on+' filled'"/></label></fieldset>
    </template>
    <template v-else-if="o.type==='convert'">
      <p class="sumline"><frac :t="o.to==='mixed'?top(o.a):mixed(o.a)"/> <span>=</span> <span class="soft">?</span></p>
      <loose v-if="o.to==='mixed'&&!helped" :n="o.a.n" :d="o.a.d"/><pieces v-else :d="o.a.d" :on="run(o.a.n,o.a.d)" :plain="!helped" :mark="mark"/>
      <frac-field v-model="w.text" :label="o.to==='mixed'?'Whole number, space, then the part':'Top, slash, bottom'" pad :disabled="s.solved" :bad="reply?.status==='wrong'" describedby="reply" @enter="send"/>
    </template>
    <template v-else><join-up :key="s.i" :a="arr(o.a)" :b="arr(o.b)" :op="o.op" :work="w" :disabled="s.solved" :mark="mark"/>
      <frac-field v-model="w.text" label="Answer" pad :disabled="s.solved" :bad="reply?.status==='wrong'" describedby="reply" @enter="send"/></template>
    <div id="reply" class="reply" role="status" :data-kind="reply?.status"><template v-if="reply"><b v-if="reply.status!=='shown'">{{ {right:'That is right.',wrong:'Not yet.',again:'Nearly.',hint:'Hint '+s.hints+' of 2'}[reply.status] }}</b> <rich :t="reply.text"/><p v-if="reply.same?.length>1" class="same"><span class="lb-sr">All the same amount: </span><template v-for="(x,i) in reply.same" :key="x"><span v-if="i"> = </span><frac :t="x"/></template></p></template></div>
    <div class="acts"><template v-if="!s.solved"><button type="button" class="go" @click="send">Serve it</button><button v-if="s.hints<2" type="button" class="btn" @click="help">{{s.hints?'Show one step':'Hint'}}</button><button v-else type="button" class="btn" @click="show">Show the answer</button></template>
      <button v-else ref="nextBtn" type="button" class="go" @click="go">{{small?'Finish':s.i+1<s.orders.length?'Next order':'Finish'}}</button>
      <button v-if="!small" type="button" class="link" @click="emit('how',o.skill)">How does this work?</button><button v-if="!small&&s.solved" type="button" class="link" @click="emit('send',o)">Send this order to a friend</button></div>
  </div></section>`,
};

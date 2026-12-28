// The counter: a pile of money that can count itself, and a tray to pay from.
import { ref, computed, watch, nextTick, onBeforeUnmount } from '../../shared/vue.js';
import { MoneyPiece } from './art.js';
import { SETS, piece, value, sum, money, spoken, bigFirst, ordered, low } from './money.js';
import { data, MAX_PLACED } from './state.js';
import { animate, reduced } from '../../shared/motion.js';
import { speak, hush, voices } from '../../shared/speech.js';
import { say } from '../../shared/ui.js';

export const voice = ref(false); voices('en-US').then(v => { voice.value = v.length > 0; });
const talk = text => voice.value && data.settings.voice ? Promise.race([speak(text, { rate: 1.1 }), wait(2600)]) : Promise.resolve();
const wait = ms => new Promise(r => setTimeout(r, ms));
export const quiet = hush;

/** Shows money. Raise `run` to count it aloud: pieces slide into groups while the total grows. */
export const Pile = {
  components: { MoneyPiece },
  props: { set: String, items: Array, edit: Boolean, run: Number, start: { type: Number, default: 0 }, up: Boolean, flip: Boolean, mixed: Boolean, label: String }, emits: ['remove', 'counted'],
  setup(props, { emit }) {
    const box = ref(null), step = ref(-1), moves = ref({}); let turn = 0;
    const groups = computed(() => {
      const list = props.items.map((id, i) => ({ id, i })).sort((a, b) => bigFirst(props.set)(a.id, b.id) || a.i - b.i); if (props.up) list.reverse();
      let total = props.start; const out = []; list.forEach((x, n) => { total += value(props.set, x.id); const g = out.at(-1), y = { ...x, n, total }; if (g && g[0].id === x.id) g.push(y); else out.push([y]); }); return out;
    });
    const script = computed(() => (props.start ? `Start at ${money(props.set, props.start)}. ` : '') + groups.value.flat().map(x => money(props.set, x.total)).join(', ') + '.');
    const place = () => Object.fromEntries([...box.value?.querySelectorAll('[data-i]') ?? []].map(e => { const r = e.getBoundingClientRect(); return [e.dataset.i, [r.left, r.top]]; }));
    async function go() {
      const mine = ++turn, was = place(), all = groups.value.flat(); hush(); step.value = -1; moves.value = {}; await nextTick(); if (mine !== turn) return;
      if (reduced()) { step.value = all.length; emit('counted'); if (props.start) await talk(spoken(props.set, props.start)); for (const x of all) { if (mine !== turn) return; await talk(spoken(props.set, x.total)); } return; }
      const is = place(); if (!props.start) moves.value = Object.fromEntries(all.map(({ i }) => [i, was[i] && is[i] ? [was[i][0] - is[i][0], was[i][1] - is[i][1]] : [0, 0]]));
      if (props.start) await Promise.all([talk(spoken(props.set, props.start)), wait(500)]);
      for (const x of all) {
        await wait(120); if (mine !== turn || !box.value) return; const [dx, dy] = moves.value[x.i] ?? [0, 0]; step.value = x.n; await nextTick();
        animate(box.value?.querySelector(`[data-i="${x.i}"]`), [{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], 380);
        await Promise.all([talk(spoken(props.set, x.total)), wait(all.length > 7 ? 480 : 640)]);
      }
      if (mine === turn) { step.value = all.length; emit('counted'); }
    }
    watch(() => props.run, (n, old) => { if (n) go(); else if (old) { turn++; hush(); } }, { flush: 'pre' });
    if (props.run) nextTick(() => { step.value = 999; }); // Already counted before a refresh.
    onBeforeUnmount(() => { turn++; hush(); });
    const back = i => props.mixed && (i * 7 + 3) % 5 < 2 ? !props.flip : props.flip;
    const move = x => x.n > step.value && moves.value[x.i] ? { transform: `translate(${moves.value[x.i][0]}px,${moves.value[x.i][1]}px)` } : null;
    return { box, step, groups, script, back, move, money, piece, data, SETS };
  },
  template: `<div ref="box" class="pile" :class="{counting:run}">
    <template v-if="run"><p class="lb-sr" role="status">{{script}}</p><span v-if="start" class="from">Price<b>{{money(set,start)}}</b></span>
      <ul v-for="g in groups" :key="g[0].id" class="group" :aria-label="piece(set,g[0].id).many"><li v-for="x in g" :key="x.i" :data-i="x.i" :class="{on:x.n<=step,now:x.n===step,wait:start&&x.n>step}" :style="move(x)"><money-piece :set="set" :id="x.id" :back="back(x.i)"/><span class="tag" :class="{off:x.n>step}"><span class="lb-sr">{{piece(set,x.id).name}}, total </span>{{money(set,x.total)}}</span></li></ul></template>
    <ul v-else class="loose" :aria-label="label||'Money on the counter'"><li v-for="(id,i) in items" :key="i" :data-i="i"><button v-if="edit" type="button" class="take" :data-from="i" :aria-label="'Take back the '+piece(set,id).name" @click="$emit('remove',i)"><money-piece :set="set" :id="id"/></button>
      <template v-else><money-piece :set="set" :id="id" :back="back(i)"/><span class="lb-sr">{{piece(set,id).name}}</span><span v-if="data.settings.labels" class="tag">{{money(set,piece(set,id).v)}}</span></template></li></ul>
    <slot></slot></div>`,
};

/** Drag with mouse, finger or pen. A tap or the keyboard does the same thing through click. */
function useDrag(root, onDrop) {
  let live = null, skip = 0;
  const end = () => { live?.ghost?.remove(); live?.el.classList.remove('lifted'); root.value?.classList.remove('drop'); live = null; removeEventListener('pointermove', moved); removeEventListener('pointerup', up); removeEventListener('pointercancel', end); };
  const over = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('.mat') === root.value?.querySelector('.mat');
  function moved(e) {
    if (!live || e.pointerId !== live.id) return;
    if (!live.ghost) {
      if (Math.hypot(e.clientX - live.x, e.clientY - live.y) < 8) return;
      const svg = live.el.querySelector('.money'), r = svg.getBoundingClientRect(); live.ghost = svg.cloneNode(true); live.ghost.classList.add('ghost'); live.ghost.style.width = r.width + 'px'; live.dx = r.width / 2; live.dy = r.height / 2; (document.querySelector('dialog[open]') ?? document.body).append(live.ghost); live.el.classList.add('lifted');
    }
    live.ghost.style.transform = `translate(${e.clientX - live.dx}px,${e.clientY - live.dy}px)`; root.value.classList.toggle('drop', over(e));
  }
  function up(e) { if (!live || e.pointerId !== live.id) return; const { ghost, el } = live, on = over(e); end(); if (ghost) { skip = Date.now(); onDrop(el, on); } }
  onBeforeUnmount(end);
  return { down(e) { const el = e.target.closest('[data-id],[data-from]'); if (!el || el.disabled || e.button || live) return; live = { el, id: e.pointerId, x: e.clientX, y: e.clientY }; addEventListener('pointermove', moved); addEventListener('pointerup', up); addEventListener('pointercancel', end); }, stop(e) { if (Date.now() - skip < 80) { e.stopPropagation(); e.preventDefault(); } } };
}
/** <money-till :set :on :placed> changes `placed` in place. */
export const MoneyTill = {
  components: { MoneyPiece, Pile },
  props: { set: String, on: Array, placed: Array, start: { type: Number, default: 0 }, run: { type: Number, default: 0 }, locked: Boolean, need: Number, hideTotal: Boolean, startLabel: String }, emits: ['change', 'counted'],
  setup(props, { emit }) {
    const root = ref(null), note = ref(''), total = computed(() => props.start + sum(props.set, props.placed)), tray = computed(() => ordered(props.set, props.on));
    const showing = computed(() => data.settings.running && !props.hideTotal);
    const tell = text => { note.value = text + (showing.value ? ` ${money(props.set, total.value)}.` : ''); };
    function travel(id, index, back) {
      if (reduced()) return;
      const coin = root.value?.querySelector('[data-from="'+index+'"] .money');
      const slot = root.value?.querySelector('[data-id="'+id+'"] .money');
      if (!coin || !slot) return;
      const a = coin.getBoundingClientRect(), b = slot.getBoundingClientRect();
      const frames = [{ transform: 'translate('+(b.left-a.left)+'px,'+(b.top-a.top)+'px)' }, { transform: 'none' }];
      if (!back) return animate(coin, frames, 230);
      const copy = coin.cloneNode(true);
      copy.classList.add('ghost');
      Object.assign(copy.style, { left: a.left+'px', top: a.top+'px', width: a.width+'px' });
      document.body.append(copy);
      animate(copy, frames.reverse(), 230).finally(() => copy.remove());
    }
    function add(id, dragged = false) { if (props.locked) return; if (props.placed.length >= MAX_PLACED) return say(`The counter is full. ${MAX_PLACED} is the most it holds.`); props.placed.push(id); emit('change'); tell(`${piece(props.set, id).name} added.`); const i = props.placed.length - 1; if (!dragged) nextTick(() => travel(id, i, false)); }
    async function remove(i, dragged = false) { if (props.locked) return; if (!dragged) travel(props.placed[i], i, true); const [id] = props.placed.splice(i, 1); emit('change'); tell(`${piece(props.set, id).name} taken back.`); const had = document.activeElement?.closest?.('.pile') || document.activeElement === document.body; await nextTick(); if (had) { const all = root.value?.querySelectorAll('.take') ?? []; (all[Math.min(i, all.length - 1)] ?? root.value?.querySelector('[data-id]'))?.focus({ preventScroll: true }); } }
    function clear() { const was = [...props.placed]; props.placed.splice(0); emit('change'); tell('All taken back.'); say('All taken back.', () => { if (!props.placed.length && !props.locked) { props.placed.push(...was); emit('change'); } }); nextTick(() => root.value?.querySelector('[data-id]')?.focus({ preventScroll: true })); }
    const drag = useDrag(root, (el, on) => { if (el.dataset.id && on) add(el.dataset.id, true); else if (el.dataset.from && !on) remove(+el.dataset.from, true); });
    const count = id => props.placed.filter(x => x === id).length;
    return { root, note, total, tray, showing, add, remove, clear, drag, count, money, piece, data, low };
  },
  template: `<div ref="root" class="till" @pointerdown="drag.down" @click.capture="drag.stop">
    <div class="mat" role="group" aria-label="Counter"><pile :set="set" :items="placed" :edit="!locked" :run="run" :start="start" :up="start>0" @remove="remove" @counted="$emit('counted')"><p v-if="!placed.length&&!run" class="empty">Tap or drag money here</p></pile>
      <p class="sofar"><template v-if="showing||run">{{startLabel||'On the counter'}} <b>{{money(set,total)}}</b></template><template v-else>{{placed.length}} on the counter</template></p></div>
    <p class="lb-sr" role="status">{{note}}</p>
    <div v-if="!locked" class="tray" role="group" aria-label="Your money"><button v-for="id in tray" :key="id" type="button" class="give" :data-id="id" :aria-label="'Add '+piece(set,id).name+(data.settings.labels?', '+money(set,piece(set,id).v):'')" @click="add(id)"><money-piece :set="set" :id="id"/><span class="cap"><template v-if="data.settings.labels">{{money(set,piece(set,id).v)}}</template><template v-else>{{piece(set,id).name}}</template></span><i v-if="count(id)" class="n" aria-hidden="true">{{count(id)}}</i></button></div>
    <div v-if="!locked" class="lb-row tillrow"><slot></slot><button type="button" :disabled="!placed.length" @click="clear">Take all back</button></div></div>`,
};

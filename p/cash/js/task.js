// One customer, from question to answer.
import { ref, computed, watch, nextTick, onBeforeUnmount } from '../../shared/vue.js';
import { Customer, Tanpo, Thing, MoneyPiece } from './art.js';
import { Pile, MoneyTill, quiet } from './pieces.js';
import { money, sum, fewest, describe, noun, SETS, piece } from './money.js';
import { data, onNow, record } from './state.js';
import { levels, goal } from './questions.js';
import { burst, reduced, reveal } from '../../shared/motion.js';

export const TaskCard = {
  components: { Customer, Tanpo, Thing, Pile, MoneyTill, MoneyPiece },
  props: { q: Object, next: String }, emits: ['next'],
  setup(props, { emit }) {
    const q = computed(() => props.q), set = computed(() => q.value.set), on = computed(() => onNow(set.value));
    const run = ref(q.value.done ? 1 : 0), flip = ref(false), note = ref(''), tone = ref(''), units = ref(''), subs = ref(''), typeErr = ref(''), head = ref(null), go = ref(null), answers = ref(null);
    const best = computed(() => q.value.type === 'count' ? [] : fewest(set.value, on.value, goal(q.value)) ?? []);
    const m = n => money(set.value, n), S = computed(() => SETS[set.value]);
    const typed = computed(() => q.value.type === 'count' && data.settings.typed);
    const line = computed(() => q.value.type === 'count' ? 'I have these. How much is that?' : q.value.type === 'make' ? `This costs ${m(q.value.target)}. What do I need?` : `It costs ${m(q.value.price)}. I am paying ${m(q.value.target)}.`);
    const title = computed(() => q.value.type === 'count' ? 'How much money is this?' : q.value.type === 'make' ? `Make ${m(q.value.target)}` : `Start at ${m(q.value.price)}. Count up to ${m(q.value.target)}.`);
    const mood = computed(() => q.value.done ? 'yay' : q.value.missed ? 'think' : 'hi');
    const advice = computed(() => levels(set.value)[q.value.level - 1].tip);
    const tell = (text, kind) => { note.value = text; tone.value = kind; };
    const kindOf = ids => describe(set.value, ids);
    function finish() {
      const x = q.value; x.done = true; const first = !x.missed; if (first) record(x, true);
      if (x.type === 'count') tell(`${m(x.target)} is right: ${kindOf(x.items)}.`, 'good');
      else { const n = x.placed.length, w = best.value.length; tell((x.type === 'make' ? `That makes ${m(x.target)}` : `${m(goal(x))} is the right change`) + (n > w ? ` with ${noun(set.value, x.placed)}. You could also use ${kindOf(best.value)}.` : `, and ${n === 1 ? 'one piece is' : 'that is'} the fewest you need.`), 'good'); }
      run.value++; nextTick(() => { if (first) burst(head.value?.closest('.task')?.querySelector('.who'), { colors: ['#c33a2d', '#e0a52f', '#1f6f69'], count: 12 }); go.value?.focus({ preventScroll: true }); reveal(go.value, 'nearest'); });
    }
    function miss() { const x = q.value; if (!x.missed) { x.missed = true; record(x, false); } }
    function choose(n) {
      const x = q.value; if (x.done || x.wrong.includes(n)) return;
      if (n === x.target) return finish(); miss(); x.wrong.push(n); tell(`Not ${m(n)}. Count along, then choose again.`, 'try'); run.value++;
    }
    function type() {
      const a = units.value.trim() || '0', b = subs.value.trim() || '0'; typeErr.value = ''; if (!units.value.trim() && !subs.value.trim()) return typeErr.value = 'Type the total first.';
      if (!/^\d{1,4}$/.test(a) || !/^\d{1,2}$/.test(b)) return typeErr.value = `Use whole numbers, with ${S.value.sub[1]} from 0 to 99.`; choose(+a * 100 + +b);
    }
    function check() {
      const x = q.value, have = x.price + sum(x.set, x.placed); if (have === x.target) return finish(); miss();
      const gap = Math.abs(x.target - have); tell(have < x.target ? `You are at ${m(have)}. ${m(gap)} more to go.` : `You are at ${m(have)}. That is ${m(gap)} too much, so take some back.`, 'try'); run.value++;
    }
    // After a miss the coins count themselves, then can be moved again.
    let timer = 0; const counted = () => { clearTimeout(timer); if (!q.value.done && q.value.type !== 'count') timer = setTimeout(() => { if (!q.value.done) run.value = 0; }, reduced() ? 6000 : 1500); };
    function show() { const x = q.value; miss(); x.shown = true; x.placed.splice(0, x.placed.length, ...best.value); x.done = true; tell(`${kindOf(best.value)} ${x.type === 'make' ? 'makes' : 'is the change:'} ${m(goal(x))}.`, 'try'); run.value++; nextTick(() => go.value?.focus({ preventScroll: true })); }
    const changed = () => { if (!q.value.done) run.value = 0; if (tone.value === 'try') tell('', ''); };
    watch(q, async (a, b) => { if (a === b) return; quiet(); run.value = a.done ? 1 : 0; flip.value = false; note.value = units.value = subs.value = typeErr.value = ''; await nextTick(); if (b) { head.value?.focus({ preventScroll: true }); const e = head.value?.closest('section'); if (e?.getBoundingClientRect().top < 0) reveal(e, 'start'); } });
    onBeforeUnmount(() => { clearTimeout(timer); quiet(); });
    return { run, flip, note, tone, units, subs, typeErr, head, go, answers, m, S, typed, line, title, mood, advice, choose, type, check, show, changed, counted, set, on, goal, data, sum, piece };
  },
  template: `<article class="task" :class="q.type">
    <div class="scene"><div class="who"><customer :who="q.who" :happy="q.done"/></div>
      <p class="bubble"><strong>{{q.type==='count'?'Count what I have':q.type==='make'?'Make this amount':'Give me change'}}</strong><span>{{line}}</span><span v-if="q.type!=='count'" class="buy"><thing :art="q.art"/><b class="price">{{m(q.type==='make'?q.target:q.price)}}</b></span><span v-if="q.type==='change'" class="paid" role="img" :aria-label="'Paid with '+q.items.map(i=>piece(set,i).name).join(', ')"><money-piece v-for="(id,i) in q.items" :key="i" :set="set" :id="id"/></span></p>
      <div class="keeper"><tanpo :mood="mood"/><p class="hint">{{q.done?(q.missed?'Now you know that one.':'Lovely counting!'):advice}}</p></div></div>
    <div class="work"><div class="ask"><h3 ref="head" tabindex="-1">{{title}}</h3><button v-if="q.type==='count'&&!run" type="button" class="turn" @click="flip=!flip">Turn it over</button></div><p v-if="q.missed&&!q.done" class="tip">{{advice}}</p>
      <template v-if="q.type==='count'">
        <div class="mat"><pile :set="set" :items="q.items" :run="run" :flip="flip" :mixed="q.level>2"/></div>
        <form v-if="typed&&!q.done" class="typed" novalidate @submit.prevent="type"><label>{{S.unit[1]}}<input v-model="units" inputmode="numeric" autocomplete="off" maxlength="4" placeholder="0"></label><label>{{S.sub[1]}}<input v-model="subs" inputmode="numeric" autocomplete="off" maxlength="2" placeholder="0"></label><button class="big">Check</button><p v-if="typeErr" class="lb-bad" role="alert">{{typeErr}}</p></form>
        <div v-else-if="!typed" ref="answers" class="answers" :class="{compact:q.options.every(n=>m(n).length<=3)}" role="group" aria-label="Choose the total"><button v-for="n in q.options" :key="n" type="button" :class="{wrong:q.wrong.includes(n),right:q.done&&n===q.target}" :aria-disabled="q.done||q.wrong.includes(n)||null" @click="choose(n)">{{m(n)}}<small v-if="q.wrong.includes(n)">not this</small><small v-else-if="q.done&&n===q.target">yes</small></button></div>
      </template>
      <money-till v-else :set="set" :on="on" :placed="q.placed" :start="q.price" :start-label="q.type==='change'?'Counted up to':''" :run="run" :locked="q.done" @counted="counted" @change="changed"><button type="button" class="lb-main" :disabled="!q.placed.length" @click="check">Check</button><button type="button" @click="show">Show me</button></money-till>
      <p class="result" :class="tone" role="status">{{note}}</p>
      <div class="lb-row after"><button v-if="q.done" ref="go" type="button" class="big" @click="$emit('next')">{{next}}</button><button v-if="run" type="button" @click="run++">Count again</button></div>
    </div></article>`,
};

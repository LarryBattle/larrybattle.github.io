import { ref, watch, computed } from '../../../shared/vue.js';
import { data, place } from '../state.js';
import { problem, LIMITS } from '../logic/column.js';
import { ColumnWork } from '../parts.js';
import { KazuFox } from '../art.js';
const OPS = [['-', '−', 'Take away'], ['+', '+', 'Add'], ['×', '×', 'Multiply'], ['÷', '÷', 'Divide']];
const TRY = { '-': [[52, 37], [503, 278], [1002, 457]], '+': [[47, 38], [586, 347], [999, 1]], '×': [[346, 7], [47, 36], [208, 304]], '÷': [[156, 4], [612, 6], [947, 6]] };
export default {
  components: { ColumnWork, KazuFox },
  setup() {
    const lab = data.lab, a = ref(String(data.lab.a)), b = ref(String(data.lab.b)), why = ref('');
    if (place.value.arg === 'borrowing' && data.lab.op !== '-') Object.assign(data.lab, { op: '-', a: 52, b: 37, step: 0 });
    if (problem(data.lab.op, data.lab.a, data.lab.b)) Object.assign(data.lab, { op: '-', a: 503, b: 278, step: 0 });
    const show = () => { a.value = String(data.lab.a); b.value = String(data.lab.b); why.value = ''; }; show();
    watch(() => [data.lab.a, data.lab.b, data.lab.op], show); watch(place, p => { if (p.arg === 'borrowing' && data.lab.op !== '-') use('-', 52, 37); });
    function use(op, x, y) { Object.assign(data.lab, { op, a: x, b: y, step: 0 }); }
    function set() { const x = Number(a.value.replace(/,/g, '')), y = Number(b.value.replace(/,/g, '')), bad = !a.value.trim() || !b.value.trim() ? 'Type both numbers.' : problem(data.lab.op, x, y); why.value = bad; if (!bad) use(data.lab.op, x, y); }
    const int = (x, y) => x + Math.floor(Math.random() * (y - x + 1));
    return {
      data, a, b, why, OPS, TRY, set, use, limits: computed(() => LIMITS[data.lab.op]),
      op(o) { const [x, y] = TRY[o][1]; use(o, x, y); },
      random() { const o = data.lab.op; if (o === '-') { const h = int(3, 9), t = int(0, 1) ? 0 : int(1, 8), u = int(0, 7); use(o, h * 100 + t * 10 + u, int(1, h - 1) * 100 + int(t, 9) * 10 + int(u + 1, 9)); } else if (o === '+') use(o, int(156, 899), int(156, 899)); else if (o === '×') use(o, int(23, 98), int(12, 89)); else { const d = int(3, 9); use(o, d * int(12, 240) + int(0, d - 1), d); } },
    };
  },
  template: `<section class="view lab"><h2 data-head tabindex="-1">Column lab</h2><div class="lab-top"><div><p>Type any two numbers and work through them, one step at a time.</p>
<fieldset class="ops"><legend class="lb-sr">What to do</legend><label v-for="[o,sign,name] in OPS" :key="o"><input type="radio" name="op" :value="o" :checked="data.lab.op===o" @change="op(o)"><span><b aria-hidden="true">{{sign}}</b>{{name}}</span></label></fieldset>
<form class="lab-form" @submit.prevent="set" novalidate><label><span>{{data.lab.op==='÷'?'Share this':'First number'}}</span><input v-model="a" class="text" inputmode="numeric" maxlength="8" autocomplete="off"></label><label><span>{{data.lab.op==='÷'?'Into groups of':'Second number'}}</span><input v-model="b" class="text" inputmode="numeric" maxlength="8" autocomplete="off"></label><button class="btn main">Show it</button></form><p v-if="why" class="lb-bad" role="alert">{{why}}</p>
<p class="tries"><span>Or try</span><button v-for="t in TRY[data.lab.op]" :key="t" type="button" class="btn" @click="use(data.lab.op,...t)">{{t[0]}} {{data.lab.op==='-'?'−':data.lab.op}} {{t[1]}}</button><button type="button" class="btn quiet" @click="random">Surprise me</button></p></div><kazu-fox pose="teach"/></div>
<div class="lab-board"><label class="tickline"><input type="checkbox" v-model="data.lab.ask"> Let me work out each step</label><column-work :key="data.lab.op+data.lab.a+'.'+data.lab.b" :op="data.lab.op" :a="data.lab.a" :b="data.lab.b" :ask="data.lab.ask" v-model:step="data.lab.step"/></div>
<div v-if="data.lab.op==='-'" class="rhyme"><h3>Kazu’s borrowing rhyme</h3><p>More on top? Just subtract!<br>More on the floor? Go next door!<br>Take ten more, then come back for more!</p></div></section>`,
};

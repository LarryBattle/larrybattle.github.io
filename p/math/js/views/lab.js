import { ref, watch, computed } from '../../../shared/vue.js';
import { data, place } from '../state.js';
import { animate } from '../../../shared/motion.js';
import { work, problem, LIMITS } from '../logic/column.js';
import { ColumnWork } from '../parts.js';
import { KazuFox } from '../art.js';
const OPS = [['-', '−', 'Take away'], ['+', '+', 'Add'], ['×', '×', 'Multiply'], ['÷', '÷', 'Divide']];
const TRY = { '-': [[52, 37], [503, 278], [1002, 457]], '+': [[47, 38], [586, 347], [999, 1]], '×': [[346, 7], [47, 36], [208, 304]], '÷': [[156, 4], [612, 6], [947, 6]] };
// Keep the same column exchanges, including any borrowing across zero.
function similar(op, a, b) {
  const pattern = (x, y) => work(op, x, y).frames.map(f =>
    f.title + f.tokens.filter(t => t.k === 're' || t.k === 'carry').map(t => t.id).join(',')).join('|');
  const original = pattern(a,b);
  let fallback;
  for (const scale of [1,10,100,1000]) {
    for (const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,-1]]) {
      const x = a + dx * scale, y = b + dy * scale;
      if (problem(op,x,y)) continue;
      fallback ??= [x,y];
      if (pattern(x,y) === original) return [x,y];
    }
  }
  return fallback;
}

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
      data, a, b, why, OPS, TRY, set, use,
      done: computed(() => lab.step >= work(lab.op,lab.a,lab.b).frames.length - 1),
      another() { const pair = similar(lab.op,lab.a,lab.b); if (pair) { use(lab.op,...pair); lab.ask = true; } },
      rods: computed(() => lab.op === '-' && lab.a < 100 && lab.a % 10 < lab.b % 10 && lab.step <= 2),
      tens: computed(() => Math.floor(lab.a / 10) - Number(lab.step === 2)),
      ones: computed(() => lab.a % 10 + (lab.step === 2 ? 10 : 0)),
      exchange(el) { if (el && lab.step === 2) animate(el,[{transform:'translateX(-48px)'},{transform:'none'}],360); }, limits: computed(() => LIMITS[data.lab.op]),
      op(o) { const [x, y] = TRY[o][1]; use(o, x, y); },
      random() { const o = data.lab.op; if (o === '-') { const h = int(3, 9), t = int(0, 1) ? 0 : int(1, 8), u = int(0, 7); use(o, h * 100 + t * 10 + u, int(1, h - 1) * 100 + int(t, 9) * 10 + int(u + 1, 9)); } else if (o === '+') use(o, int(156, 899), int(156, 899)); else if (o === '×') use(o, int(23, 98), int(12, 89)); else { const d = int(3, 9); use(o, d * int(12, 240) + int(0, d - 1), d); } },
    };
  },
  template: `<section class="view lab"><h2 data-head tabindex="-1">Column lab</h2><div class="lab-top"><div><p>Type any two numbers and work through them, one step at a time.</p>
<fieldset class="ops"><legend class="lb-sr">What to do</legend><label v-for="[o,sign,name] in OPS" :key="o"><input type="radio" name="op" :value="o" :checked="data.lab.op===o" @change="op(o)"><span><b aria-hidden="true">{{sign}}</b>{{name}}</span></label></fieldset>
<form class="lab-form" @submit.prevent="set" novalidate><label><span>{{data.lab.op==='÷'?'Share this':'First number'}}</span><input v-model="a" class="text" inputmode="numeric" maxlength="8" autocomplete="off"></label><label><span>{{data.lab.op==='÷'?'Into groups of':'Second number'}}</span><input v-model="b" class="text" inputmode="numeric" maxlength="8" autocomplete="off"></label><button class="btn main">Show it</button></form><p v-if="why" class="lb-bad" role="alert">{{why}}</p>
<p class="tries"><span>Or try</span><button v-for="t in TRY[data.lab.op]" :key="t" type="button" class="btn" @click="use(data.lab.op,...t)">{{t[0]}} {{data.lab.op==='-'?'−':data.lab.op}} {{t[1]}}</button><button type="button" class="btn quiet" @click="random">Surprise me</button></p></div><kazu-fox pose="teach"/></div>
<div class="lab-board"><label class="tickline"><input type="checkbox" v-model="data.lab.ask"> Let me work out each step</label><figure v-if="rods" style="margin:10px auto;max-width:300px;text-align:center">
  <svg viewBox="0 0 176 84" style="width:100%" aria-hidden="true">
    <g v-for="i in tens" :key="i" :transform="'translate('+((i-1)*10)+' 2)'">
      <rect v-for="j in 10" :key="j" width="8" height="8" :y="(j-1)*8" fill="#176a60" stroke="white" stroke-width=".6"/>
    </g>
    <g :key="'ones-'+ones" :ref="exchange">
      <rect v-for="i in ones" :key="i" width="10" height="10" rx="1" :x="98+((i-1)%5)*14" :y="15+Math.floor((i-1)/5)*14" :fill="i>data.lab.a%10?'#be4b16':'#176a60'"/>
    </g>
  </svg>
  <figcaption>{{data.lab.a}} = {{tens}} tens + {{ones}} ones</figcaption>
</figure>
<column-work :key="data.lab.op+data.lab.a+'.'+data.lab.b" :op="data.lab.op" :a="data.lab.a" :b="data.lab.b" :ask="data.lab.ask" v-model:step="data.lab.step"/>
<div class="acts"><button v-if="done" type="button" class="btn main" @click="another">Try a similar problem</button><a v-if="data.session?.logged" href="#go" class="btn">Back to results</a></div></div>
<div v-if="data.lab.op==='-'" class="rhyme"><h3>Kazu’s borrowing rhyme</h3><p>More on top? Just subtract!<br>More on the floor? Go next door!<br>Take ten more, then come back for more!</p></div></section>`,
};

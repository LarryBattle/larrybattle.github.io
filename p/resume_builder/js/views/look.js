import { computed } from '../../../shared/vue.js';
import { TEMPLATES, COLORS, PAPERS, MARGINS, SECTIONS } from '../model.js';
import { cur, fit } from '../state.js';
import { SortList } from '../parts.js';
export default {
  components: { SortList }, emits: ['share'],
  setup() {
    const l = computed(() => cur.value.layout);
    // The order list needs objects, so it is wrapped and written straight back.
    const order = computed(() => { const o = l.value; return new Proxy(o.order.map(k => ({ id: k, name: SECTIONS[k].name })), { get: (t, p) => p === 'splice' ? (...a) => { const now = o.order.map(k => ({ id: k, name: SECTIONS[k].name })), out = now.splice(...a); t.splice(0, t.length, ...now); o.order = now.map(x => x.id); return out; } : t[p] }); });
    return { l, order, T: TEMPLATES, C: COLORS, P: PAPERS, M: MARGINS, fit, has: k => cur.value.resume[k].length > 0, flip: k => { const h = l.value.hide; h.includes(k) ? h.splice(h.indexOf(k), 1) : h.push(k); } };
  },
  template: `<section aria-labelledby="t-look"><h2 id="t-look" class="plate" tabindex="-1">Look</h2>
  <fieldset class="panel"><legend>Template</legend><div class="tpls"><label v-for="(t,k) in T" :key="k" class="tpl"><input type="radio" name="tpl" :value="k" v-model="l.template"><svg viewBox="0 0 68 88" aria-hidden="true" :class="'th th-'+k"><rect width="68" height="88" class="pg"/>
    <template v-if="k==='plain'"><path class="k" d="M8 12h28"/><path d="M8 18h40M8 32h52M8 37h48M8 42h50M8 56h52M8 61h44M8 66h50M8 71h30"/><path class="n" d="M8 27h52M8 51h52"/></template>
    <template v-if="k==='classic'"><path class="k" d="M20 12h28"/><path d="M16 18h36M8 34h52M8 39h48M8 44h50M8 60h52M8 65h44M8 70h50"/><path class="n" d="M8 25h52M8 27h52M8 53h52"/></template>
    <template v-if="k==='bold'"><path class="kk" d="M8 14h40"/><path d="M8 22h26M8 38h52M8 43h48M8 48h50M8 64h52M8 69h44M8 74h50"/><path class="k" d="M8 31h52M8 57h52"/></template>
    <template v-if="k==='compact'"><path class="k" d="M8 11h22"/><path d="M42 9h18M42 13h18M8 25h52M8 29h50M8 33h52M8 37h40M8 47h52M8 51h50M8 55h52M8 59h44M8 69h52M8 73h50M8 77h40"/><path class="n" d="M8 19h52M8 42h52M8 64h52"/></template>
    <template v-if="k==='side'"><path class="k" d="M8 12h28"/><path d="M8 18h40M8 32h33M8 37h30M8 42h32M8 56h33M8 61h28M8 66h32M47 32h13M47 37h11M47 42h13M47 56h12M47 61h13"/><path class="n" d="M8 27h33M8 51h33M47 27h13M47 51h13"/></template></svg><span><b>{{t[0]}}</b><small>{{t[1]}}</small></span></label></div>
    <p v-if="l.template==='side'" class="note">Some hiring software reads two columns out of order. If you apply through a form, a one-column template is the safer pick.</p></fieldset>
  <fieldset class="panel"><legend>Page</legend><div class="opts" role="radiogroup" aria-label="Color"><span class="lab">Color</span><label v-for="(c,k) in C" :key="k" class="pill"><input type="radio" name="col" :value="k" v-model="l.color"><i :style="{background:c[1]}"></i>{{c[0]}}</label></div>
    <div class="opts" role="radiogroup" aria-label="Paper"><span class="lab">Paper</span><label v-for="(c,k) in P" :key="k" class="pill"><input type="radio" name="pap" :value="k" v-model="l.paper">{{c[0]}}</label></div>
    <div class="opts" role="radiogroup" aria-label="Margins"><span class="lab">Margins</span><label v-for="(c,k) in M" :key="k" class="pill"><input type="radio" name="mar" :value="k" v-model="l.margin">{{c[0]}}</label></div>
    <label class="f"><span>Text size: {{l.size}}%</span><input type="range" min="90" max="115" step="1" v-model.number="l.size"></label>
    <p v-if="fit.pages>1&&fit.last<.2" class="note">Only a few lines are on page {{fit.pages}}. Smaller text, narrow margins or Compact may bring them back.</p></fieldset>
  <fieldset class="panel"><legend>Order of sections</legend><p class="lb-small">Summary always comes first. {{l.template==='side'?'In this template, skills, certifications, languages, awards and references go in the side column.':'New graduates often put education above experience.'}}</p>
    <sort-list slim fixed :list="order" what="section" :name="s=>s.name"><template #default="{item:s}"><label class="tick"><input type="checkbox" :checked="!l.hide.includes(s.id)" @change="flip(s.id)"> {{s.name}} <small v-if="!has(s.id)">(empty)</small></label></template></sort-list></fieldset>
  <div class="panel plainp"><h3>Pass this layout on</h3><p>The link holds the template, color, sizes and section order. None of your words are in it.</p><button type="button" class="btn" @click="$emit('share','layout')">Share this layout</button></div></section>`,
};

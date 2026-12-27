import { computed } from '../../../shared/vue.js';
import { data } from '../state.js';
import { FAMILIES, inFamily, itemsOf } from '../verbs.js';
import { openCount, settled, stateOf } from '../practice.js';
import { start, goPractice } from './practice.js';
import { LEVEL } from '../parts.js';
const RANK = ['strong', 'learning', 'weak'];
export const FamiliesView = {
  setup() {
    const open = computed(() => openCount(data.progress, data.opened));
    // A verb shows the state of its least settled form that has been tried.
    const state = v => { const l = itemsOf(v).map(id => stateOf(data.progress[id])).filter(x => x !== 'new'); return l.length ? RANK[Math.max(...l.map(x => RANK.indexOf(x)))] : 'new'; };
    const list = computed(() => FAMILIES.map((f, i) => ({ ...f, open: i < open.value, ...settled(data.progress, f.id), verbs: inFamily(f.id).map(v => ({ v, s: state(v) })) })));
    const practice = f => { start({ key: 'fam:' + f.id, name: f.name, source: { kind: 'verbs', verbs: f.verbs.map(x => x.v.id) } }); goPractice(); };
    return { list, practice, LEVEL };
  },
  template: `<section class="view" aria-labelledby="fam-h"><h2 id="fam-h" tabindex="-1">Pattern families</h2><p>Irregular verbs are easier in groups. Learn the pattern once, then use it for the whole family.</p>
  <ul class="legend"><li v-for="(n,k) in LEVEL" :key="k"><span class="level" :data-level="k">{{n}}</span></li></ul>
  <div class="cards fams"><article v-for="f in list" :key="f.id" class="card fam"><h3>{{f.name}}</h3><p class="pattern">{{f.pattern}}</p><p>{{f.tip}}</p><ul class="chips"><li v-for="x in f.verbs" :key="x.v.id"><a :href="'#verb-'+x.v.id" :data-level="x.s">{{x.v.base}}<span class="lb-sr">, {{LEVEL[x.s]}}</span></a></li></ul><p class="soft">{{f.open?'In your mix.':'Not in your mix yet.'}} {{f.have}} of {{f.need}} verbs settled.</p><button type="button" class="btn" @click="practice(f)">Practice {{f.name}}</button></article></div></section>`,
};

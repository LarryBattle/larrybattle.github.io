import { computed, ref } from '../../../shared/vue.js';
import { data, ui } from '../state.js';
import { VERB, TENSES, TENSE, familyOf, inFamily, three, isIrregular, falseRegular } from '../verbs.js';
import { SentenceLine, LevelTag, StarButton, HearButton } from '../parts.js';
import { start, goPractice } from './practice.js';
import { send } from '../../../shared/share.js';
const SAY = { read: 'to reed. red. red.', wind: 'to wind up. wound up. wound up.', live: 'to live. lived. lived.', lead: 'to lead. led. led.' };
export const VerbView = {
  components: { SentenceLine, LevelTag, StarButton, HearButton },
  setup() {
    const v = computed(() => VERB.get(ui.verb)), forms = computed(() => three(v.value)), note = ref('');
    const which = computed(() => { const x = v.value; if (x.id === 'be') return null; const a = x.past[0], b = x.part[0]; return { a, b, same: a === b, D: x.q.D.find(q => q.answer === a) ?? x.q.D[0], H: x.q.H.find(q => q.answer === b) ?? x.q.H[0] }; });
    async function share() { const url = location.href.split('#')[0] + '#verb-' + v.value.id, r = await send({ title: `${v.value.base}: all forms`, text: `${forms.value.join(', ')}: forms and examples`, url }); note.value = { copied: 'Link copied. It holds the verb and nothing about you.', shared: 'Shared.', failed: 'Copy this address: ' + url, cancelled: '' }[r]; }
    const practice = () => { start({ key: 'verb:' + v.value.id, name: 'The verb ' + v.value.base, source: { kind: 'verb', verb: v.value.id }, tenses: 'PDHGW' }); goPractice(); };
    return { v, forms, which, share, note, practice, TENSES, TENSE, familyOf, inFamily, isIrregular, never: computed(() => isIrregular(v.value) ? falseRegular(v.value)[0] : ''), sayText: computed(() => SAY[v.value.id] ?? `to ${v.value.base}. ${v.value.past.join('. ')}. ${v.value.part.join('. ')}.`), data };
  },
  template: `<section v-if="v" class="view verb" aria-labelledby="verb-h"><p><a href="#lookup">Look up another verb</a></p>
  <header class="verb-head"><h2 id="verb-h" tabindex="-1">{{v.base}}<span class="lb-sr">, {{forms[1]}}, {{forms[2]}}</span></h2><p>{{v.meaning}}. {{isIrregular(v)?'Irregular.':'Regular.'}}</p></header>
  <ol class="line-forms"><li class="t-present"><span>Base form</span><b>{{forms[0]}}</b><small>he/she/it {{v.third}}</small></li><li class="t-past"><span>Past</span><b>{{forms[1]}}</b><small>stands alone</small></li><li class="t-part"><span>Past participle</span><b>{{forms[2]}}</b><small>after have, has, had</small></li><li class="t-ing"><span>-ing form</span><b>{{v.ing}}</b><small>after am, is, are, been</small></li></ol>
  <div class="row"><button type="button" class="btn main" @click="practice">Practice {{v.base}}</button><hear-button :text="sayText" label="Hear the forms"/><star-button :id="v.id"/><button type="button" class="btn" @click="share">Share this verb</button></div><p role="status">{{note}}</p>
  <div class="two"><section class="card"><h3 v-if="which&&!which.same">{{which.a}} or {{which.b}}?</h3><h3 v-else-if="which">{{which.a}} does both jobs</h3><h3 v-else>Which form?</h3>
    <template v-if="which"><p>Use <strong class="form" data-tense="D">{{which.a}}</strong> by itself for a finished past: <sentence-line tense="D" :q="which.D"/></p><p>Use <strong class="form" data-tense="H">{{which.b}}</strong> after have, has or had: <sentence-line tense="H" :q="which.H"/></p></template>
    <p v-if="v.note">{{v.note}}</p><p v-for="[f,why] in v.also" :key="f"><b>{{f}}:</b> {{why}}.</p><p v-if="never" class="soft">“{{never}}” is not a form of this verb.</p></section>
  <section class="card"><h3>Same pattern: {{familyOf(v).name}}</h3><p><b>{{familyOf(v).pattern}}.</b> {{familyOf(v).tip}}</p><ul class="chips"><li v-for="o in inFamily(v.family).filter(o=>o.id!==v.id).slice(0,14)" :key="o.id"><a :href="'#verb-'+o.id">{{o.base}}</a></li></ul></section></div>
  <h3>Examples in every tense</h3><div class="examples"><section v-for="t in TENSES" :key="t.id" class="card" :data-tense="t.id"><h4>{{t.name}}</h4><p class="soft">{{t.use}}, {{t.form}}</p><template v-if="v.q[t.id].length"><p v-for="(q,i) in v.q[t.id]" :key="i"><sentence-line :tense="t.id" :q="q" :signals="true"/></p><p><level-tag :item="v.id+':'+t.id"/></p></template><p v-else>This verb is not normally used this way.</p></section></div></section>`,
};

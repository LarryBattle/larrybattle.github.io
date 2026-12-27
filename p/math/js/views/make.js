import { computed, ref } from '../../../shared/vue.js';
import { data, begin, setTitle, today } from '../state.js';
import { GRADES, ofGrade, make, byId } from '../logic/skills.js';
import { buildSet, newSeed } from '../logic/sets.js';
import { ShareBox } from '../../../shared/ui.js';
import { fmt } from '../../../shared/dates.js';
import { MText, BigSum, MathFigure } from '../parts.js';
export default {
  components: { ShareBox, MText, BigSum, MathFigure },
  setup() {
    const m = data.maker, grade = ref(data.grade || 3), open = ref(false), by = ref(''), useName = ref(false), any = computed(() => data.maker.skills.length || data.maker.tables.length);
    if (data.maker.seed === 'dojo') data.maker.seed = newSeed();
    const refs = computed(() => any.value ? buildSet({ skills: data.maker.skills, tables: data.maker.tables, n: data.maker.n, seed: data.maker.seed }) : []), title = computed(() => setTitle(data.maker.skills, data.maker.tables)), items = computed(() => refs.value.map(make));
    const flip = (list, x) => { const i = list.indexOf(x); if (i < 0) list.push(x); else list.splice(i, 1); }; const name = computed(() => useName.value ? by.value.trim() : '');
    return {
      data, grade, GRADES, ofGrade, byId, open, by, useName, any, name, refs, title, items, flip, today, fmt,
      payload: computed(() => ({ v: 1, s: data.maker.skills, t: data.maker.tables, n: data.maker.n, seed: data.maker.seed, ...(name.value ? { by: name.value } : {}) })), includes: computed(() => [`${title.value}`, `${refs.value.length} questions`, ...(name.value ? ['the name you typed'] : [])]),
      fresh() { data.maker.seed = newSeed(); }, start() { begin({ title: title.value, refs: refs.value.map(r => [...r]) }); }, print: () => window.print(),
      ansText: q => q.kind === 'rem' ? q.ans.replace(' r ', ' remainder ') : `${q.ans.replace('-', '−')}${q.unit ? ' ' + q.unit : ''}`,
    };
  },
  template: `<section class="view make"><div class="lb-noprint"><h2 data-head tabindex="-1">Make a set</h2><p>Choose what to practice. Then start it here, send it as a link, or print it with an answer key.</p>
<fieldset class="tables-pick"><legend>Times tables</legend><label v-for="t in 14" :key="t" class="chip-in"><input type="checkbox" :checked="data.maker.tables.includes(t+1)" @change="flip(data.maker.tables,t+1);data.maker.tables.sort((a,b)=>a-b)"><span>{{t+1}}</span></label></fieldset>
<fieldset class="skills-pick"><legend>Skills</legend><div class="grade-row"><label v-for="g in GRADES" :key="g"><input type="radio" name="make-grade" :value="g" v-model="grade"><span><span class="lb-sr">Show grade </span>{{g}}</span></label></div><div class="skill-ticks"><label v-for="s in ofGrade(grade)" :key="s.id" class="tickline"><input type="checkbox" :checked="data.maker.skills.includes(s.id)" :disabled="!data.maker.skills.includes(s.id)&&data.maker.skills.length>=12" @change="flip(data.maker.skills,s.id)"> <span>{{s.name}} <small><m-text :t="s.eg"/></small></span></label></div></fieldset>
<p v-if="data.maker.skills.length" class="picked">Chosen: <button v-for="id in data.maker.skills" :key="id" type="button" class="btn" @click="flip(data.maker.skills,id)" :aria-label="'Remove '+byId[id].name">{{byId[id].name}} ×</button></p>
<div class="bar"><label class="pick">Questions <select v-model.number="data.maker.n"><option v-for="n in [5,10,12,15,20,24,30]" :key="n" :value="n">{{n}}</option></select></label><button type="button" class="btn" :disabled="!any" @click="fresh">Different numbers</button></div>
<p v-if="!any" class="note" role="status">Choose at least one table or skill.</p><p v-else-if="refs.length<data.maker.n" class="note">These choices make {{refs.length}} different questions.</p>
<div class="acts"><button type="button" class="btn main" :disabled="!any" @click="start">Start this set</button><button type="button" class="btn main" :disabled="!any" @click="open=true">Send as a link</button><button type="button" class="btn main" :disabled="!any" @click="print">Print worksheet</button></div><h3 v-if="any">Worksheet preview</h3></div>
<article v-if="any" class="paper"><header><p class="paper-name">{{title}}</p><p>Name <i></i> Date <i></i></p></header><ol class="ws"><li v-for="(q,i) in items" :key="i" :class="{wide:q.fig||q.kind==='pick'||q.ask.length>46}"><p v-if="q.fig||q.kind==='pick'||!/^(Add|Take away|Multiply|Divide|Work it out)/.test(q.ask)">{{q.ask}}</p><math-figure v-if="q.fig" :f="q.fig"/><big-sum v-if="q.big" :q="q" small/><p v-if="q.kind==='pick'" class="ws-pick"><span v-for="c in q.choices" :key="c"><m-text :t="c"/></span></p><p v-else class="ws-line"><template v-if="q.kind==='rem'">Answer <i></i> left over <i></i></template><template v-else><i></i> {{q.unit}}</template></p></li></ol>
<section class="key"><h3>Answer key: {{title}}</h3><ol><li v-for="(q,i) in items" :key="i"><m-text :t="ansText(q)"/></li></ol></section><p class="paper-foot">Sum Dojo, larrybattle.me/p/math</p></article>
<share-box v-model:open="open" title="Send this set" kind="set" :payload="payload" :includes="includes" :leaves-out="['your progress','your scores',...(name?[]:['your name'])]" :text="'Math practice: '+title"><p><label class="tickline"><input type="checkbox" v-model="useName"> Add a name, so people know who sent it</label> <input v-if="useName" v-model="by" class="text" maxlength="24" aria-label="Name to show"></p></share-box></section>`,
};

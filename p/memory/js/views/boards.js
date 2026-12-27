import { ref, computed, nextTick } from '../../../shared/vue.js';
import { data, begin, rules, chosenSet, touched, makeId } from '../state.js';
import { SETS, SIZES, LIMITS, parsePairs } from '../logic/board.js';
import { suggest } from '../logic/trend.js';
import { SpiritArt } from '../data/spirits.js';
import { say } from '../../../shared/ui.js';
export const BoardsView = {
  components: { SpiritArt }, emits: ['go'],
  setup(_, { emit }) {
    const p = computed(() => data.prefs); if (p.value.set === 'custom' && !chosenSet()) { p.value.set = 'spirits'; p.value.setId = ''; }
    const box = ref(null), tried = ref(false), hint = computed(() => suggest(data.results, p.value.set)), draft = computed(() => data.draft), read = computed(() => parsePairs(data.draft?.text ?? ''));
    const pick = (set, id = '') => { p.value.set = set; p.value.setId = id; };
    const start = () => { const back = begin('free', rules()); emit('go', 'play'); if (back) say('Your unfinished board was put away.', back); };
    const edit = async s => { tried.value = false; data.draft = s ? { id: s.id, name: s.name, text: s.pairs.map(x => x.join(' = ')).join('\n') } : { id: '', name: '', text: '' }; await nextTick(); box.value?.focus(); };
    const saveSet = () => { tried.value = true; const d = data.draft, name = d.name.trim(); if (!name || read.value.problems.length) return; const s = { id: d.id || makeId(), name, pairs: read.value.pairs }, i = data.sets.findIndex(x => x.id === s.id); if (i < 0) data.sets.push(s); else data.sets[i] = s; data.draft = null; pick('custom', s.id); say(`Saved. “${name}” is chosen for your next board.`); };
    const cancel = () => { const d = data.draft; data.draft = null; if (d.text.trim() || d.name) say('Closed without saving.', () => { data.draft = d; }); };
    const remove = s => { const i = data.sets.indexOf(s), was = p.value.setId; data.sets.splice(i, 1); if (was === s.id) pick('spirits'); say(`“${s.name}” was removed.`, () => { data.sets.splice(i, 0, s); if (was === s.id) pick('custom', s.id); }); };
    return { p, SETS, SIZES, LIMITS, hint, data, pick, start, edit, saveSet, cancel, remove, draft, read, box, tried, touched, go: x => emit('go', x), icon: { spirits: null, words: 'Aa', add: '7+8', times: '6×4' }, len: s => s ? s < 120 && s !== 60 ? s + ' seconds' : s / 60 + (s === 60 ? ' minute' : ' minutes') : 'No clock' };
  },
  template: `<h2 tabindex="-1">Choose a board</h2>
  <p v-if="data.going.free&&touched(data.going.free)&&!data.going.free.over" class="note-bar"><span>You have a board in progress: {{data.going.free.won.length}} of {{data.going.free.spec.pairs}} pairs found.</span> <button type="button" @click="go('play')">Go back to it</button></p>
  <form class="sheet" @submit.prevent="start">
    <fieldset><legend>What to match</legend><div class="picks"><label v-for="k in ['spirits','words','add','times']" :key="k" class="pick"><input type="radio" name="set" :checked="p.set===k" @change="pick(k)"><span><b class="ic" aria-hidden="true"><spirit-art v-if="k==='spirits'" id="pom"/><template v-else>{{icon[k]}}</template></b><strong>{{SETS[k].name}}</strong><small>{{SETS[k].hint}}</small></span></label>
      <label v-for="s in data.sets" :key="s.id" class="pick"><input type="radio" name="set" :checked="p.set==='custom'&&p.setId===s.id" @change="pick('custom',s.id)"><span><b class="ic" aria-hidden="true">{{s.pairs.length}}</b><strong>{{s.name}}</strong><small>Your own, {{s.pairs.length}} pairs</small></span></label></div></fieldset>
    <div class="fields"><label v-if="p.set!=='custom'" class="field">Size<select v-model="p.size"><option value="auto">Suggested ({{hint.pairs}} pairs)</option><option v-for="n in SIZES" :key="n" :value="n">{{n}} pairs</option></select><small>{{p.size==='auto'?hint.pairs+' pairs: '+hint.why+'.':'Stays at this size until you change it.'}}</small></label>
      <label class="field">Clock<select v-model="p.limit"><option v-for="n in LIMITS" :key="n" :value="n">{{len(n)}}</option></select><small>{{p.limit?'If time runs out you can still finish.':'Take as long as you like.'}}</small></label>
      <label class="field">Players<select v-model="p.players"><option :value="1">One player</option><option :value="2">Two, taking turns</option></select><small>{{p.players===2?'Find a pair and you go again.':'Your result goes into your trend.'}}</small></label></div>
    <div v-if="p.players===2" class="fields"><label v-for="n in [0,1]" :key="n" class="field">Name of player {{n+1}} (optional)<input v-model="p.names[n]" maxlength="16" autocomplete="off" :placeholder="'Player '+(n+1)"></label></div>
    <button type="submit" class="pri big-btn">Start this board</button>
  </form>
  <section class="sheet"><h3>Your own pairs</h3><p>Spelling words, capitals, dates in history: anything with two sides. Sets stay in this browser unless you share a board made from them.</p>
    <ul v-if="data.sets.length" class="sets"><li v-for="s in data.sets" :key="s.id"><span><b>{{s.name}}</b> {{s.pairs.length}} pairs</span><span class="lb-row"><button type="button" :aria-label="'Edit '+s.name" @click="edit(s)">Edit</button><button type="button" :aria-label="'Remove '+s.name" @click="remove(s)">Remove</button></span></li></ul>
    <form v-if="draft" @submit.prevent="saveSet" class="editor"><label class="field">Name of this set<input ref="box" v-model="draft.name" maxlength="40" autocomplete="off" :aria-invalid="tried&&!draft.name.trim()"></label><p v-if="tried&&!draft.name.trim()" class="lb-bad" role="alert">Give the set a name.</p>
      <label class="field">One pair on each line, with = in the middle<textarea v-model="draft.text" rows="8" maxlength="4000" placeholder="France = Paris&#10;Japan = Tokyo&#10;Kenya = Nairobi" spellcheck="false"></textarea></label>
      <p v-if="draft.text.trim()&&!read.problems.length">{{read.pairs.length}} pairs ready.</p><ul v-if="read.problems.length&&(tried||draft.text.includes('\\n'))" class="problems" :role="tried?'alert':null"><li v-for="x in read.problems.slice(0,5)" :key="x">{{x}}</li></ul>
      <div class="lb-row"><button type="submit" class="lb-main">Save set</button><button type="button" @click="cancel">Cancel</button></div></form>
    <button v-else type="button" @click="edit(null)">Make a set</button></section>`,
};

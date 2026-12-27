import { computed, ref } from '../../../shared/vue.js';
import { data, newSetId } from '../state.js';
import { FAMILIES, VERB, inFamily } from '../verbs.js';
import { start, goPractice } from './practice.js';
import { TensePicker, tenseNames } from '../parts.js';
import { ShareBox, say } from '../../../shared/ui.js';
const MAX = 80;
export const SetsView = {
  components: { TensePicker, ShareBox },
  setup() {
    const d = computed(() => data.draft), share = ref(null), open = ref(false), err = ref(''), builder = ref(null), find = ref('');
    const groups = computed(() => { const q = find.value.toLowerCase().trim(); return FAMILIES.map(f => ({ ...f, verbs: inFamily(f.id).filter(v => !q || v.base.startsWith(q) || v.past.some(p => p.startsWith(q))) })).filter(f => f.verbs.length); });
    const picked = f => inFamily(f.id).filter(v => d.value.verbs.includes(v.id)).length;
    function flip(id) { const l = d.value.verbs, i = l.indexOf(id); err.value = ''; if (i >= 0) l.splice(i, 1); else if (l.length >= MAX) err.value = `A set can hold ${MAX} verbs.`; else l.push(id); }
    function whole(f) { const ids = inFamily(f.id).map(v => v.id), l = d.value.verbs, all = ids.every(i => l.includes(i)); if (all) d.value.verbs = l.filter(i => !ids.includes(i)); else { const n = [...new Set([...l, ...ids])]; if (n.length > MAX) { err.value = `A set can hold ${MAX} verbs.`; return; } d.value.verbs = n; } err.value = ''; }
    const clear = () => { data.draft = { id: '', name: '', verbs: [], tenses: 'PDHGW' }; err.value = ''; };
    function save() {
      if (!d.value.verbs.length) { err.value = 'Pick at least one verb first.'; return; }
      const s = { id: d.value.id || newSetId(), name: d.value.name.trim() || d.value.verbs.slice(0, 3).map(i => VERB.get(i).base).join(', '), verbs: [...d.value.verbs], tenses: d.value.tenses }, i = data.sets.findIndex(x => x.id === s.id);
      if (i < 0) data.sets.push(s); else data.sets[i] = s; delete data.runs['set:' + s.id]; clear(); say(`Saved “${s.name}”.`);
    }
    function edit(s) { const keep = data.draft; data.draft = JSON.parse(JSON.stringify(s)); if (keep.verbs.length && keep.id !== s.id) say('The unsaved set was put aside.', () => data.draft = keep); builder.value?.focus(); builder.value?.scrollIntoView({ block: 'start' }); }
    function remove(s) { const i = data.sets.indexOf(s); data.sets.splice(i, 1); if (data.draft.id === s.id) data.draft.id = ''; say(`Removed “${s.name}”.`, () => data.sets.splice(i, 0, s)); }
    const practice = s => { start({ key: 'set:' + s.id, name: s.name, source: { kind: 'verbs', verbs: [...s.verbs] }, tenses: s.tenses }); goPractice(); };
    const show = s => { share.value = s; open.value = true; };
    const mine = computed(() => ({ id: 'mine', name: 'My list', verbs: data.list, tenses: data.settings.tenses }));
    const names = ids => ids.map(i => VERB.get(i).base).join(', ');
    return { data, d, groups, picked, flip, whole, save, clear, edit, remove, practice, show, share, open, err, mine, names, tenseNames, builder, find, VERB, payload: computed(() => share.value && { n: share.value.name, v: share.value.verbs, t: share.value.tenses }) };
  },
  template: `<section class="view" aria-labelledby="sets-h"><h2 id="sets-h" tabindex="-1">Verb sets</h2><p>Group verbs for a class, a test or a friend. A shared link opens straight on the first question. Nobody needs an account.</p>
  <div class="cards"><article class="card"><h3>My list</h3><template v-if="mine.verbs.length"><p>{{names(mine.verbs)}}</p><div class="row"><button type="button" class="btn main" @click="practice(mine)">Practice my list</button><button type="button" class="btn" @click="show(mine)">Share my list</button></div></template><p v-else>Empty for now. Press “Add to my list” on any verb.</p></article>
  <article v-for="s in data.sets" :key="s.id" class="card"><h3>{{s.name}}</h3><p>{{names(s.verbs)}}</p><p class="soft">{{s.verbs.length}} verbs, {{tenseNames(s.tenses)}}</p><div class="row"><button type="button" class="btn main" @click="practice(s)">Practice<span class="lb-sr"> {{s.name}}</span></button><button type="button" class="btn" @click="show(s)">Share<span class="lb-sr"> {{s.name}}</span></button><button type="button" class="btn quiet" @click="edit(s)">Edit<span class="lb-sr"> {{s.name}}</span></button><button type="button" class="btn quiet" @click="remove(s)">Remove<span class="lb-sr"> {{s.name}}</span></button></div></article></div>
  <form class="card builder" @submit.prevent="save"><h3 ref="builder" tabindex="-1">{{d.id?'Change this set':'Make a set'}}</h3><div class="two"><label class="field">Name<input v-model="d.name" maxlength="60" placeholder="Week 3 verbs"></label><label class="field">Find a verb<input type="search" v-model="find" maxlength="20" autocapitalize="off"></label></div>
  <tense-picker v-model="d.tenses" legend="Tenses to ask"/>
  <p class="picked" role="status"><b>{{d.verbs.length}} picked<template v-if="d.verbs.length">:</template></b> {{names(d.verbs)}}</p><p v-if="err" class="lb-bad" role="alert">{{err}}</p>
  <div class="row"><button class="btn main">{{d.id?'Save changes':'Save set'}}</button><button v-if="d.verbs.length||d.id" type="button" class="btn quiet" @click="clear">Start over</button></div>
  <div class="pick"><details v-for="f in groups" :key="f.id" :open="!!find||undefined"><summary>{{f.name}} <span class="soft">{{f.pattern}}</span> <b v-if="picked(f)">{{picked(f)}} picked</b></summary><button type="button" class="btn small" @click="whole(f)">{{picked(f)===f.verbs.length?'Clear':'Pick'}} all of {{f.name}}</button><div class="ticks"><label v-for="v in f.verbs" :key="v.id" class="tick"><input type="checkbox" :checked="d.verbs.includes(v.id)" @change="flip(v.id); $event.target.checked=d.verbs.includes(v.id)"><span>{{v.base}}<small v-if="v.id==='lie-untrue'"> (untrue)</small></span></label></div></details></div></form>
  <share-box v-if="share" v-model:open="open" title="Share a verb set" kind="set" :payload="payload" text="Practice these verbs:" :includes="['the name “'+share.name+'”', share.verbs.length+' verbs', tenseNames(share.tenses)]" :leaves-out="['your scores and progress','your other sets']"/></section>`,
};

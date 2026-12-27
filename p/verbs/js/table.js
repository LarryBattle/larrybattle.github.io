// The verb table is plain HTML in index.html. This file only hides rows and labels it; it is never drawn twice.
import { computed, watch, ref } from '../../shared/vue.js';
import { data, filter } from './state.js';
import { FAMILIES, VERB, isIrregular, slots } from './verbs.js';
import { weakVerbs } from './practice.js';
const table = document.getElementById('verb-table'), rows = [...table.tBodies[0].rows].map(el => ({ el, v: VERB.get(el.dataset.id) }));
rows.forEach(r => r.el.removeAttribute('id')); // The app opens #verb-go itself.
const title = document.getElementById('print-title');
export const TableTools = {
  setup() {
    const count = ref(rows.length), label = computed(() => { const w = filter.who, set = data.sets.find(s => 'set:' + s.id === w); const who = w === 'irregular' ? 'irregular verbs' : w === 'list' ? 'my list' : w === 'weak' ? 'verbs to work on' : set ? set.name : ''; const f = FAMILIES.find(x => x.id === filter.family); return [who, f && `${f.name}: ${f.pattern}`].filter(Boolean).join(', '); });
    watch([filter, () => [data.list, data.sets, data.progress]], () => {
      const q = filter.q.toLowerCase().trim(), who = filter.who; let set = null;
      if (who === 'list') set = new Set(data.list); else if (who === 'weak') set = new Set(weakVerbs(data.progress)); else if (who.startsWith('set:')) set = new Set(data.sets.find(s => 'set:' + s.id === who)?.verbs ?? []);
      let n = 0; for (const { el, v } of rows) { const on = (!filter.family || v.family === filter.family) && (who !== 'irregular' || isIrregular(v)) && (!set || set.has(v.id)) && (!q || slots(v).some(s => s.form.startsWith(q)) || q.length > 2 && v.meaning.includes(q)); el.hidden = !on; if (on) n++; }
      count.value = n; table.toggleAttribute('data-blank', filter.blank); table.toggleAttribute('data-short', filter.short); title.textContent = 'English verb forms' + (label.value ? ': ' + label.value : '');
    }, { deep: true, immediate: true });
    return { filter, data, FAMILIES, count, print: () => window.print(), clear() { Object.assign(filter, { q: '', family: '', who: 'all' }); }, some: computed(() => filter.q || filter.family || filter.who !== 'all') };
  },
  template: `<div class="tools lb-noprint"><label class="field">Find in the table<input type="search" v-model="filter.q" maxlength="40" autocapitalize="off" spellcheck="false"></label><label class="field">Which verbs<select v-model="filter.who"><option value="all">All verbs</option><option value="irregular">Irregular only</option><option value="weak">My weak verbs</option><option value="list">My list</option><option v-for="s in data.sets" :key="s.id" :value="'set:'+s.id">Set: {{s.name}}</option></select></label><label class="field">Pattern family<select v-model="filter.family"><option value="">Every family</option><option v-for="f in FAMILIES" :key="f.id" :value="f.id">{{f.name}}: {{f.pattern}}</option></select></label>
  <div class="tool-row"><label class="tick"><input type="checkbox" v-model="filter.short"><span>Short: three forms and meaning</span></label><label class="tick"><input type="checkbox" v-model="filter.blank"><span>Worksheet: leave the forms blank</span></label></div>
  <div class="tool-row"><button type="button" class="btn main" :disabled="!count" @click="print">Print</button><button v-if="some" type="button" class="btn" @click="clear">Show all verbs</button><span role="status">{{count===1?'1 verb':count+' verbs'}}</span></div>
  <p v-if="!count" class="notice">{{filter.who==='weak'?'No weak verbs. Forms you miss in practice appear here.':filter.who==='list'&&!data.list.length?'Your list is empty. Press “Add to my list” on any verb.':'No verb matches. Change the filters above.'}}</p></div>`,
};

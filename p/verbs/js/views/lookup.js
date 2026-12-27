import { computed } from '../../../shared/vue.js';
import { ui } from '../state.js';
import { lookup, roles } from '../verbs.js';
import { VerbCard } from '../parts.js';
export const LookupView = {
  components: { VerbCard },
  setup() {
    const r = computed(() => lookup(ui.query));
    const note = v => { const { kind, q } = r.value; if (kind === 'exact') { const special = v.also.find(([f]) => f === q); return special ? `“${q}”: ${special[1]}.` : `“${q}” is the ${roles(v, q)} of ${v.base}.`; } if (kind === 'mistake') return `“${q}” is not used. These are the forms of ${v.base}:`; return ''; };
    const status = computed(() => ({ empty: '', exact: `${r.value.verbs.length === 1 ? 'One verb has' : r.value.verbs.length + ' verbs have'} the form “${r.value.q}”.`, mistake: `“${r.value.q}” is not standard English. Here is what to use.`, start: `Verbs with a form that starts with “${r.value.q}”.`, none: `“${r.value.q}” is not in this list of verbs. Check the spelling, or try the first few letters.` })[r.value.kind]);
    return { ui, r, note, status, tries: ['went', 'sunk', 'lay', 'gotten', 'goed'] };
  },
  template: `<section class="view lookup" aria-labelledby="lookup-h"><h2 id="lookup-h" tabindex="-1">Look up any form</h2><p v-if="ui.missing" class="notice">“{{ui.missing}}” is not in this list of verbs. Try a search instead.</p>
  <form class="search" role="search" @submit.prevent><label for="find">Type a form, such as went</label><input id="find" type="search" v-model="ui.query" maxlength="40" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></form>
  <div class="row tries"><span>Try:</span><button v-for="t in tries" :key="t" type="button" class="btn small" @click="ui.query=t">{{t}}</button></div>
  <p role="status" class="status">{{status}}</p><div class="cards"><verb-card v-for="v in r.verbs" :key="v.id" :v="v" :note="note(v)"/></div></section>`,
};

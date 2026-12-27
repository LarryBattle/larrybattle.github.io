import { computed } from '../../../shared/vue.js';
import { pages, d, today, go, comingBack } from '../state.js';
import { start } from '../run.js';
import { when } from '../plan.js';
import { tipFor } from '../words.js';
import { Orla } from './orla.js';
export const BookView = {
  components: { Orla }, setup: () => ({ pages, d, today, when, go, start, tipFor, back: computed(() => comingBack([])), thick: computed(() => Math.min(26, 3 + pages.value.length)) }),
  template: `<div class="spread one"><section class="leaf wide"><div class="booktop"><div><h2 tabindex="-1" data-focus>My spellbook</h2><p v-if="pages.length"><b>{{pages.length}} page{{pages.length===1?'':'s'}}.</b> A word gets a page when you spell it right on two different days. It then comes back after 3 days, a week, 2 weeks, 5 weeks and 3 months.</p><p v-else>No pages yet. Spell a word right on two different days and it gets its own page here.</p><div class="lb-row"><button v-if="back.length" type="button" class="lb-main" @click="start('review',null,back.slice(0,12))">Check {{Math.min(12,back.length)}} old word{{back.length===1?'':'s'}}</button><button v-else type="button" @click="go('today')">Go to today’s words</button></div></div>
<svg class="tome" viewBox="0 0 240 130" aria-hidden="true"><path :d="'M20 '+(112-thick*2)+'h188a8 8 0 0 1 8 8v'+(thick*2-8)+'H20z'" fill="#fffdf5" stroke="#2a1747" stroke-width="3"/><path v-for="i in thick" :key="i" :d="'M24 '+(112-i*2)+'h190'" stroke="#cdbfe6" stroke-width="1"/><path :d="'M14 '+(100-thick*2)+'h202v12H20a6 6 0 0 0 0 0z'" fill="#5b2d9e" stroke="#2a1747" stroke-width="3.5"/><path d="M14 112h204v10H20a6 6 0 0 1-6-6z" fill="#5b2d9e" stroke="#2a1747" stroke-width="3.5"/><path d="M160 112v16l7-6 7 6v-16z" fill="#e8568f" stroke="#2a1747" stroke-width="2.5"/><path :d="'M110 '+(76-thick*2)+'l6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2z'" fill="#ffd968" stroke="#2a1747" stroke-width="3"/></svg></div>
<ul class="pages"><li v-for="p in pages" :key="p.id"><b class="cap" aria-hidden="true">{{[...p.w][0]}}</b><div><h3>{{p.w}}</h3><p v-if="p.s">{{p.s}}</p><p v-if="tipFor(p.w)" class="lb-small">Tip: {{tipFor(p.w)}}</p><p class="lb-small">{{p.due<=today?'Ready for a check':'Back '+when(p.due,today)}}</p></div></li></ul></section></div>`,
};

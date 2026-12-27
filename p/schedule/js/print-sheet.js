// One landscape page. Always in the document and hidden, so the browser's own Print works too.
import { computed } from '../../shared/vue.js';
import { D, ui, itemsOn, tasksOn } from './state.js';
import { monthGrid } from '../../shared/dates.js';
import { showMonth, showTime, show } from './logic/rules.js';
import { ShapeMark, weekHeads } from './parts.js';
export const PrintSheet = {
  components: { ShapeMark },
  setup: () => ({
    ui, showMonth, showTime, show, itemsOn, tasksOn, heads: computed(() => weekHeads(D.settings.first)), rows: computed(() => monthGrid(+ui.month.slice(0, 4), +ui.month.slice(5) - 1, D.settings.first)),
    tasks: computed(() => D.tasks.filter(t => t.month === ui.month && !t.day)),
  }),
  template: `<div class="sheet" aria-hidden="true" :style="{'--rows':rows.length}"><h2>{{showMonth(ui.month)}}</h2><table><thead><tr><th v-for="h in heads" :key="h">{{h}}</th></tr></thead><tbody><tr v-for="w in rows" :key="w[0]"><td v-for="d in w" :key="d"><div v-if="d.slice(0,7)===ui.month"><b>{{+d.slice(8)}}</b><p v-for="i in itemsOn(d).slice(0,4)" :key="i.set.id"><shape-mark :c="i.set.color"/>{{i.name}} {{showTime(i.time)}}</p><p v-for="t in tasksOn(d).slice(0,itemsOn(d).length>2?1:3)" :key="t.id">{{t.done?'☑':'☐'}} {{t.text}}</p></div></td></tr></tbody></table>
    <ul v-if="tasks.length"><li v-for="t in tasks.slice(0,18)" :key="t.id">{{t.done?'☑':'☐'}} {{t.text}}</li><li v-if="tasks.length>18">and {{tasks.length-18}} more</li></ul></div>`,
};

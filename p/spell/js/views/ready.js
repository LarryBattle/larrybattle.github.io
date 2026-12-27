import { computed } from '../../../shared/vue.js';
import { READY } from '../words.js';
import { addOnce, go } from '../state.js';
import { start } from '../run.js';
const groups = [...new Set(READY.map(l => l.group))].map(name => ({ name, lists: READY.filter(l => l.group === name) }));
export const ReadyPicks = {
  props: { short: Boolean },
  setup: p => ({ groups: computed(() => p.short ? [{ name: '', lists: ['misspelled', 'alike', 'g1', 'g3', 'g5', 'short-a'].map(id => READY.find(l => l.id === id)) }] : groups), begin: l => start('practice', addOnce(l.name, l.words)), look: l => go('list-' + addOnce(l.name, l.words).id), go }),
  template: `<div><div v-for="g in groups" :key="g.name" class="picks"><h3 v-if="g.name">{{g.name}}</h3><ul><li v-for="l in g.lists" :key="l.id"><button type="button" class="pickbtn" @click="begin(l)"><b>{{l.name}}</b><span>{{l.words.length}} words: {{l.about}}</span></button></li></ul></div><button v-if="short" type="button" class="link" @click="go('ready')">See all ready lists</button></div>`,
};
export const ReadyView = { components: { ReadyPicks }, template: `<div class="spread one"><section class="leaf wide"><h2 tabindex="-1" data-focus>Ready lists</h2><p>Pick one to add it to your lists and start. Schools differ, so treat the grades as a rough guide.</p><ready-picks></ready-picks></section></div>` };

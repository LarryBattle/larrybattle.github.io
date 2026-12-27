// The chosen view and nothing else: a way out, the progress bar and the stars.
import { D, S, PARTS, tasksFor, isOpen } from '../store.js';
import { VIEWS } from '../views/index.js';
const { computed, ref } = Vue;
export default {
  template: `
<div class="do">
  <div class="bar"><button class="txt" @click="S.tab='today'">Back</button><step-bar></step-bar><star-count></star-count></div>
  <p v-if="showHow&&(open.length||view.always)" class="how">{{view[D.aud].how}}</p>
  <div class="stage">
    <section v-if="!tasks.length" class="fin"><h1>Nothing planned here</h1><button class="go" @click="S.tab='plan'">Add something</button></section>
    <section v-else-if="!open.length&&!view.always" class="fin"><div v-if="kids" class="figure" v-html="kidFig(look)"></div>
      <h1>{{kids?(S.part==='evening'?'Goodnight':'You did it')+(D.name?', '+D.name:'')+'!':goalText+': done'}}</h1><p>{{doneCount}} {{doneCount===1?'star':'stars'}} earned.<template v-if="skipped.length"> Skipped {{skipped.map(label).join(', ')}}.</template></p>
      <button class="go" @click="S.tab='today'">Back to today</button></section>
    <component v-else :is="'view-'+view.id" :key="view.id+D.aud+S.part"></component>
  </div>
</div>`,
  setup() {
    const view = computed(() => VIEWS.find(v => v.id === D.view[D.aud]) ?? VIEWS[0]);
    // Instructions show for the first three visits to a view, then get out of the way.
    const k = D.aud + '-' + view.value.id, seen = D.howSeen[k] ?? 0, showHow = ref(seen < 3); D.howSeen[k] = seen + 1;
    return { view, showHow };
  },
};

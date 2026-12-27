// The reset button for a messy day: only the goal, then only one step, then the goal again.
import { open, tasks, done, doneCount } from '../store.js';
const { ref, computed, watch, onUnmounted } = Vue;
export default {
  template: `
<div class="focus">
  <transition name="swap" mode="out-in">
  <section v-if="stage==='goal'||!t" key="goal"><p role="status">{{praise||'Forget the list. This is all that matters:'}}</p><h1>{{goalText}}</h1><step-bar></step-bar>
    <template v-if="!open.length"><button class="go xl" @click="S.tab='today'">Finished</button></template>
    <template v-else-if="!praise"><button class="go xl" @click="stage='step'">Show me one thing</button><button v-if="doneCount" class="txt" @click="resetPart">Untick everything and start over</button></template></section>
  <section v-else :key="t.id">
    <p class="num">{{open.length}} left · {{t.min}} min for this step</p>
    <span class="ic" v-html="icon(t.icon)"></span><h1 aria-live="polite">{{t.name}}</h1><p v-if="t.tiny">{{t.tiny}}</p>
    <button class="go xl" @click="finish">Done</button>
    <button v-if="canDefer" class="txt" @click="later(t)">Do this later</button>
    <button v-else-if="!t.must&&!t.last" class="txt" @click="skip(t)">Skip for today</button>
  </section>
  </transition>
  <button class="txt leave" @click="S.tab='today'">Back to today</button>
</div>`,
  setup() {
    const stage = ref('goal'), praise = ref(''), t = computed(() => open.value[0]); let timer;
    // Tasks marked last stay behind every other task, even after deferral.
    const canDefer = computed(() => !t.value?.last && open.value.length > 1 && !open.value[1].last);
    function resume() {
      clearTimeout(timer);
      praise.value = '';
      stage.value = 'step';
    }
    // Undo can reopen a task during the pause or after the final celebration.
    watch(open, list => {
      if (praise.value && list.includes(finished)) resume();
    });
    let finished;
    onUnmounted(() => clearTimeout(timer));
    return { stage, praise, t, canDefer, finish() {
      finished = t.value;
      done(finished);
      stage.value = 'goal';
      praise.value = open.value.length ? `Good. ${doneCount.value} of ${tasks.value.length} done.` : 'You got there.';
      if (open.value.length) timer = setTimeout(resume, 1700);
    } };
  },
};

// Plays one lesson. Used on the lesson page and inside "How does this work?".
import { ref, computed, watch, nextTick, reactive } from '../../../shared/vue.js';
import { LESSONS } from '../lessons.js';
import { Rich } from './bits.js';
import { MODELS } from './models.js';
import { Play } from './play.js';
import { cleanOrder } from '../orders.js';
import { oneOrder } from '../state.js';
export const Lesson = {
  components: { Rich, Play, ...Object.fromEntries(Object.entries(MODELS).map(([k, v]) => ['m-' + k, v])) },
  props: { topic: String, at: { default: 0 }, small: Boolean }, emits: ['at', 'done'],
  setup(p, { emit }) {
    const steps = computed(() => LESSONS[p.topic]), i = ref(Math.min(p.at, steps.value.length - 1)), step = computed(() => steps.value[i.value]), head = ref(null), trial = ref(null), tried = ref(false);
    watch(step, s => { tried.value = s.view?.[0] === 'versus' && !s.view[1].cut; trial.value = s.try ? reactive(oneOrder(cleanOrder(s.try))) : null; }, { immediate: true });
    const go = async v => { i.value = v; emit('at', v); await nextTick(); head.value?.focus(); };
    return { steps, i, step, tried, head, trial, go, emit };
  },
  template: `<div class="lesson"><ol class="crumbs" aria-label="Steps"><li v-for="(s,k) in steps" :key="k"><button type="button" :aria-current="k===i?'step':null" :aria-label="'Step '+(k+1)+': '+s.h" @click="go(k)">{{k+1}}</button></li></ol>
    <div class="lesson-body"><div class="lesson-say"><h3 ref="head" tabindex="-1">{{step.h}}</h3><p v-for="t in step.say" :key="t"><rich :t="t"/></p></div>
    <div class="lesson-do"><play v-if="trial&&trial.i<1" :key="topic+i" :set="trial" small @next="emit('done')"/><p v-else-if="trial" class="after">Lesson done. You can go back over any step.</p><template v-else><div class="lesson-do" @click="tried=true"><component :is="'m-'+step.view[0]" :key="topic+i" v-bind="step.view[1]"/></div><div v-if="step.after" role="status"><p v-if="tried" class="after"><rich :t="step.after"/></p><button v-else type="button" class="link" @click="tried=true">Show what to notice</button></div></template></div></div>
    <div class="acts"><button v-if="i" type="button" class="btn" @click="go(i-1)">Back</button><button v-if="i<steps.length-1" type="button" class="go" @click="go(i+1)">Next step</button><slot v-else></slot></div></div>`,
};

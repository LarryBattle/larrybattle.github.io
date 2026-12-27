import { computed } from '../../../shared/vue.js';
import { data } from '../state.js';
import { TOPICS, topicById, topicState, STATE } from '../skills.js';
import { Lesson } from '../parts/lesson.js';
import { Rich } from '../parts/bits.js';
import { LESSONS } from '../lessons.js';
export const Learn = {
  components: { Lesson, Rich }, props: { topic: { default: '' } }, emits: ['share-lesson'],
  setup(p) {
    const t = computed(() => topicById(p.topic)), note = (id, more) => { data.lessons[id] = { at: 0, done: false, ...data.lessons[id], ...more }; };
    return { TOPICS, LESSONS, STATE, t, data, note, state: x => topicState(data.cards, x), at: id => data.lessons[id]?.done ? 0 : data.lessons[id]?.at ?? 0, after: computed(() => TOPICS[TOPICS.indexOf(t.value) + 1]) };
  },
  template: `<div class="view"><template v-if="t"><p class="up"><a href="#learn">All lessons</a></p><h2 class="view-h" tabindex="-1">{{t.name}}</h2>
      <section class="card"><lesson :key="t.id" :topic="t.id" :at="at(t.id)" @at="note(t.id,{at:$event})" @done="note(t.id,{done:true})"><a class="go" :href="'#practice/'+t.id">Practice with 5 orders</a><a v-if="after" class="btn" :href="'#learn/'+after.id">Next lesson: {{after.name}}</a></lesson></section><p><button type="button" class="link" @click="$emit('share-lesson',t.id)">Share this lesson</button></p></template>
    <template v-else><h2 class="view-h" tabindex="-1">Lessons</h2><p class="lead">Six short lessons, in order. Each takes about three minutes and has something to move.</p>
      <ol class="path"><li v-for="(x,i) in TOPICS" :key="x.id"><a :href="'#learn/'+x.id"><span class="no" aria-hidden="true">{{i+1}}</span><span class="path-t"><b>{{x.name}}</b><span>{{x.short.includes('7/3')?'':x.short}}<rich v-if="x.short.includes('7/3')" t="Switch between {7/3} and {2 1/3}"/></span></span><span class="state" :data-s="state(x)">{{data.lessons[x.id]?.done?'Lesson read':data.lessons[x.id]?.at?'Step '+(data.lessons[x.id].at+1)+' of '+LESSONS[x.id].length:'Start'}}</span></a></li></ol></template></div>`,
};

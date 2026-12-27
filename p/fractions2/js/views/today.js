import { computed, ref, onMounted, onUnmounted } from '../../../shared/vue.js';
import { data, openShop, startPractice, finishedSet, next } from '../state.js';
import { TOPICS, topicState, topicById, topicOf, STATE } from '../skills.js';
import { RECIPES } from '../recipes.js';
import { today } from '../../../shared/dates.js';
import { Play } from '../parts/play.js';
import { Charlie, Food } from '../parts/art.js';
import { Lesson } from '../parts/lesson.js';
export const Tally = { props: { set: Object }, setup: () => ({ words: { first: 'on your own', helped: 'with some help', shown: 'answer shown' }, topicOf }), template: `<ol class="tally"><li v-for="(m,i) in set.marks" :key="i" :class="m"><b>{{topicOf(set.orders[i].skill).name}}</b> <span>{{words[m]}}</span></li></ol>` };
const Opened = { components: { Food }, props: { set: Object }, setup: p => ({ list: computed(() => RECIPES.filter(r => p.set.opened.includes(r.id))) }), template: `<p v-for="r in list" :key="r.id" class="opened"><food :id="r.id"/><span>New recipe: <a :href="'#recipes/'+r.id">{{r.name}}</a></span></p>` };
export const Today = {
  components: { Play, Charlie, Tally, Opened }, emits: ['how', 'send'],
  setup() {
    openShop(); const now = ref(today()), look = () => { if (!document.hidden) { now.value = today(); openShop(); } };
    onMounted(() => document.addEventListener('visibilitychange', look)); onUnmounted(() => document.removeEventListener('visibilitychange', look));
    const d = computed(() => data.daily), ahead = computed(() => TOPICS.find(t => topicState(data.cards, t) === 'shaky') ?? TOPICS.find(t => ['new', 'getting'].includes(topicState(data.cards, t))));
    return { d, now, done: computed(() => finishedSet(d.value)), ahead, STATE, state: t => topicState(data.cards, t), reopen: () => openShop(true), more() { startPractice(); location.hash = '#practice'; } };
  },
  template: `<div class="view"><h2 class="view-h" :class="{'lb-sr':!done}" tabindex="-1">Today's orders</h2>
    <p v-if="d.date!==now&&!done" class="strip">These are from an earlier day. Finish them, or <button type="button" class="link" @click="reopen">start today's orders</button>.</p>
    <play v-if="!done" :set="d" @how="$emit('how',$event)" @send="$emit('send',$event)"/>
    <section v-else class="closed"><charlie mood="cheer"/><div><h3>All {{d.orders.length}} served</h3><tally :set="d"/><opened :set="d"/>
      <p v-if="ahead">Next on the path: <b>{{ahead.name}}</b>. <span class="soft">{{STATE[state(ahead)]}}.</span></p><p v-else>Every topic is solid. You have finished what this bakery teaches. Come back now and then if you want to keep it fresh.</p>
      <div class="lb-row"><a v-if="ahead" class="go" :href="'#learn/'+ahead.id">Open that lesson</a><button type="button" class="btn" @click="more">Five more orders</button><a class="btn" href="#recipes">Scale a recipe</a></div><p class="soft">Today's set is done. A new one is made tomorrow.</p></div></section></div>`,
};
export const Practice = {
  components: { Play, Charlie, Tally, Opened }, props: { topic: { default: '' } }, emits: ['how', 'send'],
  setup(p) {
    const cur = data.practice; if (!cur || cur.topic !== p.topic || finishedSet(cur)) startPractice(p.topic);
    return { d: computed(() => data.practice), done: computed(() => finishedSet(data.practice)), t: computed(() => topicById(p.topic)), again: () => startPractice(p.topic) };
  },
  template: `<div class="view"><h2 class="view-h" tabindex="-1">{{t?t.name+': practice':'More orders'}}</h2><play v-if="!done" :set="d" @how="$emit('how',$event)" @send="$emit('send',$event)"/>
    <section v-else class="closed"><charlie mood="cheer"/><div><h3>Practice done</h3><tally :set="d"/><opened :set="d"/><div class="lb-row"><button type="button" class="go" @click="again">Five more</button><a class="btn" href="#progress">See progress</a><a class="btn" href="#today">Back to today</a></div></div></section></div>`,
};
export const Shared = {
  components: { Play, Charlie, Tally, Lesson }, emits: ['how', 'send'],
  setup() { const d = computed(() => data.shared), reading = ref(!!d.value.topic && !d.value.orders.length); return { d, reading, t: computed(() => topicById(d.value.topic)), done: computed(() => finishedSet(d.value)), again() { Object.assign(d.value, { i: -1, marks: [] }); next(d.value); } }; },
  template: `<div class="view"><p class="strip">Someone shared this with you. It does not change your own orders or progress. <a href="#today">Go to my orders</a></p><h2 class="view-h" tabindex="-1">{{d.title||(d.orders.length?'A shared order':'A shared lesson')}}</h2><p v-if="d.by" class="soft">From {{d.by}}</p>
    <div v-if="t&&!reading&&!done&&!d.i" class="strip">This set starts with a lesson: <button type="button" class="link" @click="reading=true">{{t.name}}</button></div>
    <section v-if="reading" class="card"><lesson :topic="t.id"><button v-if="d.orders.length" type="button" class="go" @click="reading=false">Go to the orders</button><a v-else class="go" :href="'#practice/'+t.id">Practice this</a></lesson></section>
    <play v-else-if="!done" :set="d" @how="$emit('how',$event)" @send="$emit('send',$event)"/>
    <section v-else class="closed"><charlie mood="cheer"/><div><h3>Served</h3><tally :set="d"/><div class="lb-row"><a class="go" href="#today">Try today's orders</a><button type="button" class="btn" @click="again">Do it again</button><a class="btn" href="#make">Make your own order</a></div></div></section></div>`,
};

// The way in for newcomers: three questions, one tap each. Look, length, start.
// People who have started a session before go straight to the overview. "How it works" brings this back.
import { ref, computed, nextTick, onMounted, onUnmounted } from '../../../shared/vue.js';
import { EXPERIENCES } from '../experiences/index.js';
import { data, pattern, experience, lengthName } from '../state.js';
import { FIRST_LENGTHS } from '../data/patterns.js';
import { showTiles, gpu } from '../core/painter.js';
import { Demo } from './intro.js';
export const Steps = {
  components: { Demo }, emits: ['start', 'skip'],
  setup() {
    const host = ref(null), title = ref(null), step = ref(1); let stop;
    onMounted(() => { if (gpu.ok) stop = showTiles(host.value, EXPERIENCES.map((exp, i) => ({ exp, canvas: host.value.querySelectorAll('canvas')[i] })), () => ({ pattern: pattern.value, selected: data.experience })); });
    onUnmounted(() => stop?.());
    // Moving the focus to the question lets screen readers read it, and keeps the keyboard in the right place.
    async function go(n) { step.value = n; await nextTick(); title.value?.focus({ preventScroll: true }); }
    const ask = computed(() => [
      ['What would you like to look at?', 'This is a guided breathing exercise to help you feel calmer. Every scene works the same way, so tap any one.'],
      ['How long do you have?', 'You can stop at any time.'],
      ['Here is how to breathe', experience.value.how],
    ][step.value - 1]);
    return {
      host, title, step, ask, go, data, pattern, experience, lengthName, EXPERIENCES, FIRST_LENGTHS,
      look(e) { data.experience = e.id; go(2); }, length(m) { data.minutes = m; go(3); },
    };
  },
  template: `<section class="overview steps" :class="'step-'+step" aria-label="Get started">
  <header class="ask">
    <div class="ask-bar"><button v-if="step>1" type="button" @click="go(step-1)"><span aria-hidden="true">‹</span> Back</button><p>Step {{step}} of 3</p><button type="button" class="ask-skip" @click="$emit('skip')">Skip the steps</button></div>
    <div class="ask-track" aria-hidden="true"><i v-for="n in 3" :key="n" :class="{on:n<=step}"></i></div>
    <h2 ref="title" tabindex="-1">{{ask[0]}}</h2><p class="ask-more">{{ask[1]}}</p>
  </header>
  <div class="steps-body">
    <div class="tiles" ref="host" :inert="step>1">
      <button v-for="(e,i) in EXPERIENCES" :key="e.id" type="button" class="tile" :class="{on:data.experience===e.id}" :style="{background:e.color}" @click="look(e)">
        <canvas aria-hidden="true"></canvas>
        <span class="tile-text"><span class="tile-name">{{e.name}}</span><span class="tile-what">{{e.what}}</span><span v-if="!i" class="first-pick">Good first pick</span></span>
      </button>
    </div>
    <div v-if="step===2" class="over"><div class="lengths">
      <button v-for="l in FIRST_LENGTHS" :key="l.minutes" type="button" :class="{best:l.best}" @click="length(l.minutes)"><b>{{lengthName(l.minutes)}}</b><span>{{l.note}}</span></button>
    </div></div>
    <div v-if="step===3" class="over"><div class="ready">
      <demo :pace="pattern"></demo>
      <div><button type="button" class="go" @click="$emit('start')">Start<small>{{experience.name}}, {{lengthName(data.minutes)}}</small></button>
      <p>Sound will play, so check your volume.</p><p>If you feel dizzy, stop and breathe normally.</p></div>
    </div></div>
  </div>
</section>`,
};

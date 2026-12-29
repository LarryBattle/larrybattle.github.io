// The overview: all the experiences breathing together at the chosen pace, and the dock that starts a session.
import { ref, onMounted, onUnmounted, computed } from '../../../shared/vue.js';
import { EXPERIENCES } from '../experiences/index.js';
import { data, pattern, experience, lengthName } from '../state.js';
import { LENGTHS } from '../data/patterns.js';
import { showTiles, gpu } from '../core/painter.js';
import { session, active } from '../core/session.js';
import { label, clock } from '../core/breath.js';
export const Overview = {
  props: { sound: String }, emits: ['start', 'resume', 'end', 'panel'],
  setup() {
    const host = ref(null); let stop;
    onMounted(() => { if (gpu.ok) stop = showTiles(host.value, EXPERIENCES.map((exp, i) => ({ exp, canvas: host.value.querySelectorAll('canvas')[i] })), () => ({ pattern: pattern.value, selected: data.experience })); });
    onUnmounted(() => stop?.());
    const held = computed(() => active());
    return { host, EXPERIENCES, LENGTHS, data, pattern, experience, lengthName, label, clock, session, held };
  },
  template: `<section class="overview" aria-label="Choose an experience">
  <div class="tiles" ref="host">
    <button v-for="e in EXPERIENCES" :key="e.id" type="button" class="tile" :class="{on:data.experience===e.id}" :aria-pressed="data.experience===e.id" :style="{background:e.color}" @click="data.experience=e.id">
      <canvas aria-hidden="true"></canvas>
      <span class="tile-text"><span class="tile-verb">{{e.verb}}</span><span class="tile-name">{{e.name}}</span><span class="tile-line"><span>{{e.line}}</span></span></span>
    </button>
  </div>
  <div class="dock">
    <button type="button" class="pick" @click="$emit('panel','pace')"><small>Pace</small><b>{{label(pattern)}}</b></button>
    <label class="pick"><small>Length</small><select v-model.number="data.minutes" :disabled="held"><option v-for="m in LENGTHS" :key="m" :value="m">{{lengthName(m)}}</option></select></label>
    <button type="button" class="pick" @click="$emit('panel','sound')"><small>Sound</small><b>{{sound}}</b></button>
    <button type="button" class="pick pick-small" @click="$emit('panel','settings')"><small>More</small><b>Settings</b></button>
    <div v-if="held" class="go-two"><button type="button" class="end" @click="$emit('end')">End</button><button type="button" class="go" @click="$emit('resume')">Resume<small v-if="session.left">{{clock(session.left)}} left</small></button></div>
    <button v-else type="button" class="go" @click="$emit('start')">Start<small>{{experience.name}}, {{lengthName(data.minutes)}}</small></button>
  </div>
</section>`,
};

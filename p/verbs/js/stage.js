// The time line. Dot waits in the present with the base form, then carries it to where the action happens.
import { ref, computed, watch } from '../../shared/vue.js';
import { SCENES, dot } from './art.js';
import { animate, reduced } from '../../shared/motion.js';
const art = Object.fromEntries(Object.entries(SCENES).map(([k, template]) => [k, { template }]));
const moods = Object.fromEntries(['ready', 'happy', 'oops'].map(m => [m, { template: dot(m) }]));
export const DotFace = { props: { mood: { default: 'ready' } }, setup: p => ({ is: computed(() => moods[p.mood] ?? moods.ready) }), template: '<component :is="is" class="dot-svg"/>' };
export const TimeLine = {
  components: { DotFace, PastArt: art.past, PresentArt: art.present, FutureArt: art.future },
  props: { base: String, form: String, era: String, mood: { default: 'ready' }, small: Boolean },
  setup(p) {
    const label = ref(p.form || p.base), box = ref(null); let turn = 0;
    // The word changes when Dot arrives. With reduced motion it is changed at once.
    watch(() => [p.base, p.form, p.era], async () => {
      const mine = ++turn; if (!p.form) { label.value = p.base; return; }
      if (!reduced()) await new Promise(r => setTimeout(r, p.era === 'present' ? 250 : 750)); if (mine !== turn) return;
      label.value = p.form; animate(box.value, [{ transform: 'scale(1)' }, { transform: 'scale(1.22) rotate(-3deg)' }, { transform: 'scale(1)' }], 320);
    });
    return { label, box };
  },
  template: `<div class="stage" :class="{small}" :data-era="era||'wait'" aria-hidden="true">
    <div class="era past"><past-art/><b>Past</b></div><div class="era present"><present-art/><b>Present</b></div><div class="era future"><future-art/><b>Future</b></div>
    <div class="rail"></div><div class="trail"></div>
    <div class="dot"><span class="parcel" ref="box">{{label}}</span><dot-face :mood="mood"/></div></div>`,
};

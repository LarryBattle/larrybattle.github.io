// A running session: the scene, its Hud, and controls that fade while you breathe.
import { ref, computed, onMounted, onUnmounted, watch } from '../../../shared/vue.js';
import { EXPERIENCES } from '../experiences/index.js';
import { data, experience } from '../state.js';
import { showStage, pointer, gpu, onFrame } from '../core/painter.js';
import { session, now, pause, resume, nudge, active } from '../core/session.js';
import { WORDS, label, clock } from '../core/breath.js';
export const Stage = {
  props: { busy: Boolean }, emits: ['overview', 'again', 'panel', 'felt'],
  setup(props, { emit }) {
    const root = ref(null), orb = ref(null), bar = ref(null), shown = ref(true), felt = ref(''); let stop = [], timer = 0, down = null;
    const show = (ms = 3500) => { shown.value = true; clearTimeout(timer); timer = setTimeout(() => { if (session.status === 'run' && !root.value?.querySelector('.controls:focus-within :focus-visible')) shown.value = false; }, ms); };
    const toggle = () => session.status === 'paused' ? resume() : pause();
    function step(by) { const i = EXPERIENCES.indexOf(experience.value); data.experience = EXPERIENCES[(i + by + EXPERIENCES.length) % EXPERIENCES.length].id; show(); }
    const place = e => { const r = root.value.getBoundingClientRect(), u = Math.min(r.width, r.height); pointer.x = (e.clientX - r.left - r.width / 2) / u; pointer.y = -(e.clientY - r.top - r.height / 2) / u; return u; };
    const touch = {
      down(e) { if (e.button) return; place(e); pointer.down = true; down = { x: e.clientX, y: e.clientY, at: e.timeStamp, moved: 0 }; e.currentTarget.setPointerCapture(e.pointerId); },
      move(e) {
        const u = place(e);
        if (down) { const dx = e.clientX - down.x, dy = e.clientY - down.y; down.x = e.clientX; down.y = e.clientY; down.moved += Math.hypot(dx, dy); pointer.turn += dx / u * 2.6; pointer.tilt = Math.max(-1, Math.min(1, pointer.tilt + dy / u * 1.6)); }
        else if (e.clientY > innerHeight - 140) show();
      },
      up(e) {
        const tap = down && down.moved < 10 && e.timeStamp - down.at < 350; down = null; pointer.down = false;
        if (!tap || !active()) return; if (experience.value.tap === 'pause') { toggle(); show(); } else if (shown.value && session.status === 'run') shown.value = false; else show();
      },
      wheel(e) { pointer.zoom = Math.max(.6, Math.min(2, pointer.zoom * Math.exp(-e.deltaY * .001))); },
    };
    function keys(e) {
      if (props.busy || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('dialog')) return;
      const typing = e.target.closest('button,select,input,a');
      const act = { Escape: () => emit('overview'), ArrowLeft: () => step(-1), ArrowRight: () => step(1), '-': () => nudge(-1), '+': () => nudge(1), '=': () => nudge(1), f: full, ' ': () => !typing && active() && toggle() }[e.key];
      if (!act) { if (e.key === 'Tab') show(8000); return; } if (e.key === ' ' && typing) return; e.preventDefault(); act(); show();
    }
    const canFull = !!document.documentElement.requestFullscreen;
    function full() { if (!canFull) return; document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => { }); }
    onMounted(() => { stop = [onFrame(() => { if (bar.value) bar.value.style.transform = `scaleX(${now.journey})`; }), showStage(root.value, () => experience.value), onFrame(() => { if (orb.value) orb.value.style.transform = `scale(${.4 + .6 * now.level})`; })]; addEventListener('keydown', keys); show(); root.value.focus({ preventScroll: true }); });
    onUnmounted(() => { stop.forEach(f => f()); clearTimeout(timer); removeEventListener('keydown', keys); if (document.fullscreenElement) document.exitFullscreen(); });
    watch(() => session.status, s => { if (s === 'settle') felt.value = ''; show(s === 'settle' ? 6000 : 3500); });
    const ready = computed(() => Math.ceil(session.settle));
    const word = computed(() => WORDS[session.side]);
    return { root, orb, bar, ready, shown, felt, gpu, exp: experience, EXPERIENCES, data, session, word, label, clock, touch, toggle, step, nudge, show, full, canFull, choose(f) { felt.value = f; emit('felt', f); } };
  },
  template: `<section ref="root" class="stage" tabindex="-1" :aria-label="exp.name" :class="{quiet:!shown,plain:exp.plain}" :style="{background:exp.color}">
  <div v-if="gpu.plain||exp.plain" class="plain-orb" ref="orb" aria-hidden="true"></div>
  <div class="touch" @pointerdown="touch.down" @pointermove="touch.move" @pointerup="touch.up" @pointercancel="touch.up" @wheel.passive="touch.wheel"></div>
  <component :is="exp.Hud" v-if="session.status==='run'||session.status==='paused'" :key="exp.id" :session="session" :word="word" :class="{dim:session.status==='paused'}"></component>
  <div v-if="data.progress&&(session.status==='run'||session.status==='paused')" class="progress" :class="{faint:exp.sound}">
    <div v-if="session.of" class="track" role="progressbar" aria-label="Session progress" aria-valuemin="0" :aria-valuemax="session.of" :aria-valuenow="session.rounds" :style="session.of<=40?{'--n':session.of}:null" :class="{ticks:session.of<=40}"><i ref="bar"></i></div>
    <p>Round {{session.rounds+1}}<template v-if="session.of"> of {{session.of}}</template></p></div>
  <div v-if="session.status==='settle'" class="settle" role="status"><h2>Breathe all the way out</h2><p>{{exp.how}}</p><p aria-hidden="true">Starting in {{ready}}</p></div>
  <div v-if="session.status==='paused'" class="settle" role="status"><h2>Paused</h2></div>
  <div v-if="session.status==='done'" class="finish">
    <h2 role="status">{{session.rounds}} {{session.rounds===1?'round':'rounds'}}, {{clock(session.seconds)}}</h2>
    <template v-if="!felt"><p>How do you feel?</p><div class="feel"><button type="button" @click="choose('calmer')">Calmer</button><button type="button" @click="choose('same')">The same</button><button type="button" @click="choose('worse')">Uneasy</button></div></template>
    <p v-else-if="felt==='worse'">Breathe normally for a while. Next time, try Short box or No empty hold under Pace.</p>
    <p v-else>Saved. Take one normal breath before you get up.</p>
    <div class="feel"><button type="button" class="main" @click="$emit('again')">Go again</button><button type="button" @click="$emit('overview')">Overview</button></div>
  </div>
  <div v-if="session.status!=='done'" class="controls" @pointerdown="show(6000)">
    <button type="button" class="c-wide" @click="$emit('overview')">Overview</button>
    <div class="c-group" role="group" aria-label="Experience"><button type="button" aria-label="Previous experience" @click="step(-1)">‹</button><button v-for="e in EXPERIENCES" :key="e.id" type="button" class="c-exp" :aria-pressed="e.id===exp.id" @click="data.experience=e.id">{{e.name}}</button><b class="c-now" aria-hidden="true">{{exp.name}}</b><button type="button" aria-label="Next experience" @click="step(1)">›</button></div>
    <div class="c-group" role="group" aria-label="Pace"><button type="button" aria-label="Shorter breaths" @click="nudge(-1)">−</button><span class="c-pace" role="status">{{label(session.next||session.pattern)}}<small v-if="session.next">next round</small></span><button type="button" aria-label="Longer breaths" @click="nudge(1)">+</button></div>
    <button type="button" @click="$emit('panel','sound')">Sound</button>
    <button v-if="canFull" type="button" class="c-full" @click="full">Full screen</button>
    <button type="button" class="c-main" @click="toggle">{{session.status==='paused'?'Resume':'Pause'}}<small v-if="session.left">{{clock(session.left)}}</small></button>
  </div>
</section>`,
};

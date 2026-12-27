// Large steps, timers and a screen that stays on.
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from '../../../shared/vue.js';
import { data, find, startTimer, stopTimer, countdown, like } from '../state.js';
import { lineText, timers, notes } from '../recipes.js';
import { DishArt, BaoArt } from '../parts.js';
import { animate } from '../../../shared/motion.js';
export const CookView = {
  components: { DishArt, BaoArt }, props: { id: String, n: Number }, emits: ['go'],
  setup(p, { emit }) {
    const r = computed(() => find(p.id)), n = computed(() => p.n || (data.cook.id === p.id && data.cook.n) || r.value?.serves || 2), awake = ref(''), el = ref(null); let lock = null;
    if (data.cook.id !== p.id) data.cook = { id: p.id, step: 0, n: n.value }; else data.cook.n = n.value;
    const steps = computed(() => r.value ? [...(r.value.ahead ? [{ kind: 'ahead', text: r.value.ahead }] : []), { kind: 'get' }, ...r.value.steps.map((text, i) => ({ kind: 'step', n: i + 1, text })), { kind: 'done' }] : []);
    const at = computed(() => Math.max(0, Math.min(steps.value.length - 1, data.cook.step))), now = computed(() => steps.value[at.value]);
    async function go(x) { const to = at.value + x; if (to < 0 || to >= steps.value.length) return; data.cook.step = to; await nextTick(); el.value?.querySelector('.now')?.focus({ preventScroll: true }); el.value?.scrollIntoView({ block: 'start' }); animate(el.value?.querySelector('.now'), [{ transform: `translateX(${x * 40}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], 220); }
    const key = e => { if (e.target.closest('input,select,textarea,dialog') || e.altKey || e.ctrlKey || e.metaKey) return; if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } };
    async function hold() { if (!('wakeLock' in navigator)) { awake.value = 'This browser cannot keep the screen on.'; return; } if (document.hidden || (lock && !lock.released)) return; try { lock = await navigator.wakeLock.request('screen'); awake.value = 'The screen will stay on while you cook.'; lock.addEventListener('release', () => { if (!document.hidden) awake.value = 'The screen may turn off.'; }); if (gone) lock.release(); } catch { awake.value = 'The screen could not be kept on. A low battery can cause this.'; } }
    let gone = false; const back = () => !document.hidden && hold();
    onMounted(() => { addEventListener('keydown', key); document.addEventListener('visibilitychange', back); hold(); }); onUnmounted(() => { gone = true; removeEventListener('keydown', key); document.removeEventListener('visibilitychange', back); lock?.release?.().catch(() => { }); });
    return { r, n, data, awake, el, steps, at, now, go, like, timers, notes, lines: computed(() => r.value.items.map(i => lineText(i, n.value / r.value.serves, data.set.units))), begin: t => startTimer(t.label, t.seconds, r.value.name), leave() { data.cook = { id: '', step: 0, n: 0 }; emit('go', 'today'); } };
  },
  template: `<div ref="el" class="cook"><section v-if="!r" class="card"><h2 tabindex="-1">Recipe not found</h2><a href="#recipes">See all recipes</a></section><template v-else>
    <div class="top"><div><h2 tabindex="-1">{{r.name}}</h2><p>{{n}} {{n===1?'portion':'portions'}}. {{awake}}</p></div><button type="button" class="btn" @click="leave">Close</button></div>
    <div class="pan card"><progress :value="at+1" :max="steps.length" :aria-label="'Part '+(at+1)+' of '+steps.length"></progress>
      <div class="now" tabindex="-1" :key="at"><template v-if="now.kind==='ahead'"><h3>The day before</h3><p class="say">{{now.text}}</p></template>
      <template v-else-if="now.kind==='get'"><h3>Get these ready</h3><ul class="ready"><li v-for="l in lines"><label class="tick"><input type="checkbox"> {{l}}</label></li></ul><ul class="lb-small care"><li v-for="x in notes(r)">{{x}}</li></ul></template>
      <template v-else-if="now.kind==='step'"><h3>Step {{now.n}} of {{r.steps.length}}</h3><p class="say">{{now.text}}</p><div class="acts"><button v-for="t in timers(now.text)" type="button" class="btn timer" @click="begin(t)">Start a timer: {{t.label.replace(/ to \\d+/,'')}}</button></div></template>
      <div v-else class="finish"><dish-art :r="r"/><div><h3>Ready to eat</h3><p>Chill leftovers within 2 hours.</p><p>Would you make it again? Liked meals come up more often.</p><button type="button" class="btn" :aria-pressed="data.fav.includes(r.id)" @click="like(r.id)">{{data.fav.includes(r.id)?'Liked':'Like it'}}</button></div></div></div>
      <div class="turn"><button type="button" class="btn" :disabled="at===0" @click="go(-1)">Back</button><button v-if="at<steps.length-1" type="button" class="btn main" @click="go(1)">Next</button><button v-else type="button" class="btn main" @click="leave">Done</button></div></div>
    <details v-if="now.kind==='step'" class="card"><summary>Ingredients</summary><ul class="ing"><li v-for="l in lines">{{l}}</li></ul></details></template></div>`,
};
export const TimerBar = {
  setup: () => ({ data, countdown, stopTimer }),
  template: `<div v-if="data.timers.length" class="timers"><div v-for="t in data.timers" :key="t.id" :class="{rang:t.rang}"><span><b class="clock">{{countdown(t)}}</b> {{t.label}}, {{t.meal}}</span><span role="alert"><template v-if="t.rang">Time is up</template></span><button type="button" @click="stopTimer(t.id)" :aria-label="'Stop the timer for '+t.label">Stop</button></div></div>`,
};

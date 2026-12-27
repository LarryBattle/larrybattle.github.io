// Talk me through it: put the phone down and listen.
import { S, kids, open, done, later, say, hush, canSpeak } from '../store.js';
const { ref, computed, watch, onUnmounted } = Vue;
export default {
  id: 'coach', icon: 'note',
  kids: { name: 'Captain says', trouble: 'I can’t read it all!', how: 'Press start and listen. Tap anywhere when it’s done.' },
  adult: { name: 'Talk me through it', trouble: 'I end up scrolling on my phone.', how: 'Press start, put the phone down, and listen.' },
  css: `
.coach{min-height:100%;width:100%;border:0;border-radius:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:20px 16px;text-align:center;background:var(--hi);color:var(--hi-ink);font-weight:500}
.coach .waves{display:flex;gap:9px;align-items:center;height:110px}.coach .waves i{width:14px;border-radius:9px;background:currentColor;height:22%}
.coach.live .waves i{animation:wave 1s infinite alternate ease-in-out}@keyframes wave{to{height:100%}}
.coach .t{font-size:clamp(64px,22vw,110px);font-weight:800;line-height:1}`,
  template: `
<section v-if="!live" class="coach"><div class="waves"><i v-for="h in [30,60,100,70,40]" :style="{height:h+'%'}"></i></div>
  <h1>{{kids?'Ready, crew?':open.length+' steps, about '+work+' min'}}</h1><p v-if="!canSpeak">This browser has no voice, so the steps will show on screen instead.</p><p v-else>Turn your sound on.</p><button class="go xl" @click="start">Start</button></section>
<section v-else class="coach live" @click="kids&&next()"><div class="waves"><i v-for="d in 5" :style="{animationDelay:d*-.31+'s'}"></i></div>
  <h1 aria-live="polite">{{t.name}}</h1><p class="t num">{{left>0?Math.floor(left/60)+':'+String(left%60).padStart(2,'0'):'Time'}}</p>
  <button class="go xl" @click.stop="next">Done, next</button><div class="row mid"><button @click.stop="speak">Say it again</button><button @click.stop="stop">Stop</button></div></section>`,
  setup() {
    const live = ref(false), since = ref(0), t = computed(() => open.value[0]); let told = {};
    const left = computed(() => t.value ? t.value.min * 60 - Math.max(0, Math.floor((S.now - since.value) / 1000)) : 0);
    const speak = () => t.value && say((kids.value ? 'Captain says: ' : '') + t.value.name + '. ' + (kids.value ? t.value.tiny ?? '' : t.value.min + (t.value.min === 1 ? ' minute.' : ' minutes.')), true);
    const begin = () => { since.value = S.now = Date.now(); told = {}; speak(); };
    const next = () => done(t.value);
    let lock; const awake = async () => { try { lock = await navigator.wakeLock?.request('screen'); } catch {} };
    const stop = () => { live.value = false; hush(); lock?.release?.(); lock = null; };
    watch(() => t.value?.id, id => { if (live.value) id ? begin() : (say(kids.value ? 'Great work, crew. All done.' : 'That’s everything.', true), live.value = false); });
    watch(left, s => {
      if (!live.value || !t.value) return;
      if (s <= 60 && s > 50 && t.value.min > 2 && !told.minute) { told.minute = 1; say('One minute left.', true); }
      if (s <= 0 && !told.end) {
        told.end = 1;
        // Kids get to finish. Adults are moved along, and the open step comes round again.
        if (kids.value || open.value.length === 1 || t.value.last) say('Time. Tap when it’s done.', true); else later(t.value);
      }
    });
    onUnmounted(() => { lock?.release?.(); if (live.value) hush(); });
    return { live, t, left, speak, next, stop, canSpeak, start() { live.value = true; awake(); begin(); } };
  },
};

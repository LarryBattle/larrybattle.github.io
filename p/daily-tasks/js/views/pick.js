// Pick for me: takes the deciding away. Kids spin a wheel, adults say how long they have.
import { open, done, later, S } from '../store.js';
const { ref, computed, watch, onUnmounted } = Vue;
const COLORS = ['var(--bed)', 'var(--bath)', 'var(--kit)', 'var(--desk)', 'var(--door)', 'var(--hi)'];
export default {
  id: 'pick', icon: 'ball',
  kids: { name: 'Spin the wheel', trouble: 'I don’t know what to do first!', how: 'Spin. Do what it lands on.' },
  adult: { name: 'I’ve got 10 minutes', trouble: 'I can’t decide what to do.', how: 'Say how long you have. Get what fits.' },
  css: `
.wheel{position:relative;width:min(84vw,44vh,360px);margin:auto;aspect-ratio:1}
.wheel>svg{width:100%;height:100%;transition:transform 2.2s cubic-bezier(.15,.8,.2,1)}
.wheel::after{content:"";position:absolute;left:50%;top:-6px;translate:-50%;border:16px solid transparent;border-top:28px solid var(--ink)}
.gotit{display:grid;justify-items:center;gap:10px}.gotit .ic{width:min(40vw,24vh);aspect-ratio:1}
.times{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.times button{min-height:60px;font-size:18px;padding:2px;white-space:nowrap}.count{font-size:clamp(56px,19vw,96px);font-weight:800;line-height:1.1}.times button[aria-pressed=true]{background:var(--ink);color:var(--bg)}`,
  template: `
<section v-if="kids" class="pad gap mid-text">
  <div v-if="won&&!spinning" class="gotit"><span class="ic" v-html="icon(won.icon)"></span><h1 aria-live="polite">{{won.name}}</h1></div>
  <div v-else class="wheel"><svg viewBox="-100 -100 200 200" :style="{transform:'rotate('+turn+'deg)'}" aria-hidden="true"><g v-for="(t,i) in on" :key="t.id"><path :d="slice(i)" :fill="COLORS[i%6]" stroke="var(--ink)" stroke-width="3"/><g :transform="'rotate('+(i+.5)*360/on.length+') translate(-19 -82)'"><svg width="38" height="38" viewBox="0 0 64 64" v-html="icon(t.icon)"></svg></g></g><circle r="14" fill="var(--ink)"/></svg></div>
  <template v-if="won&&!spinning"><button class="go xl" @click="done(won)">I did it!</button><button v-if="open.length>1" @click="won=null">Spin again</button></template>
  <button v-else class="go xl" :disabled="spinning" @click="spin">{{spinning?'Spinning…':'Spin!'}}</button>
</section>
<section v-else-if="chip" class="pad gap mid-text"><h2>{{chip.t.name}}</h2><p class="count num" role="timer">{{chipLeft>0?Math.floor(chipLeft/60)+':'+String(chipLeft%60).padStart(2,'0'):'Time’s up'}}</p>
  <p>{{chipLeft>0?'Just this much. It doesn’t have to be finished.':'Did that finish it?'}}</p><button class="go xl" @click="finishChip(true)">It’s finished</button><button @click="finishChip(false)">Stop here, come back to it later</button></section>
<section v-else class="pad gap"><h1>How long have you got?</h1>
  <div class="times"><button v-for="m in choices" :key="m" :aria-pressed="have===m" @click="picked=m">{{m}} min</button></div>
  <template v-if="fits.length"><div class="nextup"><span class="ic" v-html="icon(fits[0].icon)"></span><div><small>Do this now, {{fits[0].min}} min</small><h2>{{fits[0].name}}</h2></div></div><button class="go xl" @click="done(fits[0])">Done</button>
    <template v-if="fits.length>1"><h2>Then there’s time for</h2><ul class="list"><li v-for="t in fits.slice(1,4)" :key="t.id"><b class="num">{{t.min}} min</b><span>{{t.name}}</span><button @click="done(t)">Done</button></li></ul></template>
    <button v-if="open.length>fits.length" @click="fits.forEach(t=>later(t))">Show me something else</button></template>
  <template v-else><div class="nextup"><span class="ic" v-html="icon(least.icon)"></span><div><small>Everything left is longer, so make a start on</small><h2>{{least.name}}</h2></div></div>
    <button class="go xl" @click="startChip">Do {{have}} min of it</button><button @click="picked=least.min">I can spare {{least.min}} min and finish it</button></template>
</section>`,
  setup() {
    const won = ref(null), turn = ref(0), spinning = ref(false), picked = ref(0), chip = ref(null); let timer;
    const on = computed(() => { const l = open.value.filter(t => !t.last); return (l.length ? l : open.value).slice(0, 6); });
    watch(open, l => { if (won.value && !l.includes(won.value)) won.value = null; });
    onUnmounted(() => clearTimeout(timer));
    const choices = computed(() => [...new Set([5, 10, 20, 45, picked.value])].filter(Boolean).sort((a, b) => a - b).slice(0, 5));
    // Opens on the shortest time that fits something, so the first thing shown is always a step to do.
    const have = computed(() => picked.value || [5, 10, 20, 45].find(m => open.value.some(t => t.min <= m)) || 10);
    const fits = computed(() => { let left = have.value; return open.value.filter(t => t.min <= left && (left -= t.min, true)); });
    return { won, turn, spinning, have, picked, choices, chip, on, fits, COLORS,
      chipLeft: computed(() => chip.value ? Math.max(0, Math.ceil((chip.value.end - S.now) / 1000)) : 0),
      startChip() { S.now = Date.now(); const t = open.value.reduce((a, x) => x.min < a.min ? x : a); chip.value = { t, end: S.now + have.value * 6e4 }; },
      finishChip(yes) { const { t } = chip.value; chip.value = null; if (yes) done(t); else later(t); },
      least: computed(() => open.value.reduce((a, t) => t.min < a.min ? t : a)),
      slice(i) { const n = on.value.length; if (n === 1) return 'M0 -95A95 95 0 1 1 -.1 -95Z'; const at = k => { const a = k / n * 2 * Math.PI; return `${95 * Math.sin(a)} ${-95 * Math.cos(a)}`; }; return `M0 0L${at(i)}A95 95 0 ${n < 2 ? 1 : 0} 1 ${at(i + 1)}Z`; },
      spin() { const n = on.value.length, i = Math.floor(Math.random() * n), t = on.value[i]; spinning.value = true;
        turn.value = Math.ceil(turn.value / 360) * 360 + 1440 - (i + .5) * 360 / n;
        timer = setTimeout(() => { spinning.value = false; won.value = t; }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 50 : 2300); } };
  },
};

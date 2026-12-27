// One at a time: shows a single step and hides the rest.
import { S, kids, open, done, later, skip, say } from '../store.js';
const { ref, computed, watch, onMounted, onUnmounted } = Vue;
export default {
  id: 'one', icon: 'star',
  kids: { name: 'One at a time', trouble: 'There’s too much to do!', how: 'Do the picture. Hold the button when it’s done.' },
  adult: { name: 'One at a time', trouble: 'The list is too long to start.', how: 'Do this one thing. The rest is hidden.' },
  css: `
.one{min-height:100%;display:flex;flex-direction:column;text-align:center;align-items:center;justify-content:center;gap:14px;padding:16px}
.one .pic{position:relative;width:min(60vw,34vh,280px);aspect-ratio:1}
.one .pic>svg{position:absolute;inset:0;transform:rotate(-90deg)}
.one .pic .ic{position:absolute;inset:19%}
.one .tip{background:var(--soft);border-radius:var(--r);padding:12px 18px}
.hold{position:relative;overflow:hidden;min-height:80px;width:100%;font-size:26px;background:var(--ink);color:var(--bg);border:0;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.hold i{position:absolute;inset:0;background:var(--accent);transform:scaleX(0);transform-origin:left;transition:transform .15s}
.hold.on i{transform:scaleX(1);transition:transform .7s linear}.hold span{position:relative}.hold.on span{color:var(--on)}
.one1{min-height:100%;display:flex;flex-direction:column;justify-content:space-between;gap:24px;background:var(--accent);color:var(--on);padding:28px 16px 20px}
.one1 h1{font-size:clamp(42px,13vw,76px);line-height:1;letter-spacing:-.03em;overflow-wrap:anywhere}
.one1 button{border-color:currentColor}.one1 .go{background:var(--on);color:var(--accent);width:100%;min-height:64px;font-size:22px}
.one1 .bar{height:10px;border:2px solid;margin-bottom:8px}.one1 .bar i{display:block;height:100%;background:currentColor}
.one1 .tip{font-size:20px;margin-top:16px}`,
  template: `
<section v-if="kids" class="one" :style="{background:'var(--'+t.room+')'}">
  <div class="pic"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="var(--soft)"/><circle cx="50" cy="50" r="46" fill="none" stroke="var(--ink)" stroke-width="6" pathLength="100" :stroke-dasharray="pct+' 200'"/></svg><span class="ic" v-html="icon(t.icon)"></span></div>
  <h1 aria-live="polite">{{t.name}}</h1>
  <p>{{secs>0?'About '+Math.ceil(secs/60)+' min':'Take the time you need'}}</p>
  <p v-if="tip" class="tip">{{t.tiny||'Just walk over to where it happens.'}}</p>
  <button class="hold" :class="{on:hold}" @pointerdown="down" @pointerup="up" @pointerleave="up" @pointercancel="up" @contextmenu.prevent @click="e=>e.detail===0&&finish()"><i></i><span>{{hold?'Keep holding…':'Hold when done'}}</span></button>
  <div class="row mid"><button @click="tip=!tip">{{tip?'Hide help':'Help me start'}}</button><button v-if="canSpeak" @click="say(t.name+'. '+(tip?t.tiny||'':''),true)">Read it</button><button v-if="open.length>1&&!t.last" @click="later(t)">Later</button></div>
</section>
<section v-else class="one1">
  <div><h1 aria-live="polite">{{t.name}}</h1><p v-if="tip" class="tip">{{t.tiny||'Go to the room it happens in. Decide the rest there.'}}</p></div>
  <div><div class="bar"><i :style="{width:pct+'%'}"></i></div><p class="num" style="margin-bottom:16px">{{secs>0?left+' left':left+' over'}}. {{open.length-1}} more after this.</p>
    <button class="go" @click="finish">Done</button>
    <div class="row" style="margin-top:10px"><button @click="tip=!tip">{{tip?'Hide':'Make it smaller'}}</button><button v-if="open.length>1&&!t.last" @click="later(t)">Later</button><button v-if="!t.must&&!t.last" @click="skip(t)">Skip</button></div></div>
</section>`,
  setup() {
    const t = computed(() => open.value[0]), tip = ref(false), hold = ref(false), since = computed(() => S.stepAt || S.now); let timer;
    watch(() => t.value?.id, () => { tip.value = false; if (t.value) say(t.value.name); });
    const secs = computed(() => t.value.min * 60 - Math.max(0, Math.floor((S.now - since.value) / 1000)));
    const pct = computed(() => Math.max(0, secs.value / (t.value.min * 60) * 100));
    const left = computed(() => { const s = Math.abs(secs.value); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); });
    const up = () => { hold.value = false; clearTimeout(timer); };
    const finish = () => { up(); done(t.value); };
    const down = e => { if (e.button) return; hold.value = true; clearTimeout(timer); timer = setTimeout(finish, 700); };
    onUnmounted(() => clearTimeout(timer));
    return { t, tip, hold, secs, pct, left, up, down, finish };
  },
};

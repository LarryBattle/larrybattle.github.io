// Deck: every step is a card. Swipe right when it's done, left to put it at the bottom.
import { useHome } from '../home.js';
import { open, done, later } from '../store.js';
const { computed, reactive, onUnmounted } = Vue;
export default {
  id: 'deck', name: 'Deck', feel: 'A stack of cards. Swipe right for done, left for later.',
  sample: { bg: '#17604f', ink: '#ffffff', accent: '#ffd84a', font: '"Baloo 2"' },
  css: `
.app.app.app.s-deck{--font:"Baloo 2",system-ui,sans-serif;--r:16px;--ink:#fff;--on:#143b31;--accent:#ffd84a;--hi:#fff;--hi-ink:#16264d;color-scheme:dark}
.app.app.app.s-deck:not(.evening){--bg:#17604f;--mute:#d3ebe2;--soft:#23725f;--line:#7fc0ab;--bed:#7d5310;--bath:#17637d;--kit:#96392a;--desk:#3b7328;--door:#823663}
.app.app.app.s-deck.evening{--bg:#0f3b4a;--mute:#c5dde5;--soft:#1b4f60;--line:#5f97a9}
.pile{position:relative;height:min(50vh,400px);min-height:300px;margin:6px 8px 30px}
.play{position:absolute;inset:0;background:#fff;color:#16264d;border-radius:22px;display:grid;justify-items:center;align-content:center;gap:10px;text-align:center;padding:20px;box-shadow:0 0 0 1px #16264d33;transition:transform .3s;touch-action:pan-y;user-select:none;-webkit-user-select:none}
.play .ic{width:min(38vw,20vh,150px);aspect-ratio:1;pointer-events:none}.play h1{font-size:clamp(28px,8vw,38px)}.play.held{transition:none;cursor:grabbing}
.stamp{position:absolute;top:18px;border:4px solid;border-radius:10px;padding:2px 14px;font-size:26px;font-weight:800;opacity:0}.stamp.y{left:18px;color:#1c7a3c;rotate:-10deg}.stamp.n{right:18px;color:#b32d1c;rotate:10deg}
.pairb{display:grid;grid-template-columns:1fr 1.6fr;gap:10px}`,
  template: `
<div class="pad gap"><div class="top"><div><b>{{greeting}}</b><br><span class="mute">{{dateText}}</span></div><star-count></star-count></div><step-bar></step-bar>
  <div class="pile"><div v-for="(t,i) in pile" :key="t.id" class="play" :class="{held:i===0&&g.on}" :style="{zIndex:3-i,transform:i?'translateY('+i*17+'px) scale('+(1-i*.05)+')':'translateX('+g.x+'px) rotate('+g.x/18+'deg)'}" :aria-hidden="i>0" @pointerdown="i===0&&grab($event)">
      <template v-if="i===0"><span class="stamp y" :style="{opacity:Math.min(1,g.x/90)}">Done</span><span class="stamp n" :style="{opacity:Math.min(1,-g.x/90)}">Later</span></template>
      <span class="ic" v-html="icon(t.icon)"></span><h1>{{t.name}}</h1><p>{{t.min}} min</p></div>
    <div v-if="!pile.length" class="play"><h1>{{tasks.length?'Deck cleared':'No cards yet'}}</h1><p>{{goalText}}</p></div></div>
  <div v-if="next" class="pairb"><button :disabled="open.length<2||next.last" @click="later(next)">Later</button><button class="go" @click="done(next)">Done</button></div><button v-else class="go xl" @click="goOnward">{{onward}}</button>
  <p class="mute mid-text">{{status}}</p><home-more></home-more></div>`,
  setup() {
    const g = reactive({ on: false, x: 0 }); let from = 0;
    const move = e => { g.x = e.clientX - from; };
    const stop = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', drop); removeEventListener('pointercancel', cancel); g.on = false; };
    const cancel = () => { stop(); g.x = 0; };
    const drop = () => { const x = g.x, t = open.value[0]; stop(); g.x = 0; if (x > 90) done(t); else if (x < -90 && open.value.length > 1 && !t.last) later(t); };
    onUnmounted(stop);
    return { ...useHome(), g, pile: computed(() => open.value.slice(0, 3)),
      grab(e) { if (e.button) return; from = e.clientX; g.on = true; addEventListener('pointermove', move); addEventListener('pointerup', drop); addEventListener('pointercancel', cancel); } };
  },
};

// Dial: this part of the day as a clock face. Steps are arcs, the hand is now.
import { useHome } from '../home.js';
import { tasks, isOpen, window_, clock, slack, open } from '../store.js';
const { computed } = Vue;
const xy = (f, r) => { const a = f * 2 * Math.PI; return [r * Math.sin(a), -r * Math.cos(a)].map(n => n.toFixed(2)).join(' '); };
export default {
  id: 'dial', name: 'Dial', feel: 'An instrument. See your time run around the clock.',
  sample: { bg: '#e6e8ea', ink: '#15181b', accent: '#c93c00', font: '"Saira Semi Condensed"' },
  css: `
.app.app.app.s-dial{--font:"Saira Semi Condensed","Arial Narrow",sans-serif;--r:4px}
.app.app.app.s-dial:not(.evening){--bg:#e6e8ea;--ink:#15181b;--mute:#51575d;--soft:#f6f7f8;--line:#a9afb5;--accent:#c93c00;--on:#fff;--hi:#fff;--hi-ink:#15181b;--bed:#f0cf7a;--bath:#a9cfdb;--kit:#e8ac8f;--desk:#c0d3a0;--door:#ddb4c6}
.app.app.app.s-dial.evening{--bg:#16181a;--ink:#f1f1ee;--mute:#adb1b4;--soft:#26292c;--line:#50565b;--accent:#ff8a4d;--on:#16181a;--hi:#2e3236;--hi-ink:#fff}
.s-dial{font-size:18px}.face{width:min(100%,52vh,420px);margin:auto}.face text{fill:var(--ink);font-family:var(--font);text-anchor:middle}.face .arc{transition:fill .5s;cursor:pointer}.face .hand{transition:transform .6s}`,
  template: `
<div class="pad gap"><div class="top"><div><b>{{greeting}}</b><br><span class="mute">{{dateText}}</span></div><star-count></star-count></div>
  <svg class="face" viewBox="-160 -160 320 320" role="img" :aria-label="status"><circle r="150" fill="var(--soft)" stroke="var(--ink)" stroke-width="4"/>
    <path v-for="i in 60" :d="'M'+xy(i/60,143)+'L'+xy(i/60,i%5?137:130)" stroke="var(--ink)" :stroke-width="i%5?1.5:4"/>
    <path v-for="a in arcs" :key="a.t.id" class="arc" :d="a.d" :fill="!isOpen(a.t)?'var(--ink)':next===a.t?'var(--accent)':'var(--line)'" stroke="var(--soft)" stroke-width="2.5"/>
    <g class="hand" :style="{transform:'rotate('+hand*360+'deg)'}"><path d="M0 -60V-140" stroke="var(--soft)" stroke-width="9"/><path d="M0 -60V-142" stroke="var(--accent)" stroke-width="5"/></g>
    <circle r="68" fill="var(--soft)" stroke="var(--ink)" stroke-width="4"/><text y="2" font-size="40" font-weight="700">{{centre[0]}}</text><text y="27" font-size="17">{{centre[1]}}</text></svg>
  <h2 style="text-align:center">{{goalText}}</h2>
  <div v-if="next" class="nextup"><span class="ic" v-html="icon(next.icon)"></span><div><small>Now</small><h2>{{next.name}}</h2><span class="mute">{{next.min}} min</span></div></div>
  <button class="go xl" @click="next?done(next):goOnward()">{{next?'Done':onward}}</button><button v-if="next" @click="S.tab='do'">Open {{view[D.aud].name}}</button>
  <home-more></home-more></div>`,
  setup() {
    const span = computed(() => Math.max(window_.value.end - window_.value.start, tasks.value.reduce((n, t) => n + t.min, 0)));
    return { ...useHome(), xy,
      hand: computed(() => Math.max(0, Math.min(1, (clock.value - window_.value.start) / span.value))),
      arcs: computed(() => { let f = 0; return tasks.value.map(t => { const a = f, b = Math.min(.9999, f += t.min / span.value), big = b - a > .5 ? 1 : 0; return { t, d: `M${xy(a, 124)}A124 124 0 ${big} 1 ${xy(b, 124)}L${xy(b, 82)}A82 82 0 ${big} 0 ${xy(a, 82)}Z` }; }); }),
      centre: computed(() => { if (!open.value.length) return ['Done', 'all steps']; const s = Math.floor(slack.value), a = Math.abs(s); return [a >= 120 ? Math.floor(a / 60) + ' h' : a, a >= 120 ? (s < 0 ? 'behind' : 'to spare') : s < 0 ? 'min behind' : 'min to spare']; }) };
  },
};

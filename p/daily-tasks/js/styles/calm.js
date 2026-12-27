// Calm: one thing in a breathing circle, and almost nothing else.
import { useHome } from '../home.js';
import { open } from '../store.js';
const { computed } = Vue;
export default {
  id: 'calm', name: 'Calm', feel: 'Quiet. One thing in a circle, tap it when it’s done.',
  sample: { bg: '#f3f1f7', ink: '#3a3550', accent: '#6d5fa6', font: '"Quicksand"' },
  css: `
.app.app.app.s-calm{--font:"Quicksand",system-ui,sans-serif;--r:30px}
.app.app.app.s-calm:not(.evening){--bg:#f3f1f7;--ink:#3a3550;--mute:#676080;--soft:#fff;--line:#d3cce3;--accent:#6d5fa6;--on:#fff;--hi:#e2dbf1;--hi-ink:#3a3550;--bed:#f3e6c4;--bath:#d2e6ee;--kit:#f1d9d0;--desk:#dfe8d2;--door:#eed9e6}
.app.app.app.s-calm.evening{--bg:#1d1b2b;--ink:#e9e4f5;--mute:#b3abca;--soft:#2a273d;--line:#4a4566;--accent:#b9adea;--on:#1d1b2b;--hi:#35304f;--hi-ink:#f3effc;--bed:#3a3454;--bath:#243f4c;--kit:#4a3038;--desk:#33412f;--door:#46304a}
.s-calm h1,.s-calm h2,.s-calm b{font-weight:600;letter-spacing:0}
.quiet{display:grid;justify-items:center;text-align:center;gap:18px;padding:14px 16px 6px}.quiet .top{width:100%}
.breath{width:min(76vw,46vh,340px);min-width:240px;aspect-ratio:1;border-radius:50%;border:0;background:var(--hi);color:var(--hi-ink);display:grid;place-items:center;align-content:center;gap:12px;padding:34px;font-size:25px;line-height:1.15;animation:breathe 4s infinite alternate ease-in-out;margin-block:14px}
.breath .ic{width:72px;height:72px}.breath small{font-size:16px;font-weight:500}@keyframes breathe{from{box-shadow:0 0 0 0 var(--hi)}to{box-shadow:0 0 0 22px color-mix(in srgb,var(--hi) 45%,transparent)}}
.beads{display:flex;gap:7px;flex-wrap:wrap;justify-content:center}.beads i{width:9px;height:9px;border-radius:9px;background:var(--line);transition:background .6s}.beads .on{background:var(--accent)}`,
  template: `
<div><section class="quiet"><div class="top"><span class="mute">{{dateText}}</span><star-count></star-count></div>
    <button v-if="next" class="breath" @click="done(next)"><span class="ic" v-html="icon(next.icon)"></span><span aria-live="polite">{{next.name}}</span><small>Tap when it’s done</small></button>
    <button v-else class="breath" @click="goOnward"><span>{{tasks.length?'That’s all for now.':'Nothing planned.'}}</span><small>{{onward}}</small></button>
    <div class="beads" role="img" :aria-label="doneCount+' of '+tasks.length+' done'"><i v-for="(t,i) in tasks" :class="{on:i<doneCount}"></i></div>
    <p class="mute">{{after?'After that, '+label(after).toLowerCase()+'.':goalText}}</p></section>
  <section class="pad gap"><home-more></home-more></section></div>`,
  setup: () => ({ ...useHome(), after: computed(() => open.value[1]) }),
};

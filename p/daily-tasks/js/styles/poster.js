// Poster: big flat colour, the goal in giant letters. The original look.
import { useHome } from '../home.js';
export default {
  id: 'poster', name: 'Poster', feel: 'Big and loud. The goal shouts, one button starts.',
  sample: { bg: '#ffc928', ink: '#16264d', accent: '#d8331f', font: '"Grandstander"' },
  css: `
.goal{background:var(--hi);color:var(--hi-ink);padding-bottom:22px}.goal h1{font-size:clamp(36px,11vw,52px)}
.goal .stars{background:var(--bg);color:var(--ink);padding:2px 14px 2px 10px}`,
  template: `
<div><section class="goal pad gap"><div class="top"><div><b>{{greeting}}</b><br>{{dateText}}</div><star-count></star-count></div>
    <h1>{{goalText}}</h1><step-bar></step-bar><p>{{status}}</p></section>
  <section class="pad gap">
    <div v-if="next" class="nextup"><span class="ic" v-html="icon(next.icon)"></span><div><small>Next</small><h2>{{next.name}}</h2></div></div>
    <button class="go xl" @click="next?S.tab='do':goOnward()">{{next?(doneCount?'Carry on':'Start'):onward}}</button>
    <home-more></home-more></section></div>`,
  setup: useHome,
};

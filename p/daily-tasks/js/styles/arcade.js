// Arcade: the day as a level map. Stars are score, time is the energy bar.
import { useHome } from '../home.js';
import { D, tasks, isOpen, clock, window_, open } from '../store.js';
const { computed } = Vue;
export default {
  id: 'arcade', name: 'Arcade', feel: 'A game. Clear each level before time runs out.',
  sample: { bg: '#170a38', ink: '#f6f2ff', accent: '#ff6bb0', font: '"Silkscreen"' },
  css: `
.app.app.app.s-arcade{--font:"Silkscreen","Courier New",monospace;--r:0px;--bg:#170a38;--ink:#f6f2ff;--mute:#c4b6ee;--soft:#2a1559;--line:#7d5ae0;--accent:#ff6bb0;--on:#170a38;--hi:#3ce0c4;--hi-ink:#170a38;--bed:#43228a;--bath:#125a86;--kit:#862356;--desk:#1f6b4c;--door:#7a5a12;color-scheme:dark}
.s-arcade{font-size:16px}.s-arcade h1{font-size:clamp(23px,6.8vw,32px);letter-spacing:-.02em;line-height:1.15}.s-arcade h2{font-size:18px}.s-arcade button{font-weight:400;letter-spacing:-.03em;overflow-wrap:anywhere}.s-arcade button.go{box-shadow:inset 0 -6px 0 #0004}.s-arcade nav button{font-size:12px}.s-arcade .seg button{padding-inline:8px}
.hud{display:grid;grid-template-columns:auto 1fr auto;gap:12px;align-items:center}.hud .nrg{height:18px;border:3px solid var(--ink);padding:2px}.hud .nrg i{display:block;height:100%;background:var(--hi);transition:width .5s}.hud .nrg .low{background:var(--accent)}
.map{display:grid;grid-template-columns:repeat(5,1fr);gap:16px 0;padding:14px 0}
.lvl{border:0;padding:0;min-height:0;display:grid;justify-items:center;position:relative}.lvl::before{content:"";position:absolute;top:50%;left:-50%;width:100%;height:6px;translate:0 -50%;background:repeating-linear-gradient(90deg,var(--line) 0 6px,transparent 6px 12px)}
.lvl.rev::before{left:50%}.lvl.top0::before{display:none}.lvl.down::after{content:"";position:absolute;left:50%;top:-19px;width:6px;height:22px;translate:-50%;background:repeating-linear-gradient(var(--line) 0 6px,transparent 6px 12px)}
.s-arcade svg text{font-size:11px}.lvl b{position:relative;z-index:1;width:46px;height:46px;background:var(--soft);border:3px solid var(--line);display:grid;place-items:center}.lvl .ic{width:28px;height:28px}
.lvl.did b{background:var(--hi);border-color:var(--hi)}.lvl.here b{border-color:var(--accent);animation:hop .5s infinite alternate steps(3)}@keyframes hop{to{transform:translateY(-6px)}}
.quest{border:3px solid var(--line);background:var(--soft);padding:14px;display:grid;gap:8px}`,
  template: `
<div class="pad gap"><div class="hud"><span>LV {{level}}</span><div class="nrg" role="img" :aria-label="Math.round(energy)+'% of the time left'"><i :class="{low:energy<30}" :style="{width:energy+'%'}"></i></div><star-count></star-count></div>
  <h1>{{goalText}}</h1>
  <div class="map"><button v-for="m in map" :key="m.t.id" class="lvl" :class="{did:!isOpen(m.t),here:next===m.t,top0:m.turn,down:m.turn&&m.row,rev:m.row%2}" :style="{gridColumn:m.col,gridRow:m.row+1}" :aria-label="m.t.name+(isOpen(m.t)?'':', cleared')" :aria-pressed="!isOpen(m.t)" @click="toggle(m.t)"><b><span class="ic" v-html="icon(m.t.icon)"></span></b></button></div>
  <div class="quest"><template v-if="next"><span class="mute">Level {{doneCount+1}} of {{tasks.length}}</span><h2>{{next.name}}</h2><button class="go xl" @click="done(next)">Clear it</button></template><template v-else><h2>{{tasks.length?'Stage clear!':'No levels yet'}}</h2><button class="go xl" @click="goOnward">{{onward}}</button></template></div>
  <home-more></home-more></div>`,
  setup: () => ({ ...useHome(),
    level: computed(() => 1 + Math.floor(Object.values(D.log[D.aud]).reduce((n, l) => n + Object.keys(l.d).length, 0) / 20)),
    energy: computed(() => Math.max(0, Math.min(100, (window_.value.end - clock.value) / (window_.value.end - window_.value.start) * 100))),
    // Five to a row, turning back at each end like a board game.
    map: computed(() => tasks.value.map((t, i) => { const row = Math.floor(i / 5), n = i % 5; return { t, row, turn: n === 0, col: row % 2 ? 5 - n : n + 1 }; })) }),
};

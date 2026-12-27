// Beat the clock: measures the steps that are left against the time that is left.
import { S, kids, open, slack, clock, window_ } from '../store.js';
import { clockText } from '../parse.js';
const { computed } = Vue;
const mins = n => n >= 120 ? Math.floor(n / 60) + ' hours' : n + (n === 1 ? ' minute' : ' minutes');
export default {
  id: 'clock', icon: 'alarm',
  kids: { name: 'Race the bus', trouble: 'We’re always late!', how: 'Tap a job when it’s done to zoom ahead.' },
  adult: { name: 'Latest start', trouble: 'I always run late.', how: 'Shows the last moment you can start each step.' },
  css: `
.race{position:relative;height:min(34vh,270px);min-height:210px;overflow:hidden}.race>svg{position:absolute;inset:0;width:100%;height:100%}
.mv{position:absolute;transform:translateX(-50%);transition:left .9s cubic-bezier(.3,1.5,.5,1);display:grid;justify-items:center}
.mv b{background:var(--ink);color:var(--bg);border-radius:99px;padding:3px 12px 1px;font-size:15px;white-space:nowrap}
.strip{display:flex;height:96px;background:var(--hi);color:var(--hi-ink)}
.strip>*{border:0;border-radius:0;padding:0;min-width:3px}.strip span{font-weight:800;align-self:end;white-space:nowrap;overflow:hidden;padding-block:10px;text-indent:16px}
.strip button{background:var(--accent);border-left:2px solid var(--bg)}
.cut{background:var(--hi);color:var(--hi-ink);padding:16px;display:grid;gap:10px;justify-items:start}`,
  template: `
<section v-if="kids">
  <div class="race">
    <svg viewBox="0 0 1000 360" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <template v-if="S.part!=='evening'"><rect width="1000" height="360" :fill="S.part==='day'?'#ffd98a':'#8fd3ff'"/><circle cx="600" cy="80" r="42" fill="#ffc928" stroke="#fff" stroke-width="5"/><path d="M0 210Q180 90 380 200T760 170T1000 200V360H0Z" fill="#a5d977"/><path d="M0 250Q260 170 520 240T1000 225V360H0Z" fill="#77bf55"/><rect y="282" width="1000" height="78" fill="#4a5375"/><path d="M0 322H1000" stroke="#fff" stroke-width="6" stroke-dasharray="44 34"/></template>
      <template v-else><rect width="1000" height="360" fill="#262d78"/><g fill="#fff3c4"><circle v-for="i in 34" :cx="i*137%1000" :cy="i*61%200" :r="1.5+i%3"/></g><path d="M0 270Q200 200 420 260T1000 240V360H0Z" fill="#3a4299"/><path d="M0 310Q260 260 520 300T1000 285V360H0Z" fill="#141a4c"/></template>
    </svg>
    <div class="mv" :style="{left:pos(them)+'%',bottom:S.part==='morning'?'16%':'50%'}"><b>{{rival}}</b><svg v-if="S.part==='morning'" width="112" height="65" viewBox="0 0 128 74" aria-hidden="true"><rect x="2" y="6" width="118" height="52" rx="9" fill="#ffb400"/><path d="M2 40H120" stroke="#16264d" stroke-width="5"/><g fill="#d9f3ff"><rect x="12" y="15" width="20" height="17" rx="3"/><rect x="38" y="15" width="20" height="17" rx="3"/><rect x="64" y="15" width="20" height="17" rx="3"/><rect x="92" y="15" width="24" height="24" rx="3"/></g><g fill="#16264d" stroke="#fff" stroke-width="4"><circle cx="30" cy="60" r="11"/><circle cx="94" cy="60" r="11"/></g></svg><div v-else class="ic" style="width:64px;height:64px" v-html="icon('moon')"></div></div>
    <div class="mv" :style="{left:pos(me)+'%',bottom:'3%',zIndex:1}"><b>{{D.name||'You'}}</b><div style="width:74px" v-html="kidFig(look,true)"></div></div>
  </div>
  <div class="pad gap"><h1>{{line}}</h1>
    <button v-if="slack<0&&spare.length" class="go" @click="skip(spare[0])">Skip “{{label(spare[0])}}” to catch up</button>
    <few :items="open" v-slot="{items}"><div class="tiles"><button v-for="t in items" :key="t.id" class="tile" @click="done(t)"><span class="ic" v-html="icon(t.icon)"></span>{{label(t)}}<em>+{{t.min}} min</em></button></div></few></div>
</section>
<section v-else>
  <div class="pad gap"><h1>{{line}}</h1><p class="mute">{{work}} min of steps, finished by {{fmt(window_.end)}}.</p></div>
  <div class="strip" role="group" aria-label="Time left, to scale. Tap a block when it is done."><span v-if="slack>=1" :aria-label="short+' free'" :style="{flex:slack+' 1 0'}"><template v-if="slack/(slack+work)>.25">{{short}} free</template></span><button v-for="t in open" :key="t.id" :style="{flex:t.min+' 1 0'}" :aria-label="'Mark done: '+t.name" @click="done(t)"></button></div>
  <div v-if="slack<0" class="cut"><template v-if="cut.length"><h2>Drop {{cut.length===1?'one step':cut.length+' steps'}}, get back {{cutMin}} min</h2><p>{{cut.map(label).join(', ')}}</p><button class="go" @click="skip(cut)">Drop {{cut.length===1?'it':'them'}} today</button></template><p v-else>Nothing optional is left to drop. Skip something below, or finish at {{fmt(window_.end-slack)}}.</p></div>
  <div class="pad"><few :items="schedule" v-slot="{items}"><ol class="list"><li v-for="r in items" :key="r.t.id"><b class="num" style="white-space:nowrap">{{fmt(r.by)}}</b><span>{{r.t.name}}<br><small class="mute">{{r.t.min}} min<template v-if="r.t.opt">, optional</template></small></span><button v-if="!r.t.must&&!r.t.last" class="txt" @click="skip(r.t)">Skip</button><button @click="done(r.t)">Done</button></li></ol></few></div>
</section>`,
  setup() {
    const span = computed(() => window_.value.end - window_.value.start), spare = computed(() => open.value.filter(t => t.opt));
    const rival = computed(() => ({ morning: 'Bus', day: 'Evening', evening: 'Bedtime' })[S.part]);
    const cut = computed(() => { let over = -slack.value; const out = []; for (const t of spare.value) { if (over <= 0) break; out.push(t); over -= t.min; } return out; });
    return {
      spare, rival, cut, cutMin: computed(() => cut.value.reduce((n, t) => n + t.min, 0)),
      them: computed(() => (clock.value - window_.value.start) / span.value),
      me: computed(() => (clock.value - window_.value.start + slack.value) / span.value),
      pos: x => Math.max(15, Math.min(85, 15 + x * 70)),
      short: computed(() => slack.value >= 120 ? Math.floor(slack.value / 60) + ' h' : Math.floor(slack.value) + ' min'),
      line: computed(() => {
        const s = Math.floor(slack.value), who = { morning: 'the bus', day: 'the evening', evening: 'bedtime' }[S.part];
        if (!kids.value) return s >= 1 ? 'Start by ' + clockText(clock.value + slack.value) : s === 0 ? 'Start now' : 'You’re ' + mins(-s) + ' over';
        if (clock.value >= window_.value.end) return S.part === 'morning' ? 'It’s time to go right now!' : S.part === 'day' ? 'It’s evening now!' : 'It’s bedtime. Hop in!';
        return s > 0 ? `You’re ${mins(s)} ahead of ${who}` : s === 0 ? `You and ${who} are neck and neck` : `${who[0].toUpperCase() + who.slice(1)} is ${mins(-s)} ahead of you`;
      }),
    };
  },
};

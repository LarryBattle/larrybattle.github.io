import { createApp, ref, computed, watch, nextTick } from '../../shared/vue.js';
import * as S from './state.js';
import { readLink, clearLink } from '../../shared/share.js';
import { ToastBar, say, ModalBox } from '../../shared/ui.js';
import { cleanProgram } from './data/program.js';
import { TodayView } from './views/today.js';
import { HistoryView } from './views/history.js';
import { ProgressView } from './views/progress.js';
import { ProgramView, ProgramList } from './views/program.js';
import { SettingsView } from './views/settings.js';
import { PlateHelper } from './views/plates.js';
import { Unit03 } from './views/unit03.js';
import { big } from './logic/units.js';
const VIEWS = { today: ['Today', 'today-view'], history: ['History', 'history-view'], progress: ['Progress', 'progress-view'], program: ['Program', 'program-view'], settings: ['Settings', 'settings-view'] };
const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const App = {
  components: { TodayView, HistoryView, ProgressView, ProgramView, SettingsView, ProgramList, PlateHelper, Unit03, ToastBar, ModalBox },
  setup() {
    const at = () => { const h = location.hash.slice(1); if (h === 'main' && view) return view.value; return h === 'data' ? 'settings' : VIEWS[h] ? h : 'today'; }; let view = null; view = ref(at()); const plates = ref(location.hash === '#plates'), offer = ref(null), broken = ref('');
    async function route(first) {
      if (location.hash.startsWith('#s=')) {
        const r = await readLink(); offer.value = null; broken.value = '';
        if (r?.error) broken.value = r.error; else if (r?.kind !== 'program') broken.value = 'This link is not a program from this app. It may be damaged.'; else { const p = cleanProgram(r.payload, true); if (p.days.some(d => d.ex.length)) offer.value = p; else broken.value = 'This link is damaged. It holds no exercises.'; }
        view.value = 'today'; await nextTick(); if (offer.value || broken.value) document.getElementById('shared')?.focus(); return;
      }
      plates.value = location.hash === '#plates'; const v = at(), changed = v !== view.value; view.value = v; if (changed && !first) { await nextTick(); document.querySelector('[data-focus]')?.focus({ preventScroll: true }); scrollTo(0, Math.min(scrollY, document.getElementById('app').offsetTop)); }
    }
    addEventListener('hashchange', () => route()); route(true);
    const close = () => { offer.value = null; broken.value = ''; clearLink(); };
    const take = add => { const before = JSON.parse(JSON.stringify(S.data.program)), p = offer.value; if (add) S.data.program.days.push(...p.days.slice(0, 14 - S.data.program.days.length)); else { S.data.program = p; S.picked.value = ''; } S.save(); close(); say(add ? 'Workouts added to your program' : 'Program ready. Your history is unchanged.', () => { S.data.program = before; S.save(); }); };
    const rest = computed(() => { const r = S.data.rest; if (!r) return null; const ms = r.end - S.now.value; if (ms < -6e5) return null; return ms > 0 ? { over: false, t: clock(Math.ceil(ms / 1000)), part: Math.min(1, ms / Math.max(1000, r.end - r.start)) } : { over: true, t: clock(Math.floor(-ms / 1000)), part: 0 }; });
    watch(() => rest.value?.over, o => { if (o) S.ring(); });
    const armor = S.unitArmor, message = computed(() => S.dataStore.status.message);
    return { S, view, VIEWS, plates, offer, broken, close, take, rest, armor, big, message, dayCount: computed(() => S.data.program.days.length), closePlates: () => { plates.value = false; if (location.hash === '#plates') history.replaceState(null, '', '#today'); }, unit: S.unit, setUnit: u => { S.data.settings.unit = u; S.save(); } };
  },
  template: `<nav class="tabs" aria-label="Sections"><a v-for="(v,k) in VIEWS" :key="k" :href="'#'+k" :aria-current="view===k?'page':null">{{v[0]}}</a></nav>
<div class="deck"><div class="work">
<section v-if="broken" id="shared" tabindex="-1" class="shared" role="alert"><p class="lb-bad">{{broken}}</p><button type="button" class="btn" @click="close">Carry on without it</button></section>
<section v-if="offer" id="shared" tabindex="-1" class="shared" aria-labelledby="shared-h"><p class="kicker">Someone shared this</p><h2 id="shared-h">{{offer.name}}</h2><p>A lifting program, ready to use with your own weights. Your saved workouts stay as they are.</p><program-list :days="offer.days"/><div class="tools"><button type="button" class="solid" @click="take(false)">Use this program</button><button v-if="dayCount&&dayCount<14" type="button" @click="take(true)">Add it to mine</button><button type="button" @click="close">Keep mine</button></div></section>
<p v-if="message" class="lb-bad" role="alert">{{message}}</p><p v-if="S.vaultState.blocked&&S.vaultState.ready" class="hint">This browser is not offering its larger storage, so workouts are kept in a smaller space. Export a copy now and then.</p>
<component :is="VIEWS[view][1]" :key="view"/></div>
<aside class="bay" aria-label="Unit 03"><unit03 :level="armor.level" :label="'Unit 03, a friendly robot frame with '+armor.level+' of 12 armor plates fitted'"/><div class="readout"><p><b>Unit 03</b> <span>{{armor.level}} of 12 plates</span></p><p>{{big(armor.n)}} {{armor.n===1?'set':'sets'}} logged. {{armor.next?'Next plate at '+big(armor.next)+'.':'Fully armored.'}}</p><p class="hint">Plates stay on, however long you rest.</p></div><div class="unit-pick" role="group" aria-label="Weight unit"><button v-for="u in ['lb','kg']" :key="u" type="button" :aria-pressed="unit===u" @click="setUnit(u)">{{u}}</button><a href="#plates">Plate helper</a></div></aside></div>
<div v-if="rest" class="rest" :class="{over:rest.over}" role="timer" :aria-label="rest.over?'Rest finished':'Rest timer'"><span class="rest-bar" :style="{transform:'scaleX('+rest.part+')'}"></span><b>{{rest.t}}</b><span class="rest-t">{{rest.over?'since rest ended':'rest left'}}</span><button v-if="!rest.over" type="button" aria-label="15 seconds less rest" @click="S.shiftRest(-15)">−15</button><button v-if="!rest.over" type="button" aria-label="15 seconds more rest" @click="S.shiftRest(15)">+15</button><button type="button" @click="S.stopRest()">{{rest.over?'Close':'Skip'}}</button></div><p class="lb-sr" role="status">{{rest?.over?'Rest finished.':''}}</p>
<teleport to="#mast-unit"><unit03 crop :scene="false" :level="armor.level"/></teleport><modal-box :open="plates" title="Plates and warm-up" @update:open="v=>v||closePlates()"><plate-helper/></modal-box><toast-bar/>`,
};
createApp(App).mount('#app');
document.documentElement.classList.add('ready');
S.begin();

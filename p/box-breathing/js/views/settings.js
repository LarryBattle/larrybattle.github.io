// Picture quality, past sessions, keys and backups.
import { computed } from '../../../shared/vue.js';
import { ModalBox, DataBox, say } from '../../../shared/ui.js';
import { store, data } from '../state.js';
import { QUALITY, gpu } from '../core/painter.js';
import { EXPERIENCES } from '../experiences/index.js';
import { clock } from '../core/breath.js';
export const SettingsPanel = {
  components: { ModalBox, DataBox }, props: { open: Boolean }, emits: ['update:open'],
  setup() {
    const past = computed(() => [...data.history].reverse().slice(0, 30)), week = computed(() => { const h = data.history.filter(x => Date.now() - Date.parse(x.at) < 7 * 864e5); return { n: h.length, min: Math.round(h.reduce((s, x) => s + x.seconds, 0) / 60) }; });
    function drop(h) { const i = data.history.indexOf(h); data.history.splice(i, 1); say('Session deleted', () => data.history.splice(i, 0, h)); }
    const when = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    return { store, data, QUALITY, gpu, past, week, drop, clock, day: s => when.format(new Date(s)), nameOf: id => EXPERIENCES.find(e => e.id === id)?.name ?? id, FELT: { calmer: 'calmer', same: 'the same', worse: 'uneasy' } };
  },
  template: `<modal-box :open="open" title="Settings" @update:open="v=>$emit('update:open',v)">
  <fieldset><legend>Picture quality</legend><label class="slide">Detail<select v-model="data.quality"><option value="auto">Automatic ({{QUALITY[gpu.guess].name}})</option><option v-for="(q,k) in QUALITY" :key="k" :value="k">{{q.name}}</option></select></label>
    <p class="lb-small">{{gpu.ok ? 'Automatic picks a level for your graphics card and lowers it if the picture stutters.' : 'This browser has no WebGL 2, so a simple circle is shown instead of the scenes.'}}</p></fieldset>
  <fieldset><legend>Your sessions</legend><p v-if="!past.length">Finished sessions are listed here.</p><template v-else><p>Last 7 days: {{week.n}} {{week.n===1?'session':'sessions'}}, {{week.min}} min.</p>
    <ul class="list past"><li v-for="h in past" :key="h.at"><span><b>{{day(h.at)}}</b><small>{{nameOf(h.experience)}}, {{h.pace}}, {{clock(h.seconds)}}<template v-if="FELT[h.felt]">, felt {{FELT[h.felt]}}</template></small></span><span class="row-acts"><button type="button" @click="drop(h)" :aria-label="'Delete session from '+day(h.at)">Delete</button></span></li></ul></template></fieldset>
  <fieldset class="keys"><legend>Keys during a session</legend><dl><dt>Space</dt><dd>Pause or resume</dd><dt>← →</dt><dd>Change experience</dd><dt>− +</dt><dd>Shorter or longer breaths</dd><dt>F</dt><dd>Full screen</dd><dt>Esc</dt><dd>Overview</dd></dl></fieldset>
  <fieldset><legend>Backup</legend><data-box :store="store"></data-box><p class="lb-small">Music you added is not part of the backup.</p></fieldset></modal-box>`,
};

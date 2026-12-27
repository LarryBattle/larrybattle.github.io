import { voicePicker } from '../../shared/voice-picker.js';
import { createApp, computed, watch, onMounted } from '../../shared/vue.js';
import { data, store, place, route, linkError, focusHead } from './state.js';
import { ToastBar } from '../../shared/ui.js';
import { clearLink } from '../../shared/share.js';
import home from './views/home.js';
import session from './views/session.js';
import skills from './views/skills.js';
import tables from './views/tables.js';
import lab from './views/lab.js';
import shapes from './views/shapes.js';
import checkup from './views/checkup.js';
import make from './views/make.js';
import parent from './views/parent.js';
const VIEWS = { today: home, go: session, skills, tables, division: tables, lab, shapes, checkup, make, parent };
const NAV = [['today', 'Today'], ['skills', 'Skills'], ['tables', 'Tables'], ['lab', 'Column lab'], ['shapes', 'Shapes'], ['checkup', 'Check-up'], ['parent', 'Grown-ups']];
const App = {
  components: { ToastBar },
  setup() {
    const guest = computed(() => place.value.view === 'go' && place.value.arg === 'guest'), here = v => v === place.value.view || v === 'tables' && place.value.view === 'division' || v === 'parent' && place.value.view === 'make';
    const busy = computed(() => { const s = guest.value ? data.guest : data.session; return place.value.view === 'go' && s && s.at < s.refs.length; });
    watch(busy, b => { document.body.dataset.busy = b ? '1' : ''; }, { immediate: true });
    let first = true; watch(place, (p, old) => { if (first) { first = false; return; } if (p.view !== old?.view) { if (p.view !== 'go') { focusHead(); scrollTo(0, 0); } } });
    return { NAV, here, busy, guest, view: computed(() => VIEWS[place.value.view]), place, linkError, store, clearError() { linkError.value = ''; clearLink(); } };
  },
  template: `<nav v-if="!busy" class="rail lb-noprint" aria-label="Sum Dojo"><ul><li v-for="[id,name] in NAV" :key="id"><a :href="'#'+id" :aria-current="here(id)?'page':null">{{name}}</a></li></ul></nav>
<p v-if="linkError" class="note bad" role="alert">{{linkError}} <button type="button" class="btn quiet" @click="clearError">Close</button></p><p v-if="!store.status.ok" class="note bad" role="alert">{{store.status.message}}</p>
<component :is="view" :key="place.view==='go'?place.arg:view" v-bind="place.view==='go'?{which:guest?'guest':'session'}:{}"/><toast-bar/>`,
};
addEventListener('hashchange', route);
await route();
createApp(App).component('VoicePicker', voicePicker('math')).mount('#app');

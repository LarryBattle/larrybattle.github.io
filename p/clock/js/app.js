import { voicePicker } from '../../shared/voice-picker.js';
import { createApp, ref, computed, watch, nextTick } from '../../shared/vue.js';
import { ToastBar, ModalBox } from '../../shared/ui.js';
import { readLink, clean } from '../../shared/share.js';
import { store, cleanSheet } from './state.js';
import { TodayView, PracticeView, DatesView, TeachView, DayView, SheetView, GrownView, SharedClock } from './views.js';
const VIEWS = { today: TodayView, practice: PracticeView, clock: TeachView, day: DayView, dates: DatesView, print: SheetView, grownups: GrownView };
const App = {
  components: { ToastBar },
  setup() {
    const name = ref('today'), shared = ref(null), error = ref(''), n = ref(0);
    const mark = () => document.querySelectorAll('[data-nav]').forEach(a => a.dataset.nav === (shared.value ? '' : name.value) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    async function route(first) {
      const hash = location.hash, link = await readLink(hash); if (hash !== location.hash) return;
      let to = hash.slice(1), move = true; error.value = '';
      if (link?.error) { error.value = link.error; shared.value = null; to = 'today'; }
      else if (link) {
        const p = link.payload;
        if (link.kind === 'clock' && p && Number.isInteger(p.t) && p.t >= 0 && p.t < 720) shared.value = { view: SharedClock, props: { clock: { t: p.t, q: clean.str(p.q, 80).trim() || 'What time is it?', labels: p.labels === true, colors: p.colors !== false } } };
        else if (link.kind === 'sheet' && p && typeof p === 'object') shared.value = { view: SheetView, props: { shared: cleanSheet(p) } };
        else { error.value = 'This link is damaged. Ask for it again.'; shared.value = null; to = 'today'; }
      } else if (to in VIEWS || !to) shared.value = null; else move = false; // A place on the page, such as the guide.
      if (move) { if (!shared.value) name.value = VIEWS[to] ? to : 'today'; n.value++; }
      mark(); if (!first && move) { await nextTick(); window.scrollTo(0, 0); document.querySelector('.view h2')?.focus({ preventScroll: true }); }
    }
    // An import, or a save from another tab, swaps the data. Views other than the data page start again from it.
    watch(() => store.data.settings, () => { if (name.value !== 'grownups' || shared.value) n.value++; });
    route(true).then(() => document.documentElement.classList.add('ready')); addEventListener('hashchange', () => route(false));
    return { view: computed(() => shared.value?.view ?? VIEWS[name.value]), props: computed(() => shared.value?.props ?? {}), n, error, status: store.status };
  },
  template: `<p v-if="error" class="from bad" role="alert">{{error}} You can still use the station below.</p><p v-if="status.message" class="from bad" role="alert">{{status.message}}</p><div class="view"><component :is="view" :key="n" v-bind="props"/></div><toast-bar/>`,
};
const app = createApp(App); app.component('ModalBox', ModalBox); app.component('VoicePicker', voicePicker('clock')).mount('#app');

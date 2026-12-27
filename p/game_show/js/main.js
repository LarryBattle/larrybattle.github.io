import { createApp, h, computed, watch, nextTick } from '../../shared/vue.js';
import { store, view, viewFrom, shared, linkError } from './state.js';
import { readLink } from '../../shared/share.js';
import { ToastBar } from '../../shared/ui.js';
import { readPack, readChallenge } from './logic/share.js';
import { Baron, Mark } from './art.js';
import { HomeView } from './views/home.js';
import { PlayView } from './views/play.js';
import { HostView, ScreenView } from './views/host.js';
import { PacksView, EditView } from './views/packs.js';
import { ResultsView, SharedView } from './views/other.js';
Baron.setVue(h);
const views = { home: HomeView, play: PlayView, host: HostView, screen: ScreenView, packs: PacksView, edit: EditView, results: ResultsView, shared: SharedView };
let first = true;
async function route() {
  const link = await readLink(); linkError.value = '';
  if (link) {
    const got = link.error ? null : link.kind === 'pack' ? readPack(link.payload) : link.kind === 'challenge' ? readChallenge(link.payload) : null;
    if (got) { shared.value = { kind: link.kind, by: null, ...got }; view.value = 'shared'; }
    else { linkError.value = link.error || (['pack', 'challenge'].includes(link.kind) ? 'This link is damaged: it has no questions that can be played. Ask for it again.' : 'This link is not for this app, or it is damaged. Ask for it again.'); view.value = 'home'; }
  } else { const v = viewFrom(location.hash); if (v) view.value = v; }
}
function chrome() {
  document.body.dataset.view = view.value; const tab = { edit: 'packs', play: 'home' }[view.value] ?? view.value;
  document.querySelectorAll('.nav a').forEach(a => a.getAttribute('href') === '#' + tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
}
await route();
const app = createApp({ components: { ToastBar }, setup: () => ({ view: computed(() => views[view.value]), linkError, status: store.status }), template: `<p v-if="linkError" class="notice" role="alert">{{linkError}} You can still play below.</p><p v-if="!status.ok||status.message" class="notice" role="alert">{{status.message}}</p><component :is="view"/><toast-bar/>` });
app.component('baron-bling', Baron).component('mark-icon', Mark).mount('#app');
chrome();
watch(view, async () => { chrome(); await nextTick(); document.querySelector('#app [data-focus]')?.focus({ preventScroll: true }); scrollTo(0, 0); });
addEventListener('hashchange', route);

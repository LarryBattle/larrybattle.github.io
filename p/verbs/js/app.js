import { voicePicker } from '../../shared/voice-picker.js';
import { createApp, ref, computed, nextTick, onMounted } from '../../shared/vue.js';
import { store, data, ui, cleanSet, filter } from './state.js';
import { VERB, VERBS } from './verbs.js';
import { ModalBox, DataBox, ToastBar } from '../../shared/ui.js';
import { readLink } from '../../shared/share.js';
import { storyFor } from './stories.js';
import { PracticeView, start, activeKey } from './views/practice.js';
import { VerbView } from './views/verb.js';
import { LookupView } from './views/lookup.js';
import { FamiliesView } from './views/families.js';
import { SetsView } from './views/sets.js';
import { TableTools } from './table.js';
const TITLES = { practice: '', lookup: 'Look up a verb form', families: 'Verb pattern families', sets: 'Verb sets', sheet: 'Printable verb sheet' }, HOME = document.title;

async function route(first) {
  const hash = location.hash; let view = '', focus = !first;
  if (hash.startsWith('#s=')) {
    const got = await readLink(hash); if (location.hash !== hash) return; view = 'practice'; ui.linkError = '';
    const set = got?.kind === 'set' ? cleanSet(got.payload) : null;
    if (set) { ui.shared = set; const seed = JSON.stringify(set); let h = 0; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; start({ key: 'link:' + h.toString(36), name: set.name, source: { kind: 'verbs', verbs: set.verbs }, tenses: set.tenses, seed }, { remember: false }); }
    else { ui.linkError = got?.error ?? 'This link is damaged. Ask for it again.'; ui.shared = null; activeKey.value = data.current; }
  } else {
    let id = hash.slice(1); try { id = decodeURIComponent(id); } catch { }
    if (id.startsWith('verb-')) { const v = VERB.get(id.slice(5)) ?? VERBS.find(x => x.base === id.slice(5)); if (v) { ui.verb = v.id; view = 'verb'; } else { ui.missing = id.slice(5, 45); view = 'lookup'; } }
    else if (id === 'today') { ui.verb = storyFor().id; view = 'verb'; }
    else if (id === '' || id in TITLES) view = id || 'practice';
    else if (first) { view = 'practice'; focus = false; } else return; // A normal jump inside the page.
    if (view !== 'lookup' || !id.startsWith('verb-')) ui.missing = '';
    ui.linkError = ''; if (view === 'practice') { ui.shared = null; activeKey.value = data.current; }
  }
  ui.view = view; document.body.dataset.view = view;
  const v = VERB.get(ui.verb); document.title = view === 'verb' ? `${v.base}, ${v.past.join('/')}, ${v.part.join('/')}: forms and examples` : TITLES[view] ? `${TITLES[view]} | Tense Travelers` : HOME;
  for (const a of document.querySelectorAll('.tabs a')) if (a.hash === '#' + (view === 'verb' ? 'lookup' : view)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  await nextTick();
  if (focus) { const h = document.querySelector('#app .view h2'); h?.focus({ preventScroll: true }); scrollTo({ top: 0, behavior: 'instant' }); }
  else if (first && id0) scrollTo({ top: 0, behavior: 'instant' });
}
const id0 = location.hash;
const SheetView = { template: `<section class="view" aria-labelledby="sheet-h"><h2 id="sheet-h" tabindex="-1">Printable sheet</h2><p>Pick a family, your weak verbs, your list or a saved set. Then print the table below, or print it blank as a worksheet. Print it again with the forms showing for the answers.</p></section>` };
const App = {
  components: { PracticeView, VerbView, LookupView, FamiliesView, SetsView, SheetView, TableTools, ModalBox, DataBox, ToastBar },
  setup() { const saved = ref(false); return { ui, store, saved, views: { practice: 'PracticeView', verb: 'VerbView', lookup: 'LookupView', families: 'FamiliesView', sets: 'SetsView', sheet: 'SheetView' }, viewKey: computed(() => ui.view === 'verb' ? 'verb-' + ui.verb : ui.view) }; },
  template: `<p v-if="ui.linkError" class="notice bad" role="alert"><span>{{ui.linkError}} Your own practice is below.</span></p><details v-if="!store.status.ok" class="save-warning"><summary>Progress isn’t saving</summary>{{store.status.message}}</details><p v-else-if="store.status.message" class="notice bad" role="alert"><span>{{store.status.message}}</span></p>
  <component :is="views[ui.view]" :key="viewKey"/><p class="saved"><button type="button" class="btn quiet" @click="saved=true">Settings and saved data</button></p>
  <teleport to="#table-tools"><table-tools/></teleport><modal-box v-model:open="saved" title="Settings and saved data"><voice-picker/><data-box :store="store"/></modal-box><toast-bar/>`,
};
await route(true);
createApp(App).component('VoicePicker', voicePicker('verbs')).mount('#app');
await nextTick(); if (id0) scrollTo({ top: 0, behavior: 'instant' });
document.body.classList.add('ready');
addEventListener('hashchange', () => route(false));

// Start-up and places in the app: #home, #read/<id>, #words, #paste, and shared links (#s=…).
import { createApp, reactive, computed, watch, nextTick } from '../../shared/vue.js';
import { data, ui, store, textById } from './state.js';
import { story } from './stories.js';
import { HomeView, PasteView } from './home.js';
import { ReaderView } from './reader.js';
import { WordsView, WordCard, LineWords } from './words.js';
import { SettingsBox, StoryShare } from './dialogs.js';
import { ToastBar } from '../../shared/ui.js';
import { readLink, clean } from '../../shared/share.js';

const at = reactive({ view: 'home', id: '', shared: null, error: '', key: 0 });
const lostText = 'That text is not saved on this device.';
async function place() {
  const hash = location.hash, r = await readLink(hash), next = { view: 'home', id: '', shared: null, error: '' };
  if (hash !== location.hash) return;
  if (r?.error) next.error = r.error;
  else if (r) { const p = r.payload && typeof r.payload === 'object' ? r.payload : {}, s = story(clean.str(p.id, 40)); if (s && (r.kind === 'line' || r.kind === 'story')) Object.assign(next, { view: 'read', id: s.id, shared: { line: r.kind === 'line', n: r.kind === 'line' ? clean.int(p.n, 0, s.lines.length - 1) : 0 } }); else next.error = 'This link does not match a story here. It may be damaged.'; }
  else { const m = /^#read\/([a-z0-9]{1,40})(?:\/(\d{1,5}))?$/.exec(hash); if (m) { if (textById(m[1])) Object.assign(next, { view: 'read', id: m[1], shared: m[2] ? { n: +m[2], savedWord: true } : null }); else next.error = lostText; } else if (hash === '#words' || hash === '#paste') next.view = hash.slice(1); }
  return next;
}
let first = true;
async function move() {
  // Links to a part of the plain page (the full stories, or "skip to content") are ordinary jumps.
  const el = /^#[\w-]+$/.test(location.hash) && document.getElementById(location.hash.slice(1)); if (el && !first && (at.view === 'home' || el.id === 'main')) return;
  const next = await place(); if (!next) return; Object.assign(ui, { word: null, list: null, share: null, settings: false }); Object.assign(at, next, { key: at.key + 1 });
  if (first) { first = false; app.mount('#app'); } else { await nextTick(); if (at.view !== 'read' || !(at.shared?.n || data.places[at.id]?.n)) scrollTo(0, 0); document.getElementById('view-h')?.focus({ preventScroll: true }); }
  document.body.dataset.view = at.view; if (el && at.view === 'home') el.scrollIntoView();
}
const root = {
  components: { HomeView, PasteView, ReaderView, WordsView, WordCard, LineWords, SettingsBox, StoryShare, ToastBar },
  setup() {
    const current = computed(() => at.view === 'read' ? textById(at.id) : null);
    // The text being read can vanish: erased data, an import, or another tab.
    watch(current, c => { if (at.view === 'read' && !c) { history.replaceState(null, '', '#home'); Object.assign(at, { view: 'home', id: '', error: lostText }); document.body.dataset.view = 'home'; } }, { flush: 'sync' });
    const settle = () => { if (location.hash.startsWith('#s=') || at.shared?.savedWord) history.replaceState(null, '', '#read/' + at.id); };
    return { at, ui, store, current, settle };
  },
  template: `<p v-if="!store.status.ok||store.status.message" class="banner err" role="alert">{{store.status.message}}</p>
    <reader-view v-if="current" :key="'r'+at.key" :story="current" :shared="at.shared" @settle="settle"/><words-view v-else-if="at.view==='words'"/><paste-view v-else-if="at.view==='paste'"/><home-view v-else :error="at.error"/>
    <word-card/><line-words/><settings-box/><story-share/><toast-bar/>`,
};
const app = createApp(root);
const night = matchMedia('(prefers-color-scheme: dark)');
const paint = () => { const t = data.set.theme === 'auto' ? (night.matches ? 'dark' : 'day') : data.set.theme; document.documentElement.dataset.theme = t; document.querySelector('meta[name=theme-color]').content = { day: '#eaf1f0', sepia: '#f1e2c4', dark: '#14172f' }[t]; };
watch(() => data.set.theme, paint, { immediate: true }); night.addEventListener('change', paint);
const gear = document.getElementById('gear'); gear.hidden = false; gear.addEventListener('click', () => { ui.settings = true; });
addEventListener('hashchange', move); move();

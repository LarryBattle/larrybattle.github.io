import { createApp, computed, watch, watchEffect, nextTick, ref } from '../../shared/vue.js';
import { ToastBar } from '../../shared/ui.js';
import { readLink } from '../../shared/share.js';
import { D, ui, store, reviewReady } from './state.js';
import { SeasonScene, ACCENTS, sceneMonth } from './scene.js';
import { NavIcon } from './parts.js';
import { readDates, readAsk } from './logic/share-data.js';
import { readTemplate } from './logic/template.js';
import { SetEditor, CalendarDialog, ShareDates } from './dialogs.js';
import { PrintSheet } from './print-sheet.js';
import { MonthView } from './views/month.js';
import { TodayView } from './views/today.js';
import { TasksView } from './views/tasks.js';
import { ReviewView } from './views/review.js';
import { FreeView } from './views/free.js';
import { MarkdownView } from './views/markdown.js';
import { SettingsView } from './views/settings.js';
import { SharedView } from './views/shared.js';

// Addresses: #month #today #tasks #review #free #markdown #settings, and #s=… for shared links.
const VIEWS = { month: MonthView, today: TodayView, tasks: TasksView, review: ReviewView, free: FreeView, markdown: MarkdownView, settings: SettingsView };
const NAV = [['month', 'Month'], ['today', 'Today'], ['tasks', 'Tasks'], ['free', 'Free days'], ['markdown', 'Export'], ['settings', 'Settings']];
const READERS = { dates: ['dates', readDates], ask: ['ask', readAsk], reply: ['reply', p => { const r = readAsk(p); return r?.answer ? r : null; }], tpl: ['template', p => { const r = p?.v === 1 ? readTemplate(p.template) : null; return r?.ok ? r : null; }] };
const TITLE = document.title;
const linkError = ref(''); let turn = 0;
async function route(first = false) {
  const my = ++turn, got = await readLink(); if (my !== turn) return;
  linkError.value = ''; ui.shared = null; ui.calendarFor = null; ui.sharing = null;
  if (got) {
    let data = null; try { const r = Object.hasOwn(READERS, got.kind ?? '') ? READERS[got.kind] : null; data = got.error ? null : r?.[1](got.payload); if (data) ui.shared = { kind: r[0], data, key: my }; } catch (e) { console.info('Shared link was not usable', e); }
    if (!data) linkError.value = got.error || 'This link does not hold anything Month Board can open. Ask for it again.'; ui.view = 'month';
  } else { const v = location.hash.slice(1); if (v === 'main') return; ui.view = Object.hasOwn(VIEWS, v) ? v : v === 'export' ? 'markdown' : 'month'; }
  if (!first) { await nextTick(); const h = document.querySelector('#main h2[tabindex]'); h?.focus({ preventScroll: true }); if (scrollY > 260) document.getElementById('main').scrollIntoView(); }
}
addEventListener('hashchange', () => route());

createApp({
  components: { SeasonScene, NavIcon, SetEditor, CalendarDialog, ShareDates, PrintSheet, SharedView, ToastBar },
  setup() {
    const dark = matchMedia('(prefers-color-scheme: dark)'), sys = ref(dark.matches); dark.addEventListener('change', e => { sys.value = e.matches; });
    const isDark = computed(() => D.settings.theme === 'dark' || (D.settings.theme === 'auto' && sys.value));
    watchEffect(() => { const r = document.documentElement; r.dataset.theme = isDark.value ? 'dark' : 'light'; r.style.setProperty('--accent', ACCENTS[sceneMonth(ui.month, D.settings.south)][isDark.value ? 1 : 0]); });
    watch(() => ui.shared, s => { document.title = s ? `${s.data.title ?? s.data.name} | Month Board` : TITLE; });
    return { D, ui, store, NAV, linkError, reviewReady, view: computed(() => VIEWS[ui.view]) };
  },
  template: `<teleport to="#nav"><nav aria-label="Main"><a v-for="[k,n] in NAV" :key="k" :href="'#'+k" :aria-current="!ui.shared&&(ui.view===k||(k==='today'&&ui.view==='review'))?'page':null"><nav-icon :name="k"/><span>{{n}}</span><i v-if="k==='today'&&reviewReady" class="dot"><span class="lb-sr">review ready</span></i></a></nav></teleport>
    <season-scene :month="ui.month" :south="D.settings.south"/>
    <main id="main" tabindex="-1"><p v-if="linkError" class="linkbad" role="alert">{{linkError}} <button type="button" class="text" @click="linkError=''">Close</button></p><p v-if="!store.status.ok||store.status.message" class="linkbad" role="alert">{{store.status.message}}</p>
      <shared-view v-if="ui.shared"/><component v-else :is="view" :key="ui.view"/></main>
    <set-editor/><calendar-dialog/><share-dates/><print-sheet/><toast-bar/>`,
}).mount('#app');

route(true);

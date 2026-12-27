import { voicePicker } from '../../shared/voice-picker.js';
// Starts the app: joins the screens, the ten views and the store. Start reading here, then README.md.
import * as store from './store.js';
import { clockText, taskText } from './parse.js';
import { icon, kidFig } from './icons.js';
import { look } from './look.js';
import { PIECES } from './parts.js';
import { VIEWS } from './views/index.js';
import { STYLES } from './styles/index.js';
import stylesScreen from './screens/styles.js';
import welcome from './screens/welcome.js';
import today from './screens/today.js';
import doScreen from './screens/do.js';
import focus from './screens/focus.js';
import doneScreen from './screens/done.js';
import builder from './screens/builder.js';
import reset from './screens/reset.js';
import planScreen from './screens/plan.js';
import settings from './screens/settings.js';
const { createApp, nextTick, watch } = Vue;
const { D, S } = store;

// Every template can use everything in here by name.
const shared = { STYLES, ...store, icon, kidFig, look, fmt: clockText, taskText };
const withShared = c => ({ ...c, setup: (...args) => ({ ...shared, ...(c.setup?.(...args) ?? {}) }) });

function start(saved = {}) {
  store.knowStyles(STYLES.map(s => s.id));
  store.startClock();
  if (saved.tab) S.tab = saved.tab; if (!D.seen) S.tab = 'welcome';
  // Links such as #kids-clock, #style-chat or #plan open that view directly.
  const route = () => { const [a, id] = location.hash.slice(1).split('-'); if (['today', 'plan', 'done', 'focus', 'styles'].includes(a)) S.tab = a; else if (['kids', 'adult'].includes(a) && VIEWS.some(v => v.id === id)) { if (D.aud !== a) store.setAudience(a); store.setView(id); D.seen = true; S.tab = 'do'; }
    if (a === 'style' && STYLES.some(s => s.id === id)) { store.setStyle(id); D.seen = true; S.tab = 'today'; } };
  route(); addEventListener('hashchange', route);

  const app = createApp(withShared({ template: document.getElementById('shell').innerHTML, setup() { watch(() => [S.tab, S.part, D.aud, D.style[D.aud]], () => nextTick(() => document.querySelector('main')?.scrollTo(0, 0))); return {}; } }));
  app.component('screen-welcome', withShared(welcome)).component('screen-do', withShared(doScreen)).component('screen-today', withShared(today)).component('screen-focus', withShared(focus)).component('screen-done', withShared(doneScreen)).component('screen-builder', withShared(builder)).component('screen-plan', withShared(planScreen)).component('screen-settings', withShared(settings));
  for (const [name, piece] of Object.entries(PIECES)) app.component(name, withShared(piece));
  const style = document.head.appendChild(document.createElement('style'));
  app.component('screen-styles', withShared(stylesScreen)).component('screen-reset', withShared(reset));
  for (const s of STYLES) { app.component('home-' + s.id, withShared(s)); style.textContent += s.css; }
  for (const v of VIEWS) { app.component('view-' + v.id, withShared(v)); style.textContent += v.css; }
  app.component('VoicePicker', voicePicker('daily-tasks')).mount('#app');
  S.text = saved.text ?? '';
}
// Inside Claude, an update keeps the open tab and any half-typed sentence.
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ tab: S.tab, text: S.text }));
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});

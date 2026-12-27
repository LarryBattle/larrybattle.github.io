import { createApp, ref, computed, watch, nextTick } from '../../shared/vue.js';
import { ToastBar, ShareBox } from '../../shared/ui.js';
import { readLink } from '../../shared/share.js';
import { data, store, route, share, parseHash, dueCount } from './state.js';
import { item } from './content.js';
import { PinyinSwitch } from './parts.js';
import { loadVoices } from './audio.js';
import { TodayView, LevelView, LessonView, PracticeView, WeakView, ContrastView, TonesView, SettingsView, SharedView } from './views.js';
/** Reads a shared link. Only ids of known sentences and patterns are accepted. */
async function readShared() {
  const r = await readLink(); if (!r) return null; if (r.error) return { error: r.error };
  if (r.kind === 'puzzle') { const x = typeof r.payload?.i === 'string' && /^[sq]:\d{1,2}\.\d$/.test(r.payload.i) ? item(r.payload.i) : null; if (x && ['order', 'build'].includes(x.k)) return { kind: 'puzzle', id: x.id, lesson: x.lesson }; }
  if (r.kind === 'card' && Number.isInteger(r.payload?.l) && r.payload.l >= 1 && r.payload.l <= 20) return { kind: 'card', lesson: r.payload.l };
  return { error: 'This link is damaged. Ask for it again.' };
}
const App = {
  components: { ToastBar, ShareBox, PinyinSwitch, TodayView, LevelView, LessonView, PracticeView, WeakView, ContrastView, TonesView, SettingsView, SharedView },
  setup() {
    const box = ref(null); let first = true;
    async function follow() {
      let next = parseHash(location.hash), shared = null, error = '';
      if (location.hash.startsWith('#s=')) { const s = await readShared(); if (s?.error) { error = s.error; next = parseHash(''); } else if (s) { shared = s; next = { name: 'shared', arg: s.id ?? 'card' + s.lesson }; if (data.draft.shared) delete data.draft.shared; } }
      if (!next) { if (!first) return; next = parseHash(''); }
      const moved = !first && (route.name !== next.name || route.arg !== next.arg || error); Object.assign(route, next, { shared, error }); first = false;
      if (moved) { await nextTick(); scrollTo(0, Math.max(0, box.value.getBoundingClientRect().top + scrollY - 8)); (error ? box.value.querySelector('.linkerr') : box.value.querySelector('.view h2'))?.focus({ preventScroll: true }); }
    }
    follow(); addEventListener('hashchange', follow); loadVoices();
    const tabs = computed(() => [['today', 'Today', route.name === 'today' || route.name === 'weak'], ['level-1', 'Level 1', isLevel(1)], ['level-2', 'Level 2', isLevel(2)], ['contrasts', 'Contrasts', route.name === 'contrasts'], ['tones', 'Tones', route.name === 'tones'], ['settings', 'Settings', route.name === 'settings']]);
    const isLevel = n => route.name === 'level' ? +route.arg === n : ['lesson', 'practice'].includes(route.name) && (+route.arg > 10 ? 2 : 1) === n;
    watch(() => [route.name, route.arg], () => { const base = 'Chinese grammar practice: 了, 把, 被, 比 with audio'; document.title = { level: `Level ${route.arg} | Ink & Tone`, lesson: `Pattern ${route.arg} | Ink & Tone`, practice: `Practice ${route.arg} | Ink & Tone`, contrasts: 'Contrasts | Ink & Tone', tones: 'Tones and tracing | Ink & Tone', settings: 'Settings | Ink & Tone' }[route.name] ?? base; });
    return { box, route, tabs, share, dueCount, status: store.status, view: computed(() => ({ today: 'TodayView', level: 'LevelView', lesson: 'LessonView', practice: 'PracticeView', weak: 'WeakView', contrasts: 'ContrastView', tones: 'TonesView', settings: 'SettingsView', shared: 'SharedView' })[route.name]) };
  },
  template: `<div ref="box"><div class="bar lb-noprint"><nav aria-label="Ink and Tone"><a v-for="[h,t,on] in tabs" :key="h" :href="'#'+h" :aria-current="on?'page':null">{{t}}<span v-if="h==='today'&&dueCount" class="badge">{{dueCount}}<span class="lb-sr"> due</span></span></a></nav><pinyin-switch/></div>
  <p v-if="route.error" class="linkerr" role="alert" tabindex="-1">{{route.error}} You can still use everything below.</p><p v-if="!status.ok||status.message" class="linkerr" role="alert">{{status.message}}</p>
  <div class="view"><component :is="view" :key="route.name+(route.name==='shared'||route.name==='practice'||route.name==='weak'?route.arg:'')"/></div>
  <share-box v-model:open="share.open" :title="share.title" :kind="share.kind" :payload="share.payload" :includes="share.includes" :leaves-out="share.leavesOut" :text="share.text"/><toast-bar/></div>`,
};
createApp(App).mount('#app');

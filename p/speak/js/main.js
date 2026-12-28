// Starts the app and connects the address bar to the views. Addresses: #today, #phrases[/lang[/situation]],
// #say/lang-situation, #list/id, #edit, #tricky, #drill, #settings, and #s=list.… for shared lists.
import { createApp, ref, reactive, computed, watch, nextTick } from '../../shared/vue.js';
import { ToastBar, say as tell } from '../../shared/ui.js';
import { readLink, clearLink } from '../../shared/share.js';
import { today } from '../../shared/dates.js';
import { LANGS, LANG_IDS, langOf } from './langs.js';
import { SITUATIONS, phrasesOf, own, acceptFor } from './phrases.js';
import { todaySet, moreToday, find, record, tricky, drill } from './plan.js';
import { fromLink, newId } from './saved.js';
import { data, store, lang, guestLang, setLang, language } from './state.js';
import { stopAll } from './studio.js';
import { Booth } from './booth.js';
import { LangPick, PhrasesView, EditView, TrickyView, SettingsView } from './views.js';
const App = {
  components: { Booth, LangPick, PhrasesView, EditView, TrickyView, SettingsView, ToastBar },
  setup() {
    const route = ref({ name: 'today' }), shared = ref(null), linkError = ref(''), date = ref(today()), ended = ref(false), local = reactive({ at: 0, done: {} }), drillItems = ref([]), firstTime = ref(!data.lang), ready = ref(!location.hash.startsWith('#s='));
    let first = true;
    const parse = h => {
      const [name, a, b] = decode(h.slice(1)).split('/');
      if (name === 'phrases') { if (LANG_IDS.includes(a)) { if (a !== lang.value || guestLang.value) setLang(a); } return { name, sit: SITUATIONS.some(s => s.id === b) ? b : 'greet' }; }
      if (name === 'say') { const [l, s] = (a ?? '').split('-'); if (LANG_IDS.includes(l) && SITUATIONS.some(x => x.id === s)) { if (l !== lang.value) setLang(l); return { name, sit: s, key: 'say/' + a }; } }
      if (name === 'list') { const l = data.lists.find(x => x.id === a); if (l) { if (l.lang !== lang.value) setLang(l.lang); return { name, id: a, key: 'list/' + a }; } }
      if (name === 'drink') return { name };
      if (['edit', 'tricky', 'drill', 'settings'].includes(name)) return { name }; return { name: 'today' };
    };
    const decode = s => { try { return decodeURIComponent(s); } catch { return ''; } };
    async function follow() {
      stopAll(); const hash = location.hash, link = await readLink(hash); if (hash !== location.hash) return; linkError.value = ''; ended.value = false; Object.assign(local, { at: 0, done: {} });
      const list = link && !link.error ? fromLink(link.kind, link.payload) : null; if (link && !list) linkError.value = link.error ?? 'This link does not hold a phrase list. Ask for it again.';
      shared.value = list; guestLang.value = list ? list.lang : ''; route.value = list ? { name: 'shared' } : parse(link ? '' : hash);
      if (route.value.name === 'drill') { drillItems.value = tricky(data, lang.value).slice(0, 6).map(w => ({ id: 'w:' + w.key, word: { ...w }, lang: w.lang, text: w.text, tokens: [{ text: w.text, accept: acceptFor(w.lang, w.text) }], mean: `From: ${w.from}${w.mean ? ' (' + w.mean + ')' : ''}`, sound: w.sound ? `Whole phrase: ${w.sound}` : '', note: '' })); if (!drillItems.value.length) { location.replace('#tricky'); return; } }
      ready.value = true; if (!first) { await nextTick(); document.querySelector('#app h2')?.focus({ preventScroll: true }); scrollTo(0, 0); } first = false;
    }
    addEventListener('hashchange', follow); follow();
    // A new day brings a new set, also when the tab stayed open overnight.
    document.addEventListener('visibilitychange', () => { if (!document.hidden) date.value = today(); });
    const set = ref(null); watch([lang, date, () => route.value.name], () => { if (route.value.name === 'today') set.value = todaySet(data, lang.value, date.value); }, { immediate: true, flush: 'sync' });
    watch(() => data.daily[lang.value], d => { if (d) set.value = d; else if (route.value.name === 'today') set.value = todaySet(data, lang.value, date.value); });
    watch(lang, () => { ended.value = false; });
    const session = computed(() => {
      const r = route.value, L = language.value.name;
      if (r.name === 'today' && set.value) { const topic = SITUATIONS.find(s => s.id === set.value.topic); return { key: 'today' + lang.value + set.value.ids[0], title: 'Today’s six', sub: topic ? `${L}. New today: ${topic.name.toLowerCase()}.` : `${L}. All review today.`, items: set.value.ids.map(id => find(data, id)).filter(Boolean), at: set.value.at, done: set.value.done }; }
      if (r.name === 'drink') return { key: 'drink-' + lang.value, title: 'Order a drink', sub: L, items: [phrasesOf(lang.value, 'food')[4]], at: 0, done: local.done };
      if (r.name === 'say') return { key: r.key, title: SITUATIONS.find(s => s.id === r.sit).name, sub: L, items: phrasesOf(lang.value, r.sit), at: data.at[r.key] ?? 0, done: local.done };
      if (r.name === 'list') { const l = data.lists.find(x => x.id === r.id); return l && { key: r.key, title: l.title, sub: L, items: l.items.map(i => own(i, l.lang)), at: data.at[r.key] ?? 0, done: local.done }; }
      if (r.name === 'shared') return { key: 'shared', title: shared.value.title, sub: L, items: shared.value.items.map(i => own(i, shared.value.lang)), at: local.at, done: local.done };
      if (r.name === 'drill') return { key: 'drill', title: 'Slow drill', sub: `${L}. One word at a time.`, items: drillItems.value, at: local.at, done: local.done, slow: true };
      return null;
    });
    const go = i => { const r = route.value; firstTime.value = false; if (r.name === 'today') set.value.at = i; else if (r.key) data.at[r.key] = i; else local.at = i; nextTick(() => document.querySelector('.mic')?.focus({ preventScroll: true })); };
    const mark = (item, good, missed) => {
      const done = session.value.done, was = done[item.id]; done[item.id] = good ? 'ok' : 'shaky'; const back = () => { if (was) done[item.id] = was; else delete done[item.id]; };
      if (route.value.name === 'shared') return back;
      if (route.value.name === 'drill') { const k = `${item.lang}:${item.word.key}`, old = data.words[k] && { ...data.words[k] }; if (drill(data, item.word, good)) tell(`“${item.text}” is off the tricky list.`); return () => { back(); if (old) data.words[k] = old; }; }
      const undo = record(data, { phrase: item, good, missed, today: date.value }); return () => { back(); undo(); };
    };
    const finish = () => { const r = route.value; ended.value = true; if (r.key) data.at[r.key] = 0; nextTick(() => document.querySelector('#end-h')?.focus()); };
    const again = () => { const r = route.value; ended.value = false; if (r.name === 'today') { set.value.at = 0; } else { local.at = 0; for (const k in local.done) delete local.done[k]; } };
    const more = () => { set.value = moreToday(data, lang.value, date.value); ended.value = false; };
    const keepShared = () => { const l = shared.value, id = newId(); data.lists.unshift({ id, lang: l.lang, title: l.title, items: JSON.parse(JSON.stringify(l.items)) }); if (!data.lang) data.lang = l.lang; tell('Saved to your lists.'); location.hash = '#list/' + id; };
    const closeShared = () => { clearLink(); follow(); };
    const dropError = () => { clearLink(); linkError.value = ''; };
    const pickFirst = () => { nextTick(() => document.querySelector('.hear button')?.focus({ preventScroll: true })); };
    const said = computed(() => session.value ? session.value.items.filter(i => session.value.done[i.id] === 'ok').length : 0);
    return { route, session, ended, shared, linkError, ready, data, store, lang, language, langOf, LANGS, setLang, go, mark, finish, again, more, keepShared, closeShared, dropError, pickFirst, firstTime, said, trickyCount: computed(() => tricky(data, lang.value).length), tab: computed(() => ({ say: 'phrases', list: 'phrases', edit: 'phrases', drill: 'tricky' })[route.value.name] ?? route.value.name) };
  },
  template: `<div class="bar"><nav aria-label="Main"><a href="#today" :aria-current="tab==='today'?'page':null">Today</a><a href="#phrases" :aria-current="tab==='phrases'?'page':null">Phrases</a><a href="#tricky" :aria-current="tab==='tricky'?'page':null">Tricky words<b v-if="trickyCount"> {{trickyCount}}</b></a><a href="#settings" :aria-current="tab==='settings'?'page':null">Settings</a></nav><label v-if="!firstTime&&route.name==='today'" class="langsel"><span class="lb-sr">Language to practice</span><select :value="lang" @change="setLang($event.target.value)"><option v-for="l in LANGS" :value="l.id">{{l.name}}</option></select></label></div>
  <p v-if="linkError" class="banner bad" role="alert">{{linkError}} <button type="button" class="link" @click="dropError">Close</button></p>
  <p v-if="!store.status.ok||store.status.message" class="banner bad" role="alert">{{store.status.message}}</p>
  <div v-if="shared" class="banner"><p>Someone shared this{{shared.from?' ('+shared.from+')':''}}: {{shared.items.length}} {{shared.items.length===1?'phrase':'phrases'}} in {{langOf(shared.lang).name}}. Nothing is saved until you keep it.</p><div class="lb-row"><button type="button" class="lb-main" @click="keepShared">Keep this list</button><button type="button" @click="closeShared">Close it</button></div></div>
  <template v-if="ready"><div v-if="firstTime&&route.name==='today'" class="first"><p>Pick a language. You’ll start with “Hello”.</p><lang-pick @pick="pickFirst"></lang-pick>
<a href="#drink" class="drink-demo"><svg width="80" height="58" viewBox="0 0 100 72" aria-hidden="true"><path d="M3 62h94" stroke="currentColor" stroke-width="5"/><path d="M11 14h41l-6 44H17z" fill="#effaff" stroke="#24415e" stroke-width="3"/><path d="M17 28q8 4 15 0t14 0l-4 26H21z" fill="#50b9da"/><path d="M58 5h31q8 0 8 8v13q0 8-8 8H75L60 45l3-11h-5q-6 0-6-8V13q0-8 6-8Z" fill="#ffe1a0" stroke="#24415e" stroke-width="3"/></svg>
<span><strong>Order a drink</strong><br>Try one phrase in {{language.name}}</span></a></div>
  <section v-if="session&&ended" class="page end" aria-labelledby="end-h"><h2 id="end-h" tabindex="-1">{{route.name==='drill'?'Drill done':'That’s the set'}}</h2><p class="lead">{{said}} of {{session.items.length}} said well.</p>
    <ul class="recap"><li v-for="(p,i) in session.items" :key="p.id" :class="session.done[p.id]"><span :lang="p.lang">{{p.text}}</span><b>{{({ok:'Said well',shaky:'Shaky'})[session.done[p.id]]||'Skipped'}}</b></li></ul>
    <div class="lb-row"><button v-if="route.name==='shared'" type="button" class="lb-main" @click="keepShared">Keep this list</button><button v-if="route.name==='today'" type="button" class="lb-main" @click="more">Six more</button><a v-if="trickyCount&&route.name!=='shared'" class="btn" :href="route.name==='drill'?'#tricky':'#drill'">{{route.name==='drill'?'Tricky words':'Drill tricky words'}}</a><button type="button" @click="again">Go through again</button><a class="btn" href="#phrases">Browse phrases</a></div><p v-if="route.name==='today'" class="lead">Shaky phrases come back tomorrow. The ones you said well return later, at growing gaps.</p></section>
  <booth v-else-if="session" :key="session.key" :items="session.items" :title="session.title" :sub="session.sub" :at="Math.min(session.at,session.items.length-1)" :done="session.done" :slow="session.slow" :mark="mark" @go="go" @finish="finish"></booth>
  <phrases-view v-else-if="route.name==='phrases'" :sit="route.sit"></phrases-view><edit-view v-else-if="route.name==='edit'"></edit-view><tricky-view v-else-if="route.name==='tricky'"></tricky-view><settings-view v-else-if="route.name==='settings'"></settings-view></template><toast-bar></toast-bar>`,
};
createApp(App).mount('#app');

import { voicePicker } from '../../shared/voice-picker.js';
import { createApp, ref, computed, nextTick } from '../../shared/vue.js';
import { store, data, begin, now, touched, openDaily, makeId } from './state.js';
import { cleanSpec, cleanVs, dailySpec, SETS } from './logic/board.js';
import { when } from './logic/trend.js';
import { ToastBar, say } from '../../shared/ui.js';
import { readLink } from '../../shared/share.js';
import { TodayView } from './views/today.js'; import { BoardsView } from './views/boards.js'; import { BoardGame } from './views/board.js'; import { DigitsView } from './views/digits.js'; import { ProgressView } from './views/progress.js'; import { SettingsView } from './views/settings.js';

const VIEWS = ['today', 'boards', 'digits', 'progress', 'settings', 'play', 'shared'], NAV = { today: 'Today', boards: 'Boards', digits: 'Digits', progress: 'Progress', settings: 'Settings' };
const view = ref(''), problem = ref(''), waiting = ref(null);
const place = () => location.hash.slice(1);
function show(name, focus = true) {
  if (name === 'play' && !data.going.free) name = 'boards'; if (name === 'shared' && !data.going.link) name = 'today';
  const moved = view.value !== name; view.value = name; if (moved && focus) nextTick(() => { const h = document.querySelector('#app h2'); if (!h?.contains(document.activeElement)) h?.focus({ preventScroll: true }); scrollTo(0, 0); });
}
const go = name => { problem.value = ''; if (place() !== name) history.pushState(null, '', '#' + name); show(name); };
function openShared({ spec, vs }) {
  waiting.value = null; const mine = data.going.link;
  if (mine?.spec.seed === spec.seed && mine.spec.set === spec.set && mine.spec.pairs === spec.pairs && touched(mine)) mine.vs = vs ?? mine.vs; else begin('link', spec, vs);
  history.replaceState(null, '', '#shared'); show('shared');
}
/** Shared boards get their own place, so opening one never touches the daily board or a board in progress. */
async function shared(first) {
  const got = await readLink(); if (!got) return false; problem.value = '';
  const bad = text => { problem.value = text; history.replaceState(null, '', location.pathname + location.search); show('today', !first); };
  if (got.error) { bad(got.error); return true; }
  const p = got.payload, spec = got.kind === 'board' ? cleanSpec({ ...p, kind: 'link' }) : null; if (!spec) { bad('This link does not hold a board that can be opened. It may be damaged. Ask for it again.'); return true; }
  const vs = cleanVs({ by: p.by, log: p.log, ms: p.ms }), daily = dailySpec(now.value);
  if (spec.seed === daily.seed && spec.set === daily.set && spec.pairs === daily.pairs && !spec.limit && spec.players === 1 && openDaily().spec.day === now.value) { data.going.daily.vs = vs; history.replaceState(null, '', '#today'); show('today', !first); note.value = 'Someone shared today’s daily board with you.'; return true; }
  if (data.results.some(r => r.t === 'b' && r.kind === 'daily' && `daily-${r.day}` === spec.seed)) spec.again = true;
  const mine = data.going.link; if (touched(mine) && !mine.over && mine.spec.seed !== spec.seed) { waiting.value = { spec, vs }; history.replaceState(null, '', '#shared'); show('shared', !first); } else openShared({ spec, vs });
  return true;
}
const note = ref('');
async function route(first = false) { if (place().startsWith('s=')) return shared(first); const name = place(); if (VIEWS.includes(name)) show(name, !first); else if (!name) show('today', !first); }

createApp({
  components: { ToastBar, TodayView, BoardsView, BoardGame, DigitsView, ProgressView, SettingsView },
  setup() {
    const link = computed(() => data.going.link), known = computed(() => data.sets.some(s => JSON.stringify(s.pairs) === JSON.stringify(link.value?.spec.custom)));
    return { view, NAV, go, problem, waiting, note, link, known, data, store, SETS, when, openShared, status: store.status, hide: () => { waiting.value = null; },
      keepSet: () => { const s = link.value.spec; data.sets.push({ id: makeId(), name: s.title, pairs: s.custom.map(x => [...x]) }); say('Saved to your own pairs.'); }, freeName: computed(() => { const s = data.going.free?.spec; return !s ? '' : s.kind === 'past' ? 'Board for ' + when(s.day, true) : s.title || SETS[s.set].name; }), current: k => k === view.value || k === 'boards' && ['play', 'shared'].includes(view.value) };
  },
  template: `<nav class="tabs" aria-label="Lantern Pairs"><a v-for="(n,k) in NAV" :key="k" :href="'#'+k" :aria-current="current(k)?'page':null" @click.prevent="go(k)">{{n}}</a></nav>
  <p v-if="problem" class="note-bar bad" role="alert"><span>{{problem}} Today’s board is here to play instead.</span> <button type="button" @click="problem=''">OK</button></p>
  <p v-if="note" class="note-bar" role="status"><span>{{note}}</span> <button type="button" @click="note=''">OK</button></p>
  <p v-if="status.message&&view!=='settings'" class="note-bar bad" role="alert"><span>{{status.message}}</span> <button type="button" @click="go('settings')">Your data</button></p>
  <today-view v-if="view==='today'" @go="go"/><boards-view v-else-if="view==='boards'" @go="go"/><digits-view v-else-if="view==='digits'" @go="go"/><progress-view v-else-if="view==='progress'" @go="go"/><settings-view v-else-if="view==='settings'"/>
  <div v-else-if="view==='play'" class="solo"><h2 tabindex="-1">{{freeName}}</h2><board-game v-if="data.going.free" slot="free" @go="go"/></div>
  <div v-else-if="view==='shared'&&link" class="solo"><h2 tabindex="-1">{{waiting?'Two shared boards':link.spec.title||(link.spec.day?'Board for '+when(link.spec.day,true):SETS[link.spec.set].name)}}</h2>
    <div v-if="waiting" class="sheet"><p>You have a shared board half finished, and this link holds a different one.</p><div class="lb-row"><button type="button" class="lb-main" @click="openShared(waiting)">Open the new one</button><button type="button" @click="hide">Keep the old one</button></div></div>
    <template v-else><p class="lede">Someone shared this board with you. The cards are in the same places they had. <button v-if="link.spec.custom&&!known" type="button" class="inline" @click="keepSet">Save these pairs to my sets</button></p><board-game slot="link" @go="go"/></template></div><toast-bar/>`,
}).component('VoicePicker', voicePicker('memory')).mount('#app');
addEventListener('hashchange', () => route()); addEventListener('popstate', () => { if (!place().startsWith('s=')) route(); });
document.querySelector('.lb-skip').addEventListener('click', e => { e.preventDefault(); document.querySelector('#app h2, #app')?.focus(); });
route(true);

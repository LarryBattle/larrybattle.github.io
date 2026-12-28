import { voicePicker } from '../../shared/voice-picker.js';
import { createApp, ref, computed, watch, nextTick } from '../../shared/vue.js';
import { ToastBar, say } from '../../shared/ui.js';
import { readLink, clearLink } from '../../shared/share.js';
import { today } from '../../shared/dates.js';
import { data, store, now, openShop, receive } from './state.js';
import { quiet, voice } from './pieces.js';
import { TodayView, PracticeView, ShopView, TableView, CoinsView, SettingsView } from './views.js';

const NAV = [['today', 'Today', 'M4 11L6 4H18L20 11M5 11V20H19V11M4 11Q6 14 8 11Q10 14 12 11Q14 14 16 11Q18 14 20 11M10 20V15H14V20'], ['practice', 'Practice', 'M4 20V15H9V20M9 20V10H14V20M14 20V5H20V20M3 20H21'], ['shop', 'Shop', 'M4 9H20L18 20H6ZM8 9Q8 4 12 4Q16 4 16 9'], ['table', 'Puzzles', 'M9 13A5 5 0 1 0 9 3A5 5 0 0 0 9 13ZM15 21A5 5 0 1 0 15 11A5 5 0 0 0 15 21Z'], ['coins', 'Coins', 'M12 21A9 9 0 1 0 12 3A9 9 0 0 0 12 21ZM12 7V17M15 9Q9 7 9 10Q9 12 12 12Q15 12 15 14Q15 17 9 15']];
const VIEWS = { today: TodayView, practice: PracticeView, shop: ShopView, table: TableView, coins: CoinsView, settings: SettingsView };
const placeOf = () => location.hash.slice(1);
const App = {
  components: { ToastBar },
  setup() {
    const view = ref(Object.hasOwn(VIEWS, placeOf()) ? placeOf() : 'today'), guest = ref(''), bad = ref(''), round = ref(0);
    async function link() {
      const hash = location.hash, got = await readLink(hash); if (location.hash !== hash) return; if (!got) return false;
      const problem = got.error || receive(got, hash); if (problem) { bad.value = problem; guest.value = ''; clearLink(); return true; }
      bad.value = ''; guest.value = got.kind; view.value = got.kind === 'shop' ? 'shop' : 'table'; round.value++; return true;
    }
    async function route() {
      if (await link()) return; const p = placeOf() || 'today'; if (!Object.hasOwn(VIEWS, p)) return;
      const moved = p !== view.value || guest.value; guest.value = ''; view.value = p; if (p === 'today') openShop(); if (moved) { quiet(); round.value++; bad.value = ''; await nextTick(); document.getElementById('v')?.focus({ preventScroll: true }); document.getElementById('app').scrollIntoView({ block: 'nearest' }); if (scrollY > 200) scrollTo(0, 0); }
    }
    addEventListener('hashchange', route); link();
    document.addEventListener('visibilitychange', () => { if (!document.hidden && view.value === 'today' && now.day !== today()) openShop(); });
    const mine = () => { location.hash = guest.value === 'shop' ? 'shop' : 'table'; };
    function keep() {
      const g = data.guest, was = { set: data.settings.set, shop: data.shop[g.set], table: data.table };
      if (g.shop) data.shop[g.set] = { ...g.shop, name: g.shop.name, basket: [], placed: [], stage: 'shelves' }; else data.table = g.table;
      data.settings.set = g.set; const kind = guest.value; guest.value = ''; round.value++; g.shop = g.table = null; g.key = ''; location.hash = kind === 'shop' ? 'shop' : 'table'; nextTick(() => document.getElementById('v')?.focus({ preventScroll: true }));
      say(kind === 'shop' ? 'This is your shop now.' : 'The puzzle is on your counter.', () => { data.settings.set = was.set; data.shop[g.set] = was.shop; data.table = was.table; round.value++; });
    }
    const st = computed(() => store.status);
    // Another set of coins, an import or an erase: draw the page again from the saved data.
    watch(() => data.settings.set, () => { round.value++; }); watch(() => data.today[data.settings.set].day, d => { if (!d && view.value === 'today') openShop(); });
    return { NAV, view, guest, bad, round, mine, keep, comp: computed(() => VIEWS[view.value]), data, voice, st, quiet, toggleVoice() { data.settings.voice = !data.settings.voice; if (!data.settings.voice) quiet(); } };
  },
  template: `<nav class="tabs" aria-label="Shop"><a v-for="[id,name,d] in NAV" :key="id" :href="'#'+id" :aria-current="view===id&&!guest?'page':null"><svg viewBox="0 0 24 24" aria-hidden="true"><path :d="d"/></svg>{{name}}</a></nav>
    <div class="tools"><button v-if="voice" type="button" :aria-pressed="data.settings.voice" aria-label="Count aloud" :title="data.settings.voice?'Counting aloud is on':'Counting aloud is off'" @click="toggleVoice"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10V14H8L13 18V6L8 10Z"/><path v-if="data.settings.voice" d="M16 9Q18 12 16 15M18.500 7Q22 12 18.500 17"/><path v-else d="M16 10L21 15M21 10L16 15"/></svg></button><a href="#settings" aria-label="Settings" :aria-current="view==='settings'?'page':null"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7H20M4 12H20M4 17H20"/><circle cx="9" cy="7" r="2.200"/><circle cx="15" cy="12" r="2.200"/><circle cx="8" cy="17" r="2.200"/></svg></a></div>
    <div class="room"><p v-if="bad" class="banner bad" role="alert">{{bad}} The shop still works. <button type="button" @click="bad=''">Close</button></p>
      <details v-if="!st.ok" class="save-warning"><summary>Progress isn’t saving</summary>{{st.message}}</details>
      <div v-if="guest" class="banner"><p><b>Someone shared this {{guest==='shop'?'shop':'puzzle'}}.</b> Your own things are still here.</p><div class="lb-row"><button type="button" @click="keep">{{guest==='shop'?'Use it as my shop':'Keep it on my counter'}}</button><button type="button" @click="mine">{{guest==='shop'?'Go to my shop':'Go to my counter'}}</button></div></div>
      <component :is="comp" :key="view+guest+round" :guest="!!guest"/></div><toast-bar/>`,
};
const app = createApp(App); app.config.errorHandler = e => { console.error(e); say('Something went wrong. Refresh the page. Your work is saved.'); };
document.getElementById('app').replaceChildren(); app.component('VoicePicker', voicePicker('cash')).mount('#app');

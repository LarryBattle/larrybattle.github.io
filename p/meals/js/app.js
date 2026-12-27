import { createApp, ref, computed, watch, nextTick } from '../../shared/vue.js';
import { data, store, current, find } from './state.js';
import { ToastBar } from '../../shared/ui.js';
import { readLink, clearLink } from '../../shared/share.js';
import { isDay } from '../../shared/dates.js';
import { readShared } from './sharing.js';
import { SetupView } from './views/setup.js';
import { WeekView } from './views/week.js';
import { TodayView } from './views/today.js';
import { ShopView } from './views/shop.js';
import { RecipesView, RecipeView, OwnForm } from './views/recipes.js';
import { CookView, TimerBar } from './views/cook.js';
import { SettingsView } from './views/settings.js';
import { SharedView } from './views/shared.js';
const TABS = [['today', 'Today'], ['week', 'Week'], ['shop', 'Shopping'], ['recipes', 'Recipes'], ['settings', 'Settings']];
const VIEWS = ['today', 'week', 'shop', 'recipes', 'settings', 'setup', 'recipe', 'cook', 'add', 'edit'];
const home = () => data.plans.length ? 'today' : 'setup';
const App = {
  components: { SetupView, WeekView, TodayView, ShopView, RecipesView, RecipeView, OwnForm, CookView, SettingsView, SharedView, ToastBar, TimerBar },
  setup() {
    const view = ref(home()), args = ref([]), shared = ref(null), mark = ref(''), problem = ref(''), root = ref(null); let first = true;
    async function route() {
      const h = location.hash;
      if (h.startsWith('#s=')) {
        const link = await readLink(h); if (location.hash !== h) return; const it = link.error ? null : readShared(link);
        if (it) { shared.value = it; mark.value = h; problem.value = ''; } else { problem.value = link.error ?? 'This link is damaged. Ask for it again.'; shared.value = null; clearLink(); view.value = home(); args.value = []; }
      } else {
        const [name, ...rest] = h.slice(1).split('/'); if (h.length > 1 && !VIEWS.includes(name)) return; // #main and the page's own anchors
        if (shared.value || !first) problem.value = ''; shared.value = null; view.value = name || home(); if (['week', 'today'].includes(view.value) && !data.plans.length) view.value = 'setup'; args.value = rest.map(x => { try { return decodeURIComponent(x); } catch { return ''; } });
      }
      if (!first) { await nextTick(); const t = root.value?.querySelector('h2'); if (t) { t.focus({ preventScroll: true }); root.value.scrollIntoView({ block: 'start' }); } } first = false;
    }
    addEventListener('hashchange', route); route();
    const go = (to, swapIt = false) => { const h = '#' + to; if (swapIt) { history.replaceState(null, '', h); route(); } else if (location.hash === h) route(); else location.hash = h; };
    const tab = computed(() => ({ setup: 'week', recipe: 'recipes', add: 'recipes', edit: 'recipes', cook: 'today' })[view.value] ?? view.value);
    watch([view, shared], () => { document.title = shared.value ? 'Shared with you | Full Bowl' : view.value === 'setup' || view.value === 'today' ? 'Full Bowl: weekly meal planner with a shopping list' : `${TABS.find(t => t[0] === tab.value)?.[1] ?? 'Meals'} | Full Bowl`; });
    return { view, args, shared, mark, problem, root, tab, TABS, go, data, store, isDay, find, num: x => Number.isFinite(+x) && +x > 0 ? Math.min(60, +x) : 0, close() { clearLink(); shared.value = null; route(); }, current };
  },
  template: `<div ref="root" class="app"><nav class="tabs lb-noprint" aria-label="Full Bowl"><a v-for="t in TABS" :href="'#'+t[0]" :aria-current="!shared&&tab===t[0]?'page':null">{{t[1]}}</a></nav>
    <p v-if="problem" class="alert" role="alert">{{problem}} You can still use the planner below. <button type="button" class="text" @click="problem=''">Close</button></p><p v-if="!store.status.ok||store.status.message" class="alert" role="alert">{{store.status.message}}</p>
    <shared-view v-if="shared" :it="shared" :mark="mark" @go="go" @close="close"/>
    <template v-else><setup-view v-if="view==='setup'" @go="go"/><today-view v-else-if="view==='today'" @go="go"/><week-view v-else-if="view==='week'" :start="args[0]" @go="go"/><shop-view v-else-if="view==='shop'" :start="args[0]" @go="go"/><recipes-view v-else-if="view==='recipes'"/><recipe-view v-else-if="view==='recipe'" :id="args[0]" :date="args[1]" :slot-key="args[2]" @go="go"/><own-form v-else-if="view==='add'||view==='edit'" :key="view+args[0]" :id="view==='edit'?args[0]:''" @go="go"/><cook-view v-else-if="view==='cook'" :key="args[0]" :id="args[0]" :n="num(args[1])" @go="go"/><settings-view v-else/></template>
    <timer-bar/><toast-bar/></div>`,
};
document.querySelector('#app').replaceChildren();
createApp(App).mount('#app');

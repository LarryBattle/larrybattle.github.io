import { createApp, ref, reactive, computed, nextTick } from '../../shared/vue.js';
import { ToastBar, ModalBox, ShareBox } from '../../shared/ui.js';
import { readLink } from '../../shared/share.js';
import { store, data, readShared } from './state.js';
import { topicById, topicOf } from './skills.js';
import { Today, Practice, Shared } from './views/today.js';
import { Learn } from './views/learn.js';
import { Board } from './views/board.js';
import { Recipes } from './views/recipes.js';
import { Progress, MakeOrder } from './views/more.js';
import { Lesson } from './parts/lesson.js';

/*
 * Addresses: #today, #learn, #learn/<topic>, #practice, #practice/<topic>, #board, #recipes, #recipes/<id>,
 * #progress, #make. Topics: parts, build, equal, compare, mixed, add. Shared sets: #s=order.…
 */
const PAGES = { today: Today, learn: Learn, practice: Practice, board: Board, recipes: Recipes, progress: Progress, make: MakeOrder, shared: Shared };
const TITLE = document.title, NAMES = { learn: 'Lessons', practice: 'Practice', board: 'Fraction board', recipes: 'Recipe book', progress: 'Progress', make: 'Make an order', shared: 'Shared order' };
const App = {
  components: { ToastBar, ModalBox, ShareBox, Lesson },
  setup() {
    const at = reactive({ page: '', arg: '', n: 0 }), bad = ref(''), how = ref(''), howOpen = ref(false), share = reactive({ open: false, title: '', payload: null, includes: [] });
    async function route(first = false) {
      const got = location.hash.startsWith('#s=') ? await readLink() : null; bad.value = ''; let [page, arg = ''] = location.hash.slice(1).split('/');
      if (got) { page = 'today'; arg = ''; if (got.error) bad.value = got.error; else if (got.kind === 'order' && readShared(got.payload, location.hash.slice(-60))) page = 'shared'; else bad.value = 'This link does not hold an order this bakery can make. Ask for it again.'; }
      if (!Object.hasOwn(PAGES, page)) page = 'today';
      if ((page === 'learn' || page === 'practice') && !topicById(arg)) arg = '';
      Object.assign(at, { page, arg, n: at.n + 1 }); howOpen.value = false; share.open = false; document.title = NAMES[page] ? `${NAMES[page]} | Charlie's Fraction Bakery` : TITLE;
      for (const a of document.querySelectorAll('.signs a')) { const on = a.hash === '#' + page || (page === 'practice' && a.hash === '#learn'); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); }
      if (!first) { await nextTick(); scrollTo(0, Math.min(scrollY, document.querySelector('main').offsetTop - 8)); (document.querySelector('.view .ticket h3') && page === 'today' ? document.querySelector('.view .ticket h3') : document.querySelector('.view-h'))?.focus({ preventScroll: true }); }
    }
    addEventListener('hashchange', () => route()); route(true); // no page is drawn until the address is read, so a shared link never flashes another page
    const props = computed(() => at.page === 'recipes' ? { id: at.arg } : at.page === 'learn' || at.page === 'practice' ? { topic: at.arg } : {});
    return {
      at, bad, how, howOpen, share, store, data, view: computed(() => PAGES[at.page]), props, topicById,
      explain(skill) { how.value = data.shared && at.page === 'shared' && data.shared.topic || topicOf(skill).id; howOpen.value = true; },
      sendOrder({ skill, ...o }) { Object.assign(share, { open: true, title: 'Send this order', payload: { v: 1, orders: [o] }, includes: ['1 order'] }); },
      sendLesson(topic) { Object.assign(share, { open: true, title: 'Share this lesson', payload: { v: 1, title: '', topic, orders: [] }, includes: ['the lesson “' + topicById(topic).name + '”'] }); },
    };
  },
  template: `<p v-if="bad" class="strip bad" role="alert">{{bad}} Your own orders are below.</p><p v-if="!store.status.ok||store.status.message" class="strip bad" role="alert">{{store.status.message}}</p>
    <component :is="view" v-if="at.page" :key="at.page+at.arg+(at.page==='shared'?data.shared?.key:'')" v-bind="props" @how="explain" @send="sendOrder" @share-lesson="sendLesson"/>
    <modal-box v-model:open="howOpen" :title="topicById(how)?.name??''"><lesson v-if="how" :key="how" :topic="how" small><button type="button" class="go" @click="howOpen=false">Back to the order</button></lesson></modal-box>
    <share-box v-model:open="share.open" :title="share.title" kind="order" :payload="share.payload" :includes="share.includes" :leaves-out="['your name','your progress']" text="From Charlie's Fraction Bakery"/><toast-bar/>`,
};
createApp(App).mount('#app');

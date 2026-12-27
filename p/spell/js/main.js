import { createApp, ref, computed, watch, nextTick, onMounted } from '../../shared/vue.js';
import { ToastBar, ShareBox } from '../../shared/ui.js';
import { readLink, clearLink } from '../../shared/share.js';
import { store, d, route, readRoute, go, pages } from './state.js';
import { cleanShared, shareable } from './data.js';
import { TodayView } from './views/today.js';
import { Importer } from './views/importer.js';
import { ReadyView } from './views/ready.js';
import { ListsView, ListView } from './views/lists.js';
import { PracticeView } from './views/practice.js';
import { SoundsView } from './views/sounds.js';
import { BookView } from './views/book.js';
import { OptionsView } from './views/options.js';
import { SharedView } from './views/shared.js';
import { Orla } from './views/orla.js';
import { PrintBox } from './views/print.js';

const App = {
  components: { ToastBar, ShareBox, TodayView, Importer, ReadyView, ListsView, ListView, PracticeView, SoundsView, BookView, OptionsView, SharedView, PrintBox },
  setup() {
    const incoming = ref(null), linkError = ref(''), sharing = ref(null), sharingOpen = ref(false), withSentences = ref(true), printing = ref(null), root = ref(null);
    async function arrive(first = false) {
      const got = await readLink();
      if (got) {
        incoming.value = null; linkError.value = '';
        if (got.error) linkError.value = got.error; else if (got.kind !== 'list') linkError.value = 'This link is for something else, or it is damaged. Ask for it again.';
        else { const l = cleanShared(got.payload); if (l.words.length) incoming.value = l; else linkError.value = 'This link is damaged: it has no words in it. Ask for it again.'; }
        if (linkError.value) readRoute(); focus(); return;
      }
      if (readRoute()) { incoming.value = null; if (!first) { linkError.value = ''; focus(); } }
    }
    const focus = () => nextTick(() => { scrollTo({ top: 0 }); root.value?.querySelector('[data-focus]')?.focus({ preventScroll: true }); });
    const view = computed(() => incoming.value ? 'shared' : route.view), active = computed(() => ({ list: 'lists', new: 'lists', ready: 'lists', shared: '', practice: 'today' })[view.value] ?? view.value);
    addEventListener('hashchange', () => arrive()); onMounted(() => arrive(true));
    // The guide under the app prints words such as "accommodate", so it steps aside while a word is being asked.
    watch(() => view.value === 'practice' && !!d.run && d.run.phase !== 'done', on => document.body.classList.toggle('testing', on), { immediate: true, flush: 'sync' });
    watch(() => d.settings, s => { const c = document.documentElement.dataset; c.size = s.size; c.space = s.space; c.font = s.font; }, { deep: true, immediate: true });
    const count = computed(() => sharing.value?.words.filter(x => x.s).length ?? 0);
    return { store, d, view, active, incoming, linkError, sharing, sharingOpen, withSentences, printing, root, go, pages, count, dismiss: () => { linkError.value = ''; if (location.hash.startsWith('#s=')) clearLink(); }, share: l => { sharing.value = l; sharingOpen.value = true; },
      payload: computed(() => sharing.value ? shareable(sharing.value, withSentences.value) : null), includes: computed(() => sharing.value ? [`the list name \u201c${sharing.value.name}\u201d`, `${sharing.value.words.length} word${sharing.value.words.length === 1 ? '' : 's'}`, ...(count.value && withSentences.value ? [`${count.value} sentence${count.value === 1 ? '' : 's'}`] : [])] : []),
      tabs: [['today', 'Today'], ['lists', 'Lists'], ['sounds', 'Sounds'], ['book', 'Spellbook'], ['options', 'Options']] };
  },
  template: `<div ref="root"><nav class="tabs" aria-label="Spellbound"><a v-for="[id,name] in tabs" :key="id" :href="'#'+id" :aria-current="active===id?'page':null">{{name}}</a></nav>
<div class="book"><p v-if="!store.status.ok||store.status.message" class="note" role="alert">{{store.status.message}}</p><p v-if="linkError" class="note" role="alert">{{linkError}} <button type="button" class="link" @click="dismiss">Hide this</button></p>
<shared-view v-if="view==='shared'" :list="incoming" @close="incoming=null"></shared-view>
<today-view v-else-if="view==='today'" @share="share"></today-view><importer v-else-if="view==='new'"></importer><ready-view v-else-if="view==='ready'"></ready-view>
<lists-view v-else-if="view==='lists'" @share="share" @print="printing=$event"></lists-view><list-view v-else-if="view==='list'" @share="share" @print="printing=$event"></list-view>
<practice-view v-else-if="view==='practice'"></practice-view><sounds-view v-else-if="view==='sounds'"></sounds-view><book-view v-else-if="view==='book'"></book-view><options-view v-else></options-view></div>
<share-box v-if="sharing" v-model:open="sharingOpen" title="Share this list" kind="list" :payload="payload" :includes="includes" :leaves-out="['scores and progress','the test date','your other lists']" :text="'Spelling list: '+sharing.name"><label v-if="count" class="check"><input type="checkbox" v-model="withSentences"> Include my sentences and meanings</label></share-box>
<print-box :list="printing" @close="printing=null"></print-box><toast-bar></toast-bar></div>`,
};
createApp(App).mount('#app');
createApp({ components: { Orla }, template: '<orla></orla>' }).mount('#hero-orla');

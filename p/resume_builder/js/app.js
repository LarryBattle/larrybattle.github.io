import { createApp, ref, computed, watch, nextTick, onMounted } from '../../shared/vue.js';
import { ToastBar, ModalBox, ShareBox, say } from '../../shared/ui.js';
import { readLink, clearLink } from '../../shared/share.js';
import { D, store, cur, viewer, shown, title, example, bringIn, ensure, fit } from './state.js';
import { TEMPLATES, isEmpty, cleanLayout } from './model.js';
import { layoutPayload, resumePayload, readPayload } from './privacy.js';
import { Preview, Sheet, size } from './sheet.js';
import { live } from './parts.js';
import write from './views/write.js'; import look from './views/look.js'; import check from './views/check.js'; import jobs from './views/jobs.js'; import wins from './views/wins.js'; import files from './views/files.js';

const TABS = { write: 'Write', look: 'Look', check: 'Check', jobs: 'Jobs', wins: 'Wins', files: 'Files' };
const tabOf = () => { const h = location.hash.slice(1); return !h ? 'write' : Object.hasOwn(TABS, h) || h === 'page' ? h : ''; };
const PageStyle = { props: ['css'], template: `<component :is="'style'">{{css}}</component>` };

createApp({
  components: { ToastBar, ModalBox, ShareBox, Preview, Sheet, PageStyle, write, look, check, jobs, wins, files },
  setup() {
    const tab = ref(tabOf() || 'write'), linkError = ref(''), big = ref(false), wide = matchMedia('(min-width:1000px)'), desk = ref(wide.matches);
    wide.addEventListener('change', () => desk.value = wide.matches);
    const view = computed(() => tab.value === 'page' && desk.value ? 'write' : tab.value);
    watch(() => D.resumes.length, n => { if (!n) ensure(); }, { flush: 'sync' });

    // Keep the editor mounted while a phone shows the page.
    let lastField, returnTo;
    function remember({ target }) {
      if (target.matches('input, textarea') && target.closest('[aria-labelledby="t-write"]')) lastField = target;
    }
    function savePosition() {
      if (view.value !== 'write' || !lastField?.isConnected) return;
      const section = [...lastField.closest('fieldset').classList].find(c => c.startsWith('sec-'));
      returnTo = { field: lastField, y: scrollY, start: lastField.selectionStart, end: lastField.selectionEnd,
        selector: section ? '.r-' + section.slice(4) : '.r-top' };
    }
    function showPosition(t) {
      if (!returnTo?.field.isConnected) return;
      const { field, y, start, end, selector } = returnTo;
      if (t === 'write') {
        field.focus({ preventScroll: true });
        if (start != null) field.setSelectionRange(start, end);
        scrollTo(0, y);
        returnTo = null;
      } else if (t === 'page') {
        const target = document.querySelector('.pv-body ' + selector);
        if (!target) return;
        target.scrollIntoView({block:'nearest'});
        if (target.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches)
          target.animate([{outline:'4px solid #bc562b'}, {outline:'4px solid transparent'}], 1300);
      }
    }
    async function open() {
      const got = await readLink();
      if (!got) {
        const t = tabOf();
        if (!t) return;
        viewer.value = null;
        if (t === tab.value) return;
        if (t === 'page') savePosition();
        else if (tab.value !== 'page' || t !== 'write') returnTo = null;
        tab.value = t;
        await nextTick();
        document.querySelector('#t-' + t)?.focus({ preventScroll: true });
        toTop();
        showPosition(t);
        return;
      }
      clearLink(); if (got.error || !['layout', 'resume'].includes(got.kind) || (got.kind === 'resume' && !got.payload?.resume)) { linkError.value = got.error || 'This link is damaged. Ask for it again.'; return; }
      linkError.value = ''; const { layout, resume } = readPayload(got.payload); viewer.value = got.kind === 'resume' ? { kind: 'resume', resume, layout } : { kind: 'layout', resume: example(), layout };
    }
    const toTop = () => { const el = document.querySelector('.bar'); if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView(); };
    addEventListener('hashchange', open); onMounted(open);

    const leave = () => { viewer.value = null; nextTick(() => document.querySelector('#t-' + view.value)?.focus({ preventScroll: true })); };
    const acts = {
      useLayout() { const l = viewer.value.layout, c = cur.value, was = c.layout; c.layout = cleanLayout(l); leave(); say('Your résumé now has this layout.', () => c.layout = was); },
      start() { const v = viewer.value; bringIn(v.resume, v.layout, v.kind === 'resume' ? v.resume.name || 'Shared résumé' : 'Example to edit'); tab.value = 'write'; if (location.hash) location.hash = 'write'; leave(); }, leave,
    };
    function print() { window.print(); }
    const was = document.title; addEventListener('beforeprint', () => document.title = [shown.value.resume.name.trim() || 'My', 'Resume'].join(' ')); addEventListener('afterprint', () => document.title = was);

    // Sharing
    const ask = ref(false), box = ref(''), may = ref({}), agree = ref(false);
    function share(kind) { may.value = { email: false, phone: false, address: false, references: false }; agree.value = false; if (kind === 'layout') box.value = 'layout'; else ask.value = true; }
    const r = computed(() => cur.value.resume), payload = computed(() => box.value === 'resume' ? resumePayload(r.value, cur.value.layout, may.value) : layoutPayload(cur.value.layout));
    const LABELS = { email: 'Email', phone: 'Phone', address: 'City and street address', references: 'References (other people’s details)' };
    const includes = computed(() => box.value === 'layout' ? [`${TEMPLATES[cur.value.layout.template][0]} template`, 'color', 'text size', 'paper and margins', 'section order'] : ['your name', 'work history', 'everything else on the page', ...Object.keys(LABELS).filter(k => may.value[k]).map(k => LABELS[k].toLowerCase())]);
    const leaves = computed(() => box.value === 'layout' ? ['all your words'] : [...Object.keys(LABELS).filter(k => !may.value[k]).map(k => LABELS[k].toLowerCase()), 'job notes', 'wins log']);
    return {
      remember, D, store, cur, r, tab, view, TABS, desk, big, viewer, shown, title, fit, linkError, live, print, share, ask, box, may, agree, payload, LABELS, includes, leaves, ...acts, isEmpty,
      got: f => Object.assign(fit, f), page: computed(() => { const s = size(shown.value.layout); return `@page{size:${(s.w / 96).toFixed(4)}in ${(s.h / 96).toFixed(4)}in;margin:${s.m / 96}in}`; }),
      length: computed(() => !fit.pages || isEmpty(shown.value.resume) ? '' : fit.pages === 1 ? 'About 1 page' : `About ${fit.pages} pages. The last is ${Math.max(5, Math.round(fit.last * 20) * 5)}% full`),
      go: () => { ask.value = false; box.value = 'resume'; },
    };
  },
  template: `<page-style :css="page"/>
  <p v-if="linkError" class="notice" role="alert"><span>{{linkError}} The rest of the app works as usual.</span><button type="button" @click="linkError=''">Close</button></p>
  <p v-if="store.status.message" class="notice" role="alert"><span>{{store.status.message}}</span></p>
  <p v-if="D.jsonBroken&&view!=='files'" class="notice"><span>The résumé saved by the older version has a typo in its JSON, so it could not be opened. Nothing was deleted.</span><a class="btn" href="#files">Fix it</a></p>
  <div class="bar"><nav aria-label="Résumé tools"><a v-for="(n,k) in TABS" :key="k" :href="'#'+k" :aria-current="view===k&&!viewer?'page':null" @click="viewer&&leave()">{{n}}</a></nav>
    <div class="now"><label v-if="D.resumes.length>1&&!viewer"><span class="lb-sr">Open résumé</span><select v-model="D.current"><option v-for="v in D.resumes" :key="v.id" :value="v.id">{{title(v)}}</option></select></label><small v-else>{{store.status.ok?'Saves in this browser as you type':'Not saved'}}</small></div></div>
  <div class="desk" :class="{viewing:viewer}">
    <div v-if="viewer" class="work"><section class="panel plainp guest" aria-live="polite"><template v-if="viewer.kind==='resume'"><h2>{{viewer.resume.name||'A résumé'}}</h2><p>Someone shared this résumé with you. Your own work has not changed.</p><div class="lb-row"><button type="button" class="lb-main" @click="print">Print or save PDF</button><button type="button" @click="start">Keep a copy here</button><button type="button" @click="leave">Close</button></div></template>
      <template v-else-if="viewer.kind==='layout'"><h2>A layout for you</h2><p>Someone shared this layout. Rowan is a made-up person, there to show how it looks.</p><div class="lb-row"><button v-if="!isEmpty(r)" type="button" class="lb-main" @click="useLayout">Use it on my résumé</button><button v-else type="button" class="lb-main" @click="useLayout">Write mine in this layout</button><button type="button" @click="start">Edit the example</button><button type="button" @click="leave">Close</button></div></template>
      <template v-else><h2>An example</h2><p>Rowan Ashdown is a made-up person. Notice that most bullets say what changed and by how much.</p><div class="lb-row"><button type="button" class="lb-main" @click="leave">Write my own</button><button type="button" @click="start">Edit the example</button></div></template></section></div>
    <div v-else v-show="view!=='page'" class="work" @focusin="remember"><keep-alive><component :is="view==='page'?'write':view" :key="view==='write'||view==='page'?cur.id:view" @print="print" @share="share"/></keep-alive></div>
    <section class="side" :class="{away:!desk&&view!=='page'&&!viewer}" aria-labelledby="t-page"><div class="sidebar"><h2 id="t-page" tabindex="-1">{{viewer?'Preview':'Your page'}}</h2><span class="len">{{length}}</span><button type="button" :aria-pressed="big" @click="big=!big">{{big?'Fit':'Zoom'}}</button><button type="button" class="red" @click="print">Print or save PDF</button></div>
      <preview :resume="shown.resume" :layout="shown.layout" :big="big" :ghost="isEmpty(shown.resume)" @fit="got"/></section></div>
  <div v-if="!desk&&!viewer" class="dock"><a :href="view==='page'?'#write':'#page'">{{view==='page'?'Back to writing':'See the page'}}</a><span>{{length}}</span><button type="button" @click="print">PDF</button></div>
  <teleport to="#print"><sheet :resume="shown.resume" :layout="shown.layout" :base="1"/></teleport>
  <modal-box v-model:open="ask" title="Put this résumé in a link?"><p><b>Anyone with the link can read it</b>, and they can pass it on. You cannot take a link back once it is sent. For a job application, send the PDF.</p><p>These stay out unless you tick them:</p><div class="ticks"><label v-for="(n,k) in LABELS" :key="k" class="tick"><input type="checkbox" v-model="may[k]"> {{n}}</label></div><p class="lb-small">Emails and phone numbers found in your text are removed too. Your name, employers and links stay in, so read it through first.</p><label class="tick"><input type="checkbox" v-model="agree"> I understand that anyone with the link can read this.</label><div class="lb-row"><button type="button" class="lb-main" :disabled="!agree" @click="go">Make the link</button><button type="button" @click="ask=false">Cancel</button></div></modal-box>
  <share-box :open="!!box" @update:open="v=>{if(!v)box=''}" :title="box==='resume'?'Share this résumé':'Share this layout'" :kind="box||'layout'" :payload="payload" :includes="includes" :leaves-out="leaves" :text="box==='resume'?'My résumé':'A résumé layout you can fill in, free and without an account.'"/>
  <p class="lb-sr" role="status">{{live}}</p><toast-bar/>`,
}).mount('#app');

// Phrase lists, the list editor, tricky words and settings.
import { ref, computed, watch } from '../../shared/vue.js';
import { ShareBox, DataBox, say as tell } from '../../shared/ui.js';
import { level } from '../../shared/srs.js';
import { canListen } from '../../shared/speech.js';
import { LANGS, langOf } from './langs.js';
import { SITUATIONS, phrasesOf } from './phrases.js';
import { tricky } from './plan.js';
import { newId, toLink, MAX_ITEMS } from './saved.js';
import { say, stopAll } from './studio.js';
import { data, lang, tag, language, voiceList, voiceOptions, onDevice, maker, store, setLang } from './state.js';
export const LangPick = {
  emits: ['pick'], setup: (_, { emit }) => ({ LANGS, lang, pick: id => { setLang(id); emit('pick', id); } }),
  template: `<div class="langs" role="group" aria-label="Language to practice"><button v-for="l in LANGS" :key="l.id" type="button" :aria-pressed="lang===l.id" @click="pick(l.id)"><b :lang="l.id">{{l.native}}</b><span v-if="l.native!==l.name">{{l.name.replace(' (Mandarin)','')}}</span></button></div>`,
};
const blank = () => ({ t: '', m: '', r: '' });
export const draftFor = l => { data.draft ??= { id: '', lang: l, title: '', items: [] }; return data.draft; };
export const PhrasesView = {
  components: { LangPick, ShareBox }, props: { sit: String },
  setup() {
    const share = ref(null), open = ref(false), from = ref(''), named = ref(false);
    const add = p => {
      if (data.draft && data.draft.lang !== p.lang && data.draft.items.some(i => i.t.trim())) return tell(`Your unfinished list is in ${langOf(data.draft.lang).name}. Save or discard it first.`);
      if (data.draft && data.draft.lang !== p.lang) data.draft = null; const d = draftFor(p.lang); d.items = d.items.filter(i => i.t.trim()); if (d.items.some(i => i.t === p.text)) return tell('Already in your list.'); if (d.items.length >= MAX_ITEMS) return tell(`A list holds up to ${MAX_ITEMS} phrases.`);
      d.items.push({ t: p.text, m: p.mean, r: p.sound }); tell('Added to your list.');
    };
    const edit = l => { const go = () => { data.draft = JSON.parse(JSON.stringify(l)); location.hash = '#edit'; }; if (data.draft?.items.some(i => i.t.trim()) && data.draft.id !== l.id) return tell('Save or discard your unfinished list first.'); go(); };
    const remove = l => { const i = data.lists.indexOf(l), copy = JSON.parse(JSON.stringify(l)); data.lists.splice(i, 1); tell(`“${l.title}” removed.`, () => data.lists.splice(i, 0, copy)); };
    const send = l => { share.value = l; named.value = false; open.value = true; };
    return { SITUATIONS, data, lang, tag, language, langOf, voiceList, phrasesOf, share, open, from, named, add, edit, remove, send, payload: computed(() => share.value && toLink(share.value, named.value ? from.value : '')), hear: p => say(p.text, voiceOptions()),
      status: id => ({ new: '', weak: 'Shaky', learning: 'Learning', strong: 'Solid' })[level(data.progress[id])] };
  },
  template: `<section class="page" aria-labelledby="ph-h"><h2 id="ph-h" tabindex="-1">Phrases</h2><lang-pick></lang-pick>
  <a v-if="data.draft?.items.length" class="draft" href="#edit">Unfinished list: {{data.draft.title||'no title yet'}}, {{data.draft.items.filter(i=>i.t.trim()).length}} phrases. Continue</a>
  <div class="split"><nav class="sits" aria-label="Situations"><a v-for="s in SITUATIONS" :key="s.id" :href="'#phrases/'+lang+'/'+s.id" :aria-current="s.id===sit?'page':null">{{s.name}}</a></nav>
  <div><template v-for="s in SITUATIONS" :key="s.id"><section v-if="s.id===sit"><div class="sit-head"><div><h3>{{s.name}} in {{language.name.replace(' (Mandarin)','')}}</h3><p>{{s.blurb}}</p></div><a class="btn main" :href="'#say/'+lang+'-'+s.id">Practice these {{phrasesOf(lang,s.id).length}}</a></div>
    <ul class="rows"><li v-for="p in phrasesOf(lang,s.id)" :key="p.id"><button type="button" class="round" :disabled="voiceList?.length===0" :aria-label="'Hear: '+p.mean" @click="hear(p)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L13 19V5L7.500 9.500zM16.500 9q2 3 0 6"/></svg></button><div><p class="row-t" :lang="tag">{{p.text}}</p><p v-if="p.sound" class="sound" :lang="tag+'-Latn'">{{p.sound}}</p><p class="row-m">{{p.mean}}</p><p v-if="p.note" class="note">{{p.note}}</p></div><span class="lvl">{{status(p.id)}}</span><button type="button" class="round" :aria-label="'Add to my list: '+p.mean" @click="add(p)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></li></ul></section></template></div></div>
  <section class="mine"><div class="sit-head"><div><h3>Your lists</h3><p>Phrases for one person or place, such as a visit to your grandmother. You can send a list as a link.</p></div><a class="btn" href="#edit">Make a list</a></div>
    <ul v-if="data.lists.length" class="cards"><li v-for="l in data.lists" :key="l.id"><h4>{{l.title}}</h4><p>{{langOf(l.lang).name}}, {{l.items.length}} {{l.items.length===1?'phrase':'phrases'}}</p><div class="lb-row"><a class="btn main" :href="'#list/'+l.id">Practice</a><button type="button" @click="send(l)">Share</button><button type="button" @click="edit(l)">Edit</button><button type="button" class="lb-quiet" @click="remove(l)">Remove</button></div></li></ul><p v-else class="empty">No lists yet. Use the plus buttons above to collect phrases, or type your own.</p></section>
  <share-box v-if="share" v-model:open="open" title="Share this list" kind="list" :payload="payload" :text="share.title" :includes="['the title “'+share.title+'”',share.items.length+(share.items.length===1?' phrase':' phrases')+' with meanings',...(named&&from.trim()?['your name, '+from.trim()]:[])]" :leaves-out="['your progress','recordings','tricky words']"><label class="tick"><input type="checkbox" v-model="named">Add my name</label><label v-if="named" class="field">Name<input v-model="from" maxlength="40" autocomplete="given-name"></label></share-box></section>`,
};
export const EditView = {
  setup() {
    const d = computed(() => data.draft), paste = ref(''), error = ref('');
    if (!data.draft) data.draft = { id: '', lang: lang.value, title: '', items: [blank(), blank(), blank()] }; else if (!data.draft.items.length) data.draft.items = [blank()];
    const real = computed(() => d.value?.items.filter(i => i.t.trim()) ?? []);
    const save = () => {
      if (!real.value.length) { error.value = 'Add at least one phrase first.'; return; }
      const l = { id: d.value.id || newId(), lang: d.value.lang, title: d.value.title.trim() || 'My list', items: real.value.map(i => ({ t: i.t.trim(), m: i.m.trim(), r: i.r.trim() })) }, at = data.lists.findIndex(x => x.id === l.id);
      if (at < 0) data.lists.unshift(l); else data.lists[at] = l; data.draft = null; tell('List saved.'); location.hash = '#phrases';
    };
    const discard = () => { const old = JSON.parse(JSON.stringify(data.draft)); data.draft = null; tell('Changes discarded.', () => { data.draft = old; }); location.hash = '#phrases'; };
    const addPaste = () => { const rows = paste.value.split(/\r?\n/).map(x => x.split('=').map(y => y.trim())).filter(x => x[0]); d.value.items = [...real.value, ...rows.map(([t, m = '', r = '']) => ({ t: t.slice(0, 160), m: m.slice(0, 160), r: r.slice(0, 160) }))].slice(0, MAX_ITEMS); paste.value = ''; error.value = ''; };
    return { d, LANGS, paste, error, MAX_ITEMS, save, discard, addPaste, add: () => d.value.items.push(blank()), drop: i => d.value.items.splice(i, 1), tagLang: computed(() => d.value?.lang) };
  },
  template: `<section v-if="d" class="page" aria-labelledby="ed-h"><h2 id="ed-h" tabindex="-1">{{d.id?'Edit list':'Make a list'}}</h2><p class="lead">What you type is saved as you go.</p>
  <div class="two"><label class="field">Title<input v-model="d.title" maxlength="80" placeholder="Useful at my grandmother’s house"></label><label class="field">Language<select v-model="d.lang"><option v-for="l in LANGS" :value="l.id">{{l.name}}</option></select></label></div>
  <ol class="edit"><li v-for="(i,n) in d.items" :key="n"><span class="num" aria-hidden="true">{{n+1}}</span><label class="field">Phrase<input v-model="i.t" :lang="tagLang" maxlength="160"></label><label class="field">Meaning<input v-model="i.m" maxlength="160"></label><label class="field">How it sounds (optional)<input v-model="i.r" maxlength="160"></label><button type="button" class="round" :aria-label="'Remove phrase '+(n+1)" @click="drop(n)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></li></ol>
  <p v-if="d.lang==='ja'" class="lb-small">Tip: if you write a phrase in kana, put the kanji version under “How it sounds”, or the other way round. Then either spelling is accepted when you say it.</p>
  <button type="button" class="btn" :disabled="d.items.length>=MAX_ITEMS" @click="add">Add another phrase</button>
  <details><summary>Paste several at once</summary><label class="field">One phrase per line. Add the meaning after an equals sign.<textarea v-model="paste" rows="4" placeholder="Gracias = Thank you"></textarea></label><button type="button" class="btn" :disabled="!paste.trim()" @click="addPaste">Add these lines</button></details>
  <p class="lb-bad" role="alert">{{error}}</p><div class="lb-row"><button type="button" class="lb-main" @click="save">Save list</button><button type="button" class="lb-quiet" @click="discard">Discard</button></div></section>`,
};
export const TrickyView = {
  components: { LangPick }, setup: () => ({ language, tag, voiceList, words: computed(() => tricky(data, lang.value)), hear: w => say(w.text, voiceOptions(0.6)) }),
  template: `<section class="page" aria-labelledby="tr-h"><h2 id="tr-h" tabindex="-1">Tricky words</h2><lang-pick></lang-pick><p class="lead">A word lands here after it was missed twice. Say it well two times in a row and it leaves.</p>
  <template v-if="words.length"><a class="btn main" href="#drill">Start the slow drill, {{Math.min(6,words.length)}} {{words.length===1?'word':'words'}}</a><ul class="rows"><li v-for="w in words" :key="w.key"><button type="button" class="round" :disabled="voiceList?.length===0" :aria-label="'Hear '+w.text" @click="hear(w)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L13 19V5L7.500 9.500zM16.500 9q2 3 0 6"/></svg></button><div><p class="row-t" :lang="tag">{{w.text}}</p><p class="row-m">From <span :lang="tag">{{w.from}}</span>{{w.mean?', '+w.mean:''}}</p></div><span class="lvl">Missed {{w.missed}} times</span></li></ul></template>
  <p v-else class="empty">Nothing tricky in {{language.name}} right now.</p></section>`,
};
export const SettingsView = {
  components: { DataBox },
  setup() {
    watch(lang, stopAll);
    return { data, lang, tag, language, voiceList, onDevice, maker, store, canListen: canListen(), LANGS, setLang, setRegion: v => { stopAll(); data.region[lang.value] = v; delete data.voice[lang.value]; }, setVoice: v => { data.voice[lang.value] = v; }, test: () => say(phrasesOf(lang.value)[0].text, voiceOptions()) };
  },
  template: `<section class="page" aria-labelledby="se-h"><h2 id="se-h" tabindex="-1">Settings</h2><div class="panels">
  <section><h3>Voice and accent</h3><label class="field">Language<select :value="lang" @change="setLang($event.target.value)"><option v-for="l in LANGS" :value="l.id">{{l.name}}</option></select></label>
    <label v-if="language.regions.length>1" class="field">Accent<select :value="tag" @change="setRegion($event.target.value)"><option v-for="r in language.regions" :value="r[0]">{{r[1]}}</option></select></label>
    <label v-if="voiceList?.length" class="field">Voice<select :value="data.voice[lang]||voiceList[0].voiceURI" @change="setVoice($event.target.value)"><option v-for="v in voiceList" :value="v.voiceURI">{{v.name}}{{v.localService?'':' (online)'}}</option></select></label><p v-else-if="voiceList" class="hint">This browser has no {{language.name}} voice.</p>
    <button type="button" class="btn" :disabled="!voiceList?.length" @click="test">Test the voice</button><p class="lb-small">Voices marked “online” are made by the browser’s maker, which receives the text of the phrase.</p></section>
  <section><h3>Where your voice goes</h3><template v-if="canListen"><p v-if="onDevice">Your browser says it can recognize {{language.name}} on this device, so checking your words sends nothing out.</p><p v-else>Your browser does not have {{language.name}} recognition ready on this device. Checking your words may send your voice to {{maker?maker+'’s':'its maker’s'}} speech service.</p><label class="tick"><input type="checkbox" v-model="data.service">Allow the browser’s speech service when on-device recognition isn’t ready</label></template><p v-else>This browser has no speech recognition. You can still record yourself and compare by ear.</p><p>Recordings you make by ear stay in the open tab. They are never saved unless you download one.</p></section>
  <section><h3>Your data</h3><data-box :store="store"></data-box></section></div></section>`,
};

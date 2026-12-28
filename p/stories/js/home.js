// The library page and the page for pasted text.
import { sayAloud, talk, hush } from './voice.js';
import { ref, computed, nextTick, onUnmounted } from '../../shared/vue.js';
import { data, textById, today, cardIds, LANGS, MAX_TEXT, MAX_TEXTS } from './state.js';
import { STORIES } from './stories.js';
import { LanternArt, StoryPic, MoreStories } from './art.js';
import { pastedParagraphs, sentenceSpans } from './text.js';
import { due } from '../../shared/srs.js';
import { say } from '../../shared/ui.js';
const under = id => { const s = textById(id), p = data.places[id]; return s && p && p.n > 0 ? { s, n: Math.min(p.n, s.lines.length - 1) } : null; };
export const HomeView = {
  components: { LanternArt, StoryPic, MoreStories },
  props: { error: String },
  setup() {
    const open = computed(() => under(data.last) ?? [...STORIES, ...data.texts].map(x => under(x.id)).find(Boolean) ?? null);
    const hero = computed(() => {
      if (open.value) return { ...open.value, mode: 'go' };
      const s = STORIES.find(x => !data.done[x.id]); return s ? { s, n: 0, mode: 'new' } : { s: STORIES[0], n: 0, mode: 'again' };
    });
    const pic = s => s.scenes?.[0]?.pic, scenePic = computed(() => { const { s, n } = hero.value; return s.scenes.findLast(c => c.first <= n)?.pic ?? pic(s); });
    const words = s => data.words.filter(w => w.from === s.id).length, ready = computed(() => due(data.cards, cardIds()).length);
    const state = s => under(s.id) ? `You are on line ${under(s.id).n + 1} of ${s.lines.length}` : data.done[s.id] ? 'Finished' + (words(s) ? `. ${words(s)} saved word${words(s) === 1 ? '' : 's'} marked` : '') : `About ${s.minutes} minutes`;
    const previewing = ref(false);
    onUnmounted(() => { hush(); talk.error = ''; });
    async function preview() {
      if (previewing.value) { hush(); return; }
      const s = hero.value.s;
      previewing.value = true;
      try { await sayAloud(s.lines[0].text, { lang: s.lang }); }
      finally { previewing.value = false; }
    }
    return { preview, previewing, talk, data, hero, scenePic, others: computed(() => STORIES.filter(s => s.id !== hero.value.s.id)), pic, words, ready, state };
  },
  template: `<div class="page home"><p v-if="error" class="banner err" role="alert">{{error}} You can still pick a story below.</p>
    <section class="hero" aria-labelledby="view-h"><a :href="'#read/'+hero.s.id" class="hero-pic" tabindex="-1" aria-hidden="true"><story-pic v-if="scenePic" :pic="scenePic" eager silent sizes="(min-width:1000px) 58vw, 96vw"/><lantern-art v-else lit big/></a>
      <div class="hero-text"><h1 id="view-h" tabindex="-1">{{hero.s.title}}</h1><p class="by">{{hero.s.by}}</p>
        <template v-if="hero.mode==='go'"><p>You stopped here, on line {{hero.n+1}} of {{hero.s.lines.length}}:</p><blockquote :lang="hero.s.lang">{{hero.s.lines[hero.n].text}}</blockquote><p><a class="btn main" :href="'#read/'+hero.s.id">Keep reading</a></p></template>
        <template v-else-if="hero.mode==='new'"><p class="lead">{{hero.s.blurb}}</p><p class="lb-small">About {{hero.s.minutes}} minutes. Read one line at a time, listen, or tap a dotted word for help.</p><p class="lb-row"><button type="button" class="btn" @click="preview">{{previewing?'Stop listening':'Listen to the first line'}}</button><a class="btn main" :href="'#read/'+hero.s.id">Start reading</a></p><p v-if="talk.error" role="status">{{talk.error}}</p></template>
        <template v-else><p class="lead">You have finished both stories.</p><p>{{words(hero.s)?'Read this one again and look for the words you saved. They are marked.':'You can read this one again at any time.'}}</p><p><a class="btn main" :href="'#read/'+hero.s.id">Read it again</a></p></template></div></section>
    <div class="shelf"><section v-for="s in others" :key="s.id" class="other"><a :href="'#read/'+s.id"><story-pic :pic="pic(s)" silent still sizes="(min-width:1000px) 30vw, 96vw"/><h2>{{s.title}}</h2></a><p>{{s.blurb}}</p><p class="lb-small">{{s.by}}. {{state(s)}}.</p></section>
      <div class="side"><section><h2><a href="#words">Your words</a></h2><p v-if="data.words.length">{{data.words.length}} saved. {{ready?ready+' ready to go over.':'None are due today.'}}</p><p v-else>Tap a word while you read to see what it means. It is kept for you here.</p></section>
      <section><h2><a href="#paste">Your own text</a></h2><p>Paste homework, a poem or a letter and read it one line at a time. It stays on this device.</p><ul v-if="data.texts.length" class="mini"><li v-for="t in data.texts.slice(0,3)" :key="t.id"><a :href="'#read/'+t.id">{{t.title}}</a></li></ul></section></div></div>
    <more-stories/></div>`,
};
const firstWords = text => { const p = pastedParagraphs(text)[0] ?? text, [a, b] = sentenceSpans(p)[0] ?? [0, 60]; return p.slice(a, b).split(' ').slice(0, 8).join(' ').slice(0, 60).replace(/[\s.,;:。，]+$/, ''); };
export const PasteView = {
  setup() {
    const error = ref(''), d = computed(() => data.draft);
    async function add() {
      const text = d.value.text.trim(); if (!/[\p{L}\p{N}]/u.test(text)) error.value = 'Paste or type some text first.'; else if (text.length > MAX_TEXT) error.value = `That is ${text.length.toLocaleString('en-US')} characters. The most is ${MAX_TEXT.toLocaleString('en-US')}, so read it in parts.`; else if (data.texts.length >= MAX_TEXTS) error.value = `You have ${MAX_TEXTS} texts, which is the most. Remove one first.`; else error.value = '';
      if (error.value) { await nextTick(); document.getElementById('own-text').focus(); return; }
      let id = 't' + Date.now().toString(36); while (data.texts.some(t => t.id === id)) id += '0';
      data.texts.unshift({ id, title: d.value.title.trim() || firstWords(text), text, lang: d.value.lang, day: today() }); data.draft = { title: '', text: '', lang: d.value.lang }; location.hash = 'read/' + id;
    }
    function drop(t) { const i = data.texts.indexOf(t), place = data.places[t.id], done = data.done[t.id]; data.texts.splice(i, 1); delete data.places[t.id]; delete data.done[t.id]; if (data.last === t.id) data.last = ''; say(`Removed “${t.title}”`, () => { data.texts.splice(i, 0, t); if (place) data.places[t.id] = place; if (done) data.done[t.id] = done; }); nextTick(() => document.getElementById('view-h')?.focus()); }
    return { data, d, error, add, drop, LANGS, MAX_TEXT, lines: t => textById(t.id)?.lines.length };
  },
  template: `<div class="page paste"><h1 id="view-h" tabindex="-1">Your own text</h1><p>Paste something you need to read. It stays on this device, and it is never put in a share link.</p>
    <form @submit.prevent="add"><label class="field">Text<textarea id="own-text" v-model="d.text" rows="9" :aria-invalid="!!error" aria-describedby="own-error own-count"></textarea></label><p id="own-count" class="lb-small">{{d.text.length.toLocaleString('en-US')}} of {{MAX_TEXT.toLocaleString('en-US')}} characters</p><p id="own-error" class="lb-bad" role="alert">{{error}}</p>
      <div class="two"><label class="field">Title (optional)<input v-model="d.title" maxlength="80"></label><label class="field">Language<select v-model="d.lang"><option v-for="l in LANGS" :key="l[0]" :value="l[0]">{{l[1]}}</option></select></label></div><p><button class="btn main">Read it</button></p></form>
    <section v-if="data.texts.length"><h2>Saved texts</h2><ul class="wordlist"><li v-for="t in data.texts" :key="t.id"><div><h3><a :href="'#read/'+t.id">{{t.title}}</a></h3><p class="lb-small">{{data.places[t.id]?'On line '+(data.places[t.id].n+1)+' of '+lines(t):data.done[t.id]?'Finished':lines(t)+(lines(t)===1?' line':' lines')}}</p></div><div class="lb-row"><button type="button" class="lb-quiet" :aria-label="'Remove '+t.title" @click="drop(t)">Remove</button></div></li></ul></section></div>`,
};

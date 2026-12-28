// Word cards, the saved word list, review and sending words to the spelling app.
import { ref, computed, watch, nextTick, onUnmounted } from '../../shared/vue.js';
import { data, ui, today, store, savedWord, saveWord, dropWord, cardIds, textById } from './state.js';
import { lookup, entry, choices } from './glossary.js';
import { sayAloud, talk, hush } from './voice.js';
import { ModalBox, say } from '../../shared/ui.js';
import { makeLink, copy } from '../../shared/share.js';
import { review, session, due, level, seeded } from '../../shared/srs.js';
import { diffDays } from '../../shared/dates.js';

/** How a word is filed: by its glossary entry, or in small letters. */
export const wordKey = (t, english = true) => (english && lookup(t)?.w) || t.toLowerCase().replace(/’/g, "'");
export function openWord({ t, first, s, story }) {
  const english = story.lang.startsWith('en'), g = english ? lookup(t) : null, w = g ? g.w : wordKey(t, english);
  const ctx = { t: g || first ? t.toLowerCase() : t, w, s, g, own: story.own, from: story.id, lang: story.lang, fresh: false };
  // Words with a meaning are kept as soon as they are looked up. Others wait for the button.
  if (g) ctx.fresh = saveWord(ctx) === 'new'; else if (savedWord(w)) saveWord(ctx);
  talk.error = ''; ui.word = ctx;
}
export const WordCard = {
  components: { ModalBox },
  setup() {
    const c = computed(() => ui.word), saved = computed(() => c.value && savedWord(c.value.w));
    return {
      c, saved, talk, close: () => { hush(); ui.word = null; }, hear: t => sayAloud(t, { lang: c.value.lang, own: c.value.own }),
      keep() { if (saveWord(c.value) === 'full') say('Your word list is full. Remove some words first.'); }, drop: () => dropWord(c.value.w),
    };
  },
  template: `<modal-box class="wordbox" :open="!!c" :title="c?c.t:''" @update:open="close"><template v-if="c">
    <p v-if="c.g" class="sayit">Say {{c.g.w===c.t?'it':'“'+c.g.w+'”'}}: <b>{{c.g.say}}</b></p>
    <img v-if="c.w==='observatory'" src="pics/stars-6-720.webp" width="720" height="387" style="width:100%;height:auto;border-radius:12px" alt="Pria beside the telescope inside the observatory.">
    <p v-if="c.g" class="means">{{c.g.means}}</p><p v-else class="lb-small">There is no written meaning for this word. You can hear it and keep it, then add your own note.</p>
    <p v-if="talk.error" class="lb-bad" role="alert">{{talk.error}}</p>
    <label v-if="saved&&!c.g" class="field">Your note<input v-model="saved.note" maxlength="200" placeholder="What do you think it means?"></label>
    <div class="lb-row"><button type="button" class="lb-main" @click="hear(c.t)">Hear it</button><button v-if="!saved" type="button" @click="keep">Keep this word</button><button v-else type="button" @click="drop">Remove from my words</button></div>
    <p role="status" class="lb-small">{{saved?'It is in your words.':''}}</p></template></modal-box>`,
};
/** Every word of the lit line as a button, so nothing needs a tap on small text. */
export const LineWords = {
  components: { ModalBox },
  setup() { const l = computed(() => ui.list); return { l, words: computed(() => l.value?.line.tokens.filter((t, i, a) => t.word && a.findIndex(x => x.t.toLowerCase() === t.t.toLowerCase()) === i) ?? []), hard: t => l.value.story.lang.startsWith('en') && lookup(t.t), pick(t) { const { line, story } = l.value; ui.list = null; nextTick(() => openWord({ t: t.t, first: line.tokens.find(x => x.word) === t, s: line.text, story })); }, close: () => { ui.list = null; } }; },
  template: `<modal-box :open="!!l" title="Words in this line" @update:open="close"><template v-if="l"><p class="lb-small">Pick a word to hear it. Words with dots have a meaning too.</p><div class="lb-row wordrow" :lang="l.story.lang"><button v-for="t in words" :key="t.at" type="button" :class="{hard:hard(t)}" @click="pick(t)">{{t.t}}</button></div></template></modal-box>`,
};

const rowOf = id => data.words.find(w => 'w:' + w.w === id);
const mark = (s, w) => { const forms = entry(w)?.forms ?? [w], low = s.toLowerCase().replace(/’/g, "'"); for (const f of forms) { const m = low.match(new RegExp(`(^|[^\\p{L}])${f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}])`, 'u')), at = m ? m.index + m[1].length : -1; if (at >= 0) return [s.slice(0, at), s.slice(at, at + f.length), s.slice(at + f.length)]; } const at = low.indexOf(w); return at < 0 ? [s, '', ''] : [s.slice(0, at), s.slice(at, at + w.length), s.slice(at + w.length)]; };
export const WordsView = {
  components: { ModalBox },
  setup() {
    const q = computed(() => data.quiz), id = computed(() => q.value?.ids[q.value.at]), row = computed(() => id.value && rowOf(id.value)), g = computed(() => row.value && row.value.lang.startsWith('en') ? entry(row.value.w) : null);
    const opts = computed(() => g.value ? choices(g.value.w, seeded(id.value + q.value.salt)) : []), sentence = computed(() => row.value && mark(g.value ? g.value.line : row.value.s, row.value.w));
    const finished = computed(() => q.value && q.value.at >= q.value.ids.length), waiting = computed(() => due(data.cards, cardIds()).length), fresh = computed(() => data.words.filter(w => !data.cards['w:' + w.w]).length);
    const focus = sel => nextTick(() => document.querySelector(sel)?.focus());
    function start() { data.quiz = { ids: session(data.cards, cardIds(), { size: 8, fresh: 8 }), at: 0, right: 0, picked: '', open: false, salt: String(Date.now()) }; focus('#q-h'); }
    function answer(w) { if (q.value.picked) return; const ok = w === row.value.w; data.quiz.picked = w || '-'; if (ok) data.quiz.right++; review(data.cards, id.value, ok); focus('#q-next'); }
    const next = () => { Object.assign(data.quiz, { at: q.value.at + 1, picked: '', open: false }); focus('#q-h'); }, stop = () => { data.quiz = null; focus('#view-h'); };
    // A word removed in another tab, or by an import, is passed over.
    watch(() => [q.value?.at, row.value], () => { if (q.value && !finished.value && !row.value) data.quiz.at++; }, { immediate: true });
    const back = w => { const c = data.cards['w:' + w]; if (!c?.due) return 'New'; const n = diffDays(today(), c.due); return n <= 0 ? 'Ready to go over' : n === 1 ? 'Back tomorrow' : `Back in ${n} days`; };
    // Spelling link: only words met in the built-in stories, never the person's own text.
    const send = ref(false), url = ref(''), error = ref(''), note = ref(''), pub = computed(() => data.words.filter(w => !w.own)), priv = computed(() => data.words.filter(w => w.own));
    async function openSend() { url.value = ''; error.value = ''; note.value = ''; send.value = true; try { url.value = await makeLink('list', { name: 'Lantern Stories words', words: pub.value.slice(0, 60).map(w => { const s = entry(w.w)?.line ?? w.s; return s ? { w: w.w, s } : { w: w.w }; }) }, new URL('../spell/', location.href).pathname); } catch (e) { error.value = e.message; } }
    const copyAll = async () => { note.value = await copy(data.words.map(w => w.w).join('\n')) === 'copied' ? 'Words copied.' : 'The words could not be copied.'; };
    const remove = w => { const undo = dropWord(w); say(`Removed “${w}”`, undo); focus('#view-h'); };
    onUnmounted(() => { hush(); talk.error = ''; });
    const source = w => {
      const n = textById(w.from)?.lines.findIndex(line => line.text === w.s);
      return n >= 0 ? '#read/' + w.from + '/' + n : '';
    };
    return { source, data, q, row, g, opts, sentence, finished, waiting, fresh, start, answer, next, stop, back, entry, remove, send, openSend, url, error, note, copyAll, pub, priv, talk, level: w => level(data.cards['w:' + w]), title: w => textById(w.from)?.title ?? 'a text you removed', hear: w => sayAloud(w.w, { lang: w.lang, own: w.own }), hearLine: () => sayAloud(sentence.value.join(''), { lang: row.value.lang, own: !g.value && row.value.own }), n: (k, w) => `${k} ${w}${k === 1 ? '' : 's'}` };
  },
  template: `<div class="page words"><h1 id="view-h" tabindex="-1">Your words</h1>
    <p v-if="talk.error" class="lb-bad" role="alert">{{talk.error}}</p>
    <template v-if="!data.words.length"><p>You have no words yet. While you read, tap a word with dots under it. You will see what it means, and it will be kept here.</p><p><a class="btn" href="#home">Pick a story</a></p></template>
    <section v-else-if="q" class="quiz" aria-labelledby="q-h">
      <template v-if="finished"><h2 id="q-h" tabindex="-1">All done</h2><p>You knew {{q.right}} of {{n(q.ids.length,'word')}}. The ones you knew will wait longer before they come back.</p><div class="lb-row"><button type="button" class="lb-main" @click="stop">Back to the list</button><button type="button" @click="start">Go again</button></div></template>
      <template v-else-if="row"><p class="lb-small">Word {{q.at+1}} of {{q.ids.length}}</p><h2 id="q-h" tabindex="-1">What does “{{row.w}}” mean?</h2>
        <p class="fresh-line" :lang="row.lang"><span>{{sentence[0]}}</span><mark>{{sentence[1]}}</mark><span>{{sentence[2]}}</span></p><p><button type="button" class="textbtn" @click="hearLine">Hear the sentence</button></p>
        <div v-if="g" class="opts"><button v-for="o in opts" :key="o.w" type="button" :aria-disabled="!!q.picked" :class="{yes:q.picked&&o.w===row.w,no:q.picked===o.w&&o.w!==row.w}" @click="answer(o.w)">{{o.means}}<b v-if="q.picked&&o.w===row.w"> ✓ Right meaning</b><b v-else-if="q.picked===o.w"> ✗ Not this one</b></button></div>
        <template v-else><p v-if="!q.open&&!q.picked"><button type="button" class="btn" @click="data.quiz.open=true">Show my note</button></p><p v-else class="means">{{row.note||'You have not written a note for this word. You can add one in the list.'}}</p><div v-if="!q.picked" class="lb-row"><button type="button" @click="answer(row.w)">I knew it</button><button type="button" @click="answer('')">Not yet</button></div></template>
        <div role="status"><p v-if="q.picked">{{q.picked===row.w?'Yes, you know this one.':'That is fine. It will come back tomorrow.'}}</p></div><div class="lb-row"><button v-if="q.picked" id="q-next" type="button" class="lb-main" @click="next">{{q.at+1===q.ids.length?'Finish':'Next word'}}</button><button type="button" class="lb-quiet" @click="stop">Stop for now</button></div></template>
    </section>
    <template v-else><p>{{waiting?n(waiting,'word')+' ready to go over.':fresh?n(fresh,'new word')+' to try.':'Nothing is due today. You can still practice.'}} Each word comes back in a new sentence.</p>
      <div class="lb-row"><button type="button" class="lb-main" @click="start">Go over my words</button><button type="button" @click="openSend">Practice spelling them</button></div>
      <ul class="wordlist"><li v-for="w in data.words" :key="w.w"><div><h2 :lang="w.lang">{{w.w}}</h2><p v-if="w.lang.startsWith('en')&&entry(w.w)">{{entry(w.w).means}}</p><label v-else class="field"><span class="lb-sr">Your note for {{w.w}}</span><input v-model="w.note" maxlength="200" placeholder="Add your own note"></label><p class="lb-small">From {{title(w)}}. <a v-if="source(w)" :href="source(w)">Read this sentence</a> {{back(w.w)}}.</p></div><div class="lb-row"><button type="button" :aria-label="'Hear '+w.w" @click="hear(w)">Hear</button><button type="button" class="lb-quiet" :aria-label="'Remove '+w.w" @click="remove(w.w)">Remove</button></div></li></ul>
      <modal-box v-model:open="send" title="Practice spelling"><p>This opens Spellbound, another free app on this site, with your words in the link.</p><p><b>In the link:</b> {{n(Math.min(60,pub.length),'word')}} from the stories, each with a sentence.</p><p v-if="priv.length"><b>Left out:</b> {{n(priv.length,'word')}} from your own text, and your progress. Copy the words and paste them there if you want them too.</p><p v-if="error" class="lb-bad" role="alert">{{error}}</p><div class="lb-row"><a v-if="url&&pub.length" class="btn main" :href="url">Open in Spellbound</a><button type="button" @click="copyAll">Copy my words</button></div><p role="status">{{note}}</p></modal-box>
    </template></div>`,
};

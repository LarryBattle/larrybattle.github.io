// Practice and tests. While a word is being asked, it is not in the page at all: not as text, label or attribute.
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from '../../../shared/vue.js';
import { d, voice, tell, quiet, spoken, masked, lookUp, tricky, go, list, planOf, today } from '../state.js';
import { word, answer, writeAgain, next, useMethod, usePen, markInk, missedIds, start } from '../run.js';
import { tipFor, vowelWords, soundsLike } from '../words.js';
import { straight, mark } from '../check.js';
import { when } from '../plan.js';
import { burst } from '../../../shared/motion.js';
import { Letters, Pad } from './bits.js';
import { Orla } from './orla.js';

/** After handwriting: the word is shown next to the writing and the person marks each wrong letter. */
const SelfMark = {
  components: { Pad }, props: { word: String, ink: Array, last: Boolean }, emits: ['done'],
  setup(p, { emit }) { const bad = ref([]), chars = computed(() => [...p.word]); watch(() => [p.word, p.ink], () => { bad.value = []; }); return { bad, chars, flip: i => { bad.value = bad.value.includes(i) ? bad.value.filter(x => x !== i) : [...bad.value, i].sort((a, b) => a - b); }, done: () => emit('done', bad.value) }; },
  template: `<div class="selfmark"><pad :model-value="ink" readonly label="Your writing"></pad><p><b>Compare it with the word.</b> Press any letter you missed or got wrong.</p><div class="marks" role="group" :aria-label="'Letters of '+word"><button v-for="(ch,i) in chars" :key="i" type="button" :aria-pressed="bad.includes(i)" :aria-label="(ch===' '?'space':ch)+', letter '+(i+1)" @click="flip(i)">{{ch}}</button></div><div class="lb-row"><button type="button" class="lb-main" data-next @click="done">{{bad.length?'Save: '+bad.length+' to work on':'It’s all correct'}}</button></div></div>`,
};
export const PracticeView = {
  components: { Letters, Pad, SelfMark, Orla },
  setup() {
    const box = ref(null), hearBtn = ref(null), root = ref(null), r = computed(() => d.run), x = computed(() => r.value && r.value.phase !== 'done' && r.value.phase !== 'mark' ? word(r.value) : null);
    const alike = computed(() => x.value ? soundsLike(x.value.w).length > 0 : false), useSentence = computed(() => !!x.value?.s && (alike.value || d.settings.sentence));
    const inking = ref(false), empty = ref(false);
    const hear = async slow => { focusBox(); await tell(spoken(x.value, useSentence.value), slow); };
    const focusBox = () => nextTick(() => box.value?.focus({ preventScroll: false }));
    const focusNext = () => nextTick(() => root.value?.querySelector('[data-next]')?.focus());
    const cover = () => { r.value.phase = 'ask'; focusBox(); };
    const again = () => { r.value.phase = 'look'; r.value.peeks++; focusNext(); };
    const move = () => { quiet(); empty.value = false; inking.value = false; };
    function check() {
      if (r.value.pen) { if (!r.value.ink.length) { empty.value = true; return; } move(); if (r.value.kind === 'test') { answer(); arrive(); } else { inking.value = true; focusNext(); } return; }
      if (!r.value.typed.trim()) { empty.value = true; focusBox(); return; }
      const test = r.value.kind === 'test'; move(); answer(); if (test) arrive(); else settle();
    }
    const skip = () => { move(); const test = r.value.kind === 'test'; r.value.typed = ''; r.value.ink = []; answer(test || !r.value.pen ? null : { right: false, missed: [], typed: [], why: '' }); test ? arrive() : settle(); };
    const settle = () => { focusNext(); nextTick(() => r.value?.last?.right && burst(root.value?.querySelector('.letters'), { colors: ['#f0b833', '#e8568f', '#7a45c4'], count: 10 })); };
    const marked = m => { inking.value = false; answer({ right: !m.length, missed: m }); settle(); };
    function arrive() { if (!r.value) return; if (r.value.phase === 'ask') { if (r.value.method === 'hear') hear(); else focusBox(); } else if (r.value.phase === 'done') nextTick(() => root.value?.querySelector('h2')?.focus()); else focusNext(); }
    const onward = () => { next(); arrive(); }, retry = () => { writeAgain(); focusBox(); };
    const swap = m => { move(); useMethod(m); arrive(); };
    // Speaking needs a tap first. After a refresh there has been none, so wait for the button instead of failing.
    onMounted(() => { if (!r.value) return go('today'); if (r.value.phase === 'ask' && r.value.method === 'hear' && navigator.userActivation?.hasBeenActive === false) hearBtn.value?.focus(); else arrive(); }); onBeforeUnmount(quiet);
    watch(r, v => { if (!v) go('today'); });
    watch(() => voice.state, s => { if (s === 'no' && r.value?.method === 'hear') { useMethod('look'); arrive(); } });
    const done = computed(() => { if (r.value?.phase !== 'done') return null; const ids = Object.keys(r.value.results), miss = missedIds(r.value).map(id => ({ ...lookUp(id, r.value.listId), spots: r.value.kind === 'test' ? r.value.answers.find(a => a.id === id)?.missed ?? [] : tricky(id), a: r.value.answers.find(a => a.id === id) })); return { total: ids.length, right: ids.length - miss.length, miss, pages: r.value.pages.map(id => lookUp(id, r.value.listId)) }; });
    const upNext = computed(() => { const p = r.value?.listId && r.value.listId === list.value?.id ? planOf(list.value) : null, n = p?.days.find(x => !x.done); return n ? `${when(n.date, today.value)}: ${n.kind === 'test' ? 'test day' : n.kind === 'rehearse' ? 'a practice test' : n.fresh.length ? `${n.fresh.length} new word${n.fresh.length === 1 ? '' : 's'}` : 'go over the words'}.` : ''; });
    const silent = new Set([...'aeiou'].flatMap(v => vowelWords(v, 'long')).filter(w => /[aeiou][^aeiou]e$/.test(w)));
    const pattern = computed(() => (done.value?.miss ?? []).filter(m => silent.has(m.w.toLowerCase())).map(m => m.w));
    const missing = (typed, word) => typed ? mark(typed, word).steps.filter(s => s.type === 'missing').map(s => s.index) : [];
    return { pattern, missing, d, r, x, box, hearBtn, root, hear, cover, again, check, skip, marked, onward, retry, swap, usePen, inking, empty, voice, masked, tricky, tipFor, straight, go, done, upNext, start, alike, move,
      isTest: computed(() => r.value?.kind === 'test'), markWord: computed(() => r.value?.phase === 'mark' ? lookUp(r.value.answers[r.value.marking].id, r.value.listId) : null), markDone: m => { markInk(m); arrive(); },
      missedAgain: () => { const ids = missedIds(r.value), l = d.lists.find(l => l.id === r.value.listId); start(l ? 'practice' : 'review', l ?? null, ids).then(arrive); }, quit: () => { quiet(); go('today'); } };
  },
  template: `<div v-if="r" ref="root" class="spread one run"><section class="leaf wide">
<header class="runhead"><p><b>{{isTest?'Practice test':r.kind==='review'?'Old words':r.name}}</b><span v-if="r.phase!=='done'&&r.phase!=='mark'">Word {{r.at+1}} of {{r.q.length}}</span></p><button v-if="r.phase!=='done'" type="button" class="link" @click="quit">Stop</button></header>
<progress v-if="r.phase!=='done'" :value="r.phase==='mark'?r.marking:r.at" :max="r.q.length" aria-label="Progress"></progress>

<template v-if="r.phase==='look'"><h2>Look at the word</h2><p class="shown"><letters :word="x.w" :missed="tricky(x.id)"></letters></p><p v-if="x.s" class="sent">{{x.s}}</p><p v-if="tipFor(x.w)&&!isTest" class="tip">{{tipFor(x.w)}}</p><p v-if="tricky(x.id).length" class="lb-small">The gold letters are ones you missed before.</p><div class="lb-row center"><button type="button" class="lb-main big" data-next @click="cover">Cover it</button><button v-if="voice.state==='yes'" type="button" @click="swap('hear')">Listen instead</button></div></template>

<template v-else-if="r.phase==='ask'&&!inking">
<h2 class="lb-sr">Word {{r.at+1}}</h2>
<div v-if="r.method==='hear'" class="hear"><button ref="hearBtn" type="button" class="hearbtn" :class="{busy:voice.busy}" @click="hear(false)"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 12v8h6l8 7V5l-8 7z" fill="currentColor"/><path d="M22 11c3 3 3 7 0 10M25 7c6 5 6 13 0 18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>Hear the word</button><button type="button" class="btn" @click="hear(true)">Slower</button></div>
<p v-else class="covered">Now write it from memory.</p>
<p v-if="voice.problem" class="note" role="alert">{{voice.problem}}</p>
<p v-if="x.s" class="sent">{{masked(x)}}</p>
<form @submit.prevent="check" autocomplete="off"><template v-if="r.pen"><p class="lb-small">Write the word with a finger, pen or mouse.</p><pad v-model="r.ink"></pad></template>
<label v-else class="field answer">Your spelling<input ref="box" v-model="r.typed" type="text" name="answer-box" maxlength="60" autocomplete="off" autocapitalize="off" :autocorrect.attr="'off'" spellcheck="false" data-gramm="false" data-lpignore="true" data-1p-ignore enterkeyhint="go" :aria-describedby="empty?'empty':null"></label>
<p v-if="empty" id="empty" class="lb-bad" role="alert">Write the word first, or choose “I don’t know”.</p>
<div class="lb-row center"><button type="submit" class="lb-main big">{{isTest?(r.at+1<r.q.length?'Next word':'Finish'):'Check'}}</button><button type="button" @click="skip">I don’t know</button></div></form>
<div class="ways"><button v-if="r.method==='look'&&!isTest" type="button" class="link" @click="again">Look again</button><button v-if="r.method==='hear'" type="button" class="link" @click="swap('look')">Look, cover, write instead</button><button v-else-if="voice.state==='yes'" type="button" class="link" @click="swap('hear')">Listen instead</button><button type="button" class="link" @click="usePen(!r.pen)">{{r.pen?'Type instead':'Write by hand'}}</button></div>
</template>

<template v-else-if="r.phase==='ask'&&inking"><h2>Check your writing</h2><self-mark :word="x.w" :ink="r.ink" @done="marked"></self-mark></template>

<div v-else-if="r.phase==='shown'" class="result" :class="r.last.right?'yes':'no'">
<h2>{{r.last.right?'Correct':'Not quite'}}</h2>
<p v-if="!r.last.right&&r.last.typed.length" class="wrote"><span>You wrote</span> <span class="lb-sr">{{r.last.typed.map(t=>t.ch).join('')}}</span><span aria-hidden="true"><i v-for="(t,i) in r.last.typed" :key="i" :class="{x:!t.ok}">{{t.ch}}</i></span></p>
<p class="shown"><letters :word="x.w" :insertions="missing(r.typed,x.w)" :missed="r.last.missed" :rise="r.last.right" note="Missed"></letters><svg v-if="r.last.right" class="tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l5 5L20 6" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg></p>
<div role="status"><p v-if="r.last.why" class="why">{{r.last.why}}</p><p v-if="r.last.note" class="why">{{r.last.note}}</p><p v-if="r.pages.includes(x.id)&&r.last.right&&!r.retry" class="why">New page for your spellbook!</p></div>
<p v-if="tipFor(x.w)" class="tip">{{tipFor(x.w)}}</p><p v-if="x.s" class="sent">{{x.s}}</p>
<div class="lb-row center"><button v-if="!r.last.right" type="button" class="lb-main big" data-next @click="retry">Write it again</button><button type="button" :class="r.last.right?'lb-main big':''" :data-next="r.last.right?'':null" @click="onward">{{r.at+1<r.q.length?'Next word':'Finish'}}</button></div>
<p v-if="!r.last.right&&!r.retry" class="lb-small">This word will come round again at the end.</p></div>

<template v-else-if="r.phase==='mark'"><h2>Mark your test: word {{r.marking+1}} of {{r.answers.length}}</h2><self-mark :word="markWord.w" :ink="r.answers[r.marking].ink" @done="markDone"></self-mark></template>

<div v-else-if="done" class="finish"><orla :mood="done.miss.length?'hello':'cheer'"></orla><div><h2 tabindex="-1">{{isTest?done.right+' of '+done.total+' correct':done.miss.length?done.right+' of '+done.total+' right first time':'All '+done.total+' right first time'}}</h2>
<p v-if="done.pages.length">New in your spellbook: {{done.pages.map(p=>p.w).join(', ')}}.</p><p v-if="upNext"><b>Next:</b> {{upNext}}</p>
<template v-if="done.miss.length"><h3>Words to go over</h3><ul class="misslist"><li v-for="m in done.miss" :key="m.id"><letters :word="m.w" :insertions="isTest?missing(m.a?.typed,m.w):[]" :missed="m.spots" note="Missed"></letters><span v-if="isTest&&m.a?.typed">You wrote “{{m.a.typed}}”. {{m.a.why}}</span><span v-else-if="isTest&&m.a&&!m.a.hasInk">No answer.</span><span v-if="tipFor(m.w)">Tip: {{tipFor(m.w)}}</span></li></ul></template>
<p v-if="pattern.length>1" class="note">{{pattern.length}} words end in a silent e — {{pattern.join(', ')}}.</p>
<div class="lb-row"><button v-if="done.miss.length" type="button" class="lb-main" @click="missedAgain">Practice the ones I missed</button><button type="button" :class="{'lb-main':!done.miss.length}" @click="go('today')">Back to today</button><button type="button" @click="go('book')">Open my spellbook</button></div></div></div>
</section></div>`,
};

import { computed, ref, nextTick } from '../../../shared/vue.js';
import { d, route, go, removeList, undoImport, today, idsOf, addList } from '../state.js';
import { idOf, when } from '../plan.js';
import { tidy, isWord, MAX_WORDS, MAX_SENTENCE } from '../parse.js';
import { tipFor, sentenceFor, soundsLike } from '../words.js';
import { tricky } from '../state.js';
import { start } from '../run.js';
import { level } from '../../../shared/srs.js';
import { say } from '../../../shared/ui.js';
import { Letters } from './bits.js';

export const ListsView = {
  emits: ['share', 'print'], setup: () => ({ d, go, when, today, removeList, undoImport, open: l => { d.active = l.id; go('today'); }, known: l => idsOf(l).filter(id => d.progress[id]?.page).length }),
  template: `<div class="spread one"><section class="leaf wide"><h2 tabindex="-1" data-focus>My lists</h2>
<div class="lb-row"><button type="button" class="lb-main" @click="go('new')">Add a list</button><button type="button" @click="go('ready')">Ready lists</button></div>
<p v-if="d.undo" class="note">{{d.undo.label}} <button type="button" class="link" @click="undoImport">Undo the import</button></p>
<p v-if="!d.lists.length">No lists yet. Paste your words, or choose a ready list.</p>
<ul class="cards"><li v-for="l in d.lists" :key="l.id"><h3>{{l.name}}</h3><p>{{l.words.length}} word{{l.words.length===1?'':'s'}}, {{known(l)}} in your spellbook<template v-if="l.test&&l.test>=today">. Test: {{when(l.test,today)}}</template></p>
<div class="lb-row"><button type="button" @click="open(l)">Practice<span class="lb-sr"> {{l.name}}</span></button><button type="button" @click="go('list-'+l.id)">Edit<span class="lb-sr"> {{l.name}}</span></button><button type="button" @click="$emit('share',l)">Share<span class="lb-sr"> {{l.name}}</span></button><button type="button" @click="$emit('print',l)">Print<span class="lb-sr"> {{l.name}}</span></button><button type="button" class="lb-quiet" @click="removeList(l)">Delete<span class="lb-sr"> {{l.name}}</span></button></div></li></ul></section></div>`,
};
const NAMES = { new: 'New', weak: 'Needs work', learning: 'Learning', strong: 'Strong' };
export const ListView = {
  components: { Letters }, emits: ['share', 'print'],
  setup() {
    const l = computed(() => d.lists.find(x => x.id === route.id)), add = ref(''), bad = ref('');
    const rename = e => { const v = e.target.value.trim().slice(0, 60); if (v) l.value.name = v; else e.target.value = l.value.name; };
    function reword(x, e) { const w = tidy(e.target.value), dup = l.value.words.some(y => y !== x && idOf(y.w) === idOf(w)); if (!isWord(w) || dup) { bad.value = dup ? `“${w}” is already in this list.` : 'Use letters, apostrophes and hyphens only.'; e.target.value = x.w; return; } bad.value = ''; x.w = w; }
    function push() { const w = tidy(add.value); if (!w) return; if (!isWord(w)) { bad.value = 'Use letters, apostrophes and hyphens only.'; return; } if (l.value.words.some(y => idOf(y.w) === idOf(w))) { bad.value = `“${w}” is already in this list.`; return; } if (l.value.words.length >= MAX_WORDS) { bad.value = `A list can hold ${MAX_WORDS} words.`; return; } bad.value = ''; l.value.words.push({ w }); add.value = ''; }
    async function drop(x) { const list = l.value, i = list.words.indexOf(x); if (list.words.length === 1) { say('A list needs at least one word. You can delete the whole list instead.'); return; } const old = { ...x }; list.words.splice(i, 1); say(`“${old.w}” was removed.`, () => list.words.splice(i, 0, old)); await nextTick(); document.querySelectorAll('.words .rm')[Math.min(i, list.words.length - 1)]?.focus(); }
    return { d, l, add, bad, rename, reword, push, drop, go, start, idOf, tricky, tipFor, sentenceFor, soundsLike, MAX_SENTENCE, sentence: (x, e) => { const s = e.target.value.replace(/\s+/g, ' ').trim(); if (s) x.s = s; else delete x.s; }, lv: x => NAMES[level(d.progress[idOf(x.w)])], open: () => { d.active = l.value.id; go('today'); } };
  },
  template: `<div v-if="l" class="spread one"><section class="leaf wide"><button type="button" class="link" @click="go('lists')">All lists</button><h2 tabindex="-1" data-focus>{{l.name}}</h2>
<div class="lb-row"><button type="button" class="lb-main" @click="open">Practice this list</button><button type="button" @click="$emit('share',l)">Share</button><button type="button" @click="$emit('print',l)">Print</button></div>
<label class="field short">List name<input :value="l.name" maxlength="60" autocomplete="off" @change="rename"></label>
<form class="addword" @submit.prevent="push"><label class="field">Add a word<input v-model="add" maxlength="60" autocomplete="off" autocapitalize="off" :autocorrect.attr="'off'" spellcheck="false"></label><button type="submit" class="btn">Add</button></form><p class="lb-bad" role="alert">{{bad}}</p>
<ul class="words"><li v-for="(x,i) in l.words" :key="i"><div class="w1"><letters :word="x.w" :missed="tricky(idOf(x.w))"></letters><span class="lv">{{lv(x)}}</span></div>
<label>Word<input :value="x.w" maxlength="60" autocomplete="off" autocapitalize="off" :autocorrect.attr="'off'" spellcheck="false" @change="reword(x,$event)"></label><label>Sentence or meaning<input :value="x.s||''" :maxlength="MAX_SENTENCE" :placeholder="sentenceFor(x.w)" autocomplete="off" @change="sentence(x,$event)"></label><button type="button" class="link rm" @click="drop(x)">Remove<span class="lb-sr"> {{x.w}}</span></button>
<p v-if="soundsLike(x.w).length" class="lb-small">Sounds like {{soundsLike(x.w).join(', ')}}, so a sentence is always read with it.</p><p v-if="tipFor(x.w)" class="lb-small">Tip: {{tipFor(x.w)}}</p></li></ul></section></div>`,
};

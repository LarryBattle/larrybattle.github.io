import { ref, computed, watch, nextTick, onMounted } from '../../../shared/vue.js';
import { data, ui, keepRun, newSetId } from '../state.js';
import { FAMILIES, VERB, TENSE, slots, falseRegular, three } from '../verbs.js';
import * as P from '../practice.js';
import { reason, mistake, eraOf } from '../explain.js';
import { TimeLine, DotFace } from '../stage.js';
import { SentenceLine, HearButton, TensePicker, StarButton } from '../parts.js';
import { storyFor, storyParts } from '../stories.js';
import { today, fmt } from '../../../shared/dates.js';
import { say } from '../../../shared/ui.js';
import { burst, reveal } from '../../../shared/motion.js';

export const activeKey = ref(data.current);
/** Starts a round. Unfinished rounds with the same key continue, unless again is true. */
export function start({ key, name, source, tenses, seed }, { again = false, remember = true } = {}) {
  tenses ??= data.settings.tenses; const old = data.runs[key];
  if (again || !old || old.done) keepRun(P.makeRound({ key, name, source, tenses, data, today: today(), seed: again ? '' : seed }));
  if (remember) data.current = key; activeKey.value = key;
}
export const mix = opts => start({ key: 'mix', name: 'Your mix', source: { kind: 'mix' } }, opts);
export const goPractice = () => { if (location.hash === '#practice') ui.view = 'practice'; else location.hash = '#practice'; };

const LakeLesson = {
  components: { TimeLine },
  setup() {
    const answer = ref(''), again = ref(false);
    return { answer, again };
  },
  template: `<details class="lake">
    <summary>Guided example · go → went → gone</summary>
    <time-line base="go" :form="answer?'went':''" :era="answer?'past':''"/>
    <p>Which form of “go” fits this sentence?</p>
    <p class="big"><span :class="{trace:answer}"><b>Yesterday</b> we <strong>{{answer?'went':'___'}}</strong></span> to the {{again?'park':'lake'}}.</p>
    <div class="row" v-if="!answer"><button type="button" class="btn" v-for="v in ['go','went','gone']" @click="answer=v">{{v}}</button></div>
    <div role="status"><template v-if="answer">
      <p>{{answer==='went'?'Correct!':'You chose “'+answer+'”.'}} Yesterday is over, so use the past form <b>went</b>.</p>
      <div class="lake-pair"><div v-for="past in [true,false]">
        <svg viewBox="0 0 144 66" aria-hidden="true">
          <rect width="144" height="66" :fill="past?'#ffd399':'#bceaff'"/>
          <circle :cx="past?110:34" :cy="past?36:17" r="11" fill="#fff8b7"/>
          <path d="M0 41L34 20 62 38 89 24 144 44V66H0" fill="#487860"/>
          <path d="M0 43H144V66H0" fill="#3887ac"/>
          <path d="M10 52h18m60 6h27m-65 1h9" stroke="white" stroke-width="2"/>
          <path :transform="past?'translate(94 0)':'translate(26 0)'" d="M0 44h34l-7 7H6z M16 42V17L1 42Z" fill="#fff" stroke="#222e49" stroke-width="2"/>
        </svg>
        {{past?'Yesterday we went':'Every week we go'}} to the lake.
      </div></div>
      <p>After <b>have</b>, use the participle. “We have gone to the lake before.”</p>
      <button type="button" class="btn" @click="again=!again;answer=''">Try another sentence with go</button>
    </template></div>
  </details>`,
};

export const PracticeView = {
  components: { LakeLesson, TimeLine, DotFace, SentenceLine, HearButton, TensePicker, StarButton },
  setup() {
    if (!data.runs[activeKey.value]) mix();
    const day = ref(today()), run = computed(() => data.runs[activeKey.value]), item = computed(() => run.value?.items[run.value.at]);
    const q = computed(() => item.value && P.question(item.value)), done = computed(() => item.value?.given !== undefined), note = ref(''), opened = ref('');
    const input = ref(null), nextBtn = ref(null), head = ref(null), choices = ref(null), parcel = ref(null);
    const choicesList = computed(() => item.value ? P.options(item.value) : []);
    const result = computed(() => { if (!done.value) return null; const { v, t, q: s } = q.value, { ok, given } = item.value; const all = P.question(item.value).q;
      const right = P.isRight(item.value, given) ? given : all.answer, forms = t === 'D' ? v.past : t === 'H' ? v.part : [];
      const others = v.id === 'be' ? [] : forms.filter(f => f !== right);
      return { ok, given, right, others, why: reason(v, t, { ...s, answer: right }), slip: ok ? '' : mistake(v, t, s, given, { slots, falseRegular }), full: s.before + right + s.after, tense: TENSE[t], note: ok ? '' : v.note }; });
    const era = computed(() => done.value ? eraOf(q.value.t) : ''), mood = computed(() => !done.value ? 'ready' : item.value.ok ? 'happy' : 'oops');
    const focusFirst = () => nextTick(() => (data.settings.mode === 'type' ? input.value : choices.value?.querySelector('button'))?.focus({ preventScroll: true }));
    function give(text) {
      if (done.value || !item.value) return; const s = P.readAnswer(text, q.value.q); if (!s) { note.value = 'Type one word for the gap.'; return; }
      if (s.includes(' ')) { note.value = 'Only one word goes in the gap.'; return; }
      note.value = ''; day.value = today(); P.answer(run.value, s, data, day.value); nextTick(() => { nextBtn.value?.focus({ preventScroll: true }); reveal(nextBtn.value, 'nearest'); });
    }
    function forward() {
      P.next(run.value);
      if (run.value.done) { const n = P.openCount(data.progress, data.opened); opened.value = ''; if (n > data.opened) { opened.value = FAMILIES.slice(data.opened, n).map(f => f.name).join(' and '); data.opened = n; } nextTick(() => { head.value?.focus(); if (P.score(run.value).missed.length === 0) burst(head.value, { colors: ['#ffb43d', '#0b6e67', '#3f55c4'] }); }); }
      else focusFirst();
    }
    const finish = computed(() => run.value?.done && run.value.items.length ? { ...P.score(run.value) } : null);
    const missedRows = computed(() => (finish.value?.missed ?? []).map(id => { const x = run.value.items.find(i => i.id === id && i.ok === false && !i.retry), s = P.question(x), again = run.value.items.find(i => i.id === id && i.retry); return { id, ...s, given: x.given, fixed: again?.ok }; }));
    function again() { opened.value = ''; const r = run.value; start({ key: r.key, name: r.name, source: JSON.parse(JSON.stringify(r.source)), tenses: r.key === 'mix' ? undefined : r.tenses }, { again: true, remember: r.key === data.current }); focusFirst(); }
    function change(t) { data.settings.tenses = t; if (activeKey.value === 'mix') { if (done.value) say('The next round will use these tenses.'); else { mix({ again: true }); say('New round with these tenses.'); } } }
    const weak = computed(() => P.weakItems(data.progress)), due = computed(() => P.dueItems(data.progress, day.value)), seen = computed(() => P.allSeen(data.progress).length), strong = computed(() => P.strongCount(data.progress));
    function startWeak() { opened.value = ''; start({ key: 'weak', name: 'Your weak forms', source: { kind: 'weak' } }, { again: true }); goPractice(); focusFirst(); }
    function toMix() { ui.shared = null; mix(); goPractice(); focusFirst(); }
    const open = computed(() => P.openCount(data.progress, data.opened));
    const nextFamily = computed(() => { const f = FAMILIES[open.value]; if (!f) return null; const now = FAMILIES.slice(0, open.value).map(x => ({ f: x, ...P.settled(data.progress, x.id) })).filter(x => !x.done).sort((a, b) => b.have / b.need - a.have / a.need)[0]; return now && { f, now }; });
    const story = computed(() => { const s = storyFor(day.value); return { ...s, v: VERB.get(s.id), parts: storyParts(s.text), forms: three(VERB.get(s.id)) }; });
    function saveShared() { const s = ui.shared; if (data.sets.some(x => x.name === s.name && x.verbs.join() === s.verbs.join())) return say('This set is already saved.'); data.sets.push({ id: newSetId(), name: s.name, verbs: [...s.verbs], tenses: s.tenses }); say('Saved. Find it under Sets.'); }
    document.addEventListener('visibilitychange', () => { if (!document.hidden) day.value = today(); });
    watch(() => data.settings.mode, () => note.value = '');
    watch(run, r => { if (!r) mix(); }); // Saved data was erased or replaced.
    return { data, ui, run, item, q, done, note, input, nextBtn, head, choices, parcel, choicesList, result, era, mood, give, forward, finish, missedRows, again, change, weak, due, seen, strong, startWeak, toMix, open, nextFamily, FAMILIES, story, opened, saveShared, day, fmt, total: P.total, TENSE };
  },
  template: `<section class="view practice" aria-labelledby="practice-h">
  <h2 id="practice-h" class="lb-sr" tabindex="-1">Practice</h2>
  <p v-if="ui.shared" class="notice"><span><b>Someone shared this verb set:</b> {{ui.shared.name}} ({{ui.shared.verbs.length}} verbs). Your own practice is unchanged.</span> <span class="row"><button type="button" class="btn" @click="saveShared">Save to my sets</button><button type="button" class="btn" @click="toMix">Go to my mix</button></span></p>
  <template v-if="run && !run.done && q">
  <time-line :base="q.v.base" :form="done?result.right:''" :era="era" :mood="mood"/>
  <div class="cols"><div class="card ticket">
    <div class="ticket-top"><p><b>{{run.name}}</b> <span>{{run.at+1}} of {{run.items.length}}<template v-if="item.retry">, second try with a new sentence</template></span></p><div class="steps" aria-hidden="true"><i v-for="(x,i) in run.items" :key="i" :data-s="x.given===undefined?(i===run.at?'now':''):x.ok?'ok':'no'"></i></div></div>
    <p class="ask">Put <b class="tag">{{q.v.base}}</b> <span class="soft">({{q.v.meaning}})</span> in the gap.</p>
    <p class="big" lang="en"><sentence-line :tense="q.t" :q="q.q" :open="!done" :signals="done" :fill="done?result.right:''"/></p>
    <form v-if="data.settings.mode==='type'&&!done" class="type" @submit.prevent="give(run.draft)"><label>One word for the gap<input ref="input" v-model="run.draft" maxlength="40" autocomplete="off" autocapitalize="off" :autocorrect.attr="'off'" spellcheck="false" enterkeyhint="done"></label><button class="btn main">Check</button></form>
    <div v-else-if="!done" ref="choices" class="choices" role="group" aria-label="Choose the form"><button v-for="o in choicesList" :key="o" type="button" class="btn choice" @click="give(o)">{{o}}</button></div>
    <p v-if="note" class="lb-bad" role="alert">{{note}}</p>
    <div class="feedback" role="status"><div v-if="done" :class="result.ok?'yes':'nope'"><h3><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path :d="result.ok?'M4 13l5 5L20 6':'M6 6l12 12M18 6L6 18'" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg><span v-if="result.ok">Right: {{result.right}}</span><span v-else>The answer is {{result.right}}</span></h3>
      <p v-if="result.slip">{{result.slip}}</p><p>{{result.why}}</p><p v-if="result.others.length">Also correct: {{result.others.join(' or ')}}.</p><p v-if="result.note" class="soft">{{result.note}}</p><p class="soft"><b>{{result.tense.name}}:</b> {{result.tense.use}}.</p></div></div>
    <div v-if="done" class="row"><button ref="nextBtn" type="button" class="btn main" @click="forward">{{run.at+1<run.items.length?'Next sentence':'See how it went'}}</button><hear-button :text="result.full" label="Hear the sentence"/><a class="btn" :href="'#verb-'+q.v.id">All forms of {{q.v.base}}</a></div>
    <lake-lesson/><div class="ticket-foot"><fieldset class="switch"><legend>Answer by</legend><label><input type="radio" value="choose" v-model="data.settings.mode"><span>Choosing</span></label><label><input type="radio" value="type" v-model="data.settings.mode"><span>Typing</span></label></fieldset><button v-if="run.key!=='mix'&&!ui.shared" type="button" class="btn quiet" @click="toMix">Back to my mix</button></div>
  </div></div></template>
  <div v-else-if="finish" class="card done-card"><dot-face :mood="finish.missed.length?'ready':'happy'"/><div>
    <h3 ref="head" tabindex="-1">{{finish.right}} of {{finish.of}} right the first time</h3>
    <p v-if="opened"><b>New in your mix:</b> {{opened}}.</p>
    <template v-if="missedRows.length"><p>These come back tomorrow, in a different sentence:</p><ul class="missed"><li v-for="m in missedRows" :key="m.id"><sentence-line :tense="m.t" :q="m.q" :signals="true"/><span class="soft"> You put “{{m.given}}”<template v-if="m.fixed">, then got it right</template>. <a :href="'#verb-'+m.v.id">See {{m.v.base}}</a></span></li></ul></template>
    <p v-else>Every one was right. They come back later, further apart each time.</p>
    <div class="row"><button type="button" class="btn main" @click="again">Another round</button><button v-if="weak.length" type="button" class="btn" @click="startWeak">Practice weak forms</button><button v-if="run.key!=='mix'" type="button" class="btn" @click="toMix">Go to my mix</button></div></div></div>
  <div v-else class="card"><p>There is nothing to practice here right now.</p><button type="button" class="btn main" @click="toMix">Go to my mix</button></div>
  <div class="side">
    <section class="card today" id="today" aria-labelledby="vod"><p class="kicker">Verb of the day, {{fmt(day,{month:'long',day:'numeric'})}}</p><h3 id="vod"><a :href="'#verb-'+story.id">{{story.forms.join(', ')}}</a></h3><p><template v-for="(p,i) in story.parts" :key="i"><strong v-if="p.form" class="form">{{p.text}}</strong><template v-else>{{p.text}}</template></template></p></section>
    <section class="card" aria-labelledby="prog"><h3 id="prog">Your forms</h3><dl class="counts"><div><dt>Tried</dt><dd>{{seen}}</dd></div><div><dt>Ready to review</dt><dd>{{due.length}}</dd></div><div><dt>Weak</dt><dd>{{weak.length}}</dd></div><div><dt>Strong</dt><dd>{{strong}}</dd></div></dl>
      <p v-if="!seen" class="soft">A form is one verb in one tense, such as “go” in the past. Your answers are saved in this browser.</p><button v-if="weak.length" type="button" class="btn" @click="startWeak">Practice weak forms</button></section>
    <section class="card" aria-labelledby="mixh"><h3 id="mixh">What is in your mix</h3><p>Now: <b>{{FAMILIES.slice(0,open).map(f=>f.name).join(', ')}}</b>.</p>
      <p v-if="nextFamily" class="soft">Next is <b>{{nextFamily.f.name}}</b> ({{nextFamily.f.pattern}}). It joins once you get {{nextFamily.now.need}} verbs from {{nextFamily.now.f.name}} right on two separate days. So far: {{nextFamily.now.have}}. You can <a href="#families">practice any family now</a>.</p>
      <tense-picker :model-value="data.settings.tenses" @update:model-value="change" legend="Tenses to practice"/></section>
  </div></section>`,
};

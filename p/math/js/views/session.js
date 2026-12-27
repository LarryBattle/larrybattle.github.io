import { computed, ref, watch, nextTick, onMounted, onBeforeUnmount } from '../../../shared/vue.js';
import { data, today, begin, go, answer, finish, leaveLink, store } from '../state.js';
import { byId, make, spoken } from '../logic/skills.js';
import { value, big } from '../logic/numbers.js';
import { practice, REPEAT_DAYS } from '../logic/sets.js';
import { ShareBox, say } from '../../../shared/ui.js';
import { canSpeak, speak, hush } from '../../../shared/speech.js';
import { addDays, fmt } from '../../../shared/dates.js';
import { saveCalendar } from '../../../shared/remind.js';
import { KazuFox } from '../art.js';
import { MText, BigSum, MathFigure, ColumnWork, StrokeRow } from '../parts.js';
const WHY = { back: 'You missed this one before', due: 'Time to refresh this', weak: 'Worth another go', new: 'New skill' };
const FRACTIONS = ['eqfrac', 'cmpfrac', 'addfrac', 'mulfrac', 'submixed'], MONEY = ['muldec', 'divdec'];
const nice = (q, text) => !text ? 'nothing' : q.labels?.[text] ? `${text} (${q.labels[text]})` : q.kind === 'rem' ? text.replace(' r ', ' remainder ') : text.replace('-', '−');
const clock = ms => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

const Results = {
  components: { KazuFox, MText, BigSum, MathFigure, ShareBox }, props: { s: Object, guest: Boolean },
  setup(p) {
    const items = computed(() => p.s.refs.map((r, i) => ({ q: make(r), r, a: p.s.ans[i], skill: byId[r[0]] }))), right = computed(() => items.value.filter(i => i.a.ok)), wrong = computed(() => items.value.filter(i => !i.a.ok)), check = p.s.mode === 'check';
    const open = ref(false), by = ref(''), useName = ref(false), useScore = ref(false);
    const short = q => q.big && q.kind !== 'pick' && !/\?/.test(q.big) ? `${q.big} = ${nice(q, q.ans)}` : `${q.big || q.ask}  ${nice(q, q.ans)}`;
    const older = computed(() => check ? data.checks.slice(0, -1).findLast(c => c.grade === p.s.grade) : null), before = id => older.value?.res.find(r => r[0] === id)?.[1];
    const misses = computed(() => wrong.value.map(i => i.r)), ids = computed(() => wrong.value.map(i => i.skill.id));
    const again = () => begin({ title: 'One more go: ' + p.s.title.replace('One more go: ', ''), refs: misses.value.map(r => [...r]) });
    return {
      items, right, wrong, check, open, by, useName, useScore, short, before, older, again, nice, go, data, leaveLink,
      known: computed(() => [...new Set(right.value.map(i => i.q.fact || i.q.big.length < 16 && i.q.kind !== 'pick' && i.q.big && !/\?/.test(i.q.big) ? short(i.q) : i.skill.name))]),
      tip: computed(() => wrong.value[0]?.skill), next: computed(() => addDays(p.s.day || today.value, REPEAT_DAYS)), fmt,
      fraction: computed(() => ids.value.some(id => FRACTIONS.includes(id))), money: computed(() => ids.value.some(id => MONEY.includes(id))), time: computed(() => wrong.value.some(i => i.q.time)),
      payload: computed(() => ({ v: 1, r: p.s.refs, ...(useName.value && by.value.trim() ? { by: by.value.trim() } : {}), ...(useScore.value ? { score: [right.value.length, p.s.refs.length] } : {}) })),
      includes: computed(() => [`the same ${p.s.refs.length} questions`, ...(useName.value && by.value.trim() ? ['the name you typed'] : []), ...(useScore.value ? ['your score'] : [])]),
      drill: id => begin({ title: byId[id].name, refs: practice(id, 10, data.progress, today.value) }),
      remind() { saveCalendar('Sum Dojo check-up', [{ uid: `sumdojo-check-${p.s.grade}-${today.value}`, title: `Sum Dojo: grade ${p.s.grade} check-up`, date: addDays(p.s.day || today.value, REPEAT_DAYS), notes: `https://larrybattle.me/p/math/#checkup-${p.s.grade}` }]); say('Calendar file saved. Open it to add the date.'); },
      done() { if (p.guest) leaveLink(); else go('today'); },
    };
  },
  template: `<section class="view results"><header class="res-head"><kazu-fox :pose="wrong.length>right.length?'teach':'cheer'"/><div><h2 data-head tabindex="-1">{{right.length}} of {{items.length}} right</h2><p class="res-title">{{s.title}}</p><p v-if="s.from?.score">{{s.from.by||'The sender'}} got {{s.from.score[0]}} of {{s.from.score[1]}} on the same questions.</p>
<p v-if="s.mode==='first'">That is a start. From now on, what you miss comes back the next day and what you know comes back less often.</p></div></header>
<template v-if="check"><h3>Skill by skill</h3><table class="skills-table"><thead><tr><th>Skill</th><th v-if="older">{{fmt(older.d,{month:'short',day:'numeric'})}}</th><th>Now</th><th><span class="lb-sr">Practice</span></th></tr></thead><tbody><tr v-for="(i,n) in items" :key="n"><th scope="row">{{i.skill.name}}</th><td v-if="older">{{before(i.skill.id)===undefined?'':before(i.skill.id)?'Got it':'Not yet'}}</td><td :class="i.a.ok?'yes':'not'">{{i.a.ok?'✓ Got it':'Not yet'}}</td><td><button v-if="!i.a.ok" type="button" class="btn" @click="drill(i.skill.id)">Practice<span class="lb-sr"> {{i.skill.name}}</span></button></td></tr></tbody></table>
<p>One question per skill is a quick look, not a grade. Try the check-up again after {{fmt(next,{month:'long',day:'numeric'})}} to see what changed. <button type="button" class="btn quiet" @click="remind">Add the date to my calendar</button></p></template>
<template v-else><div v-if="known.length" class="know"><h3>You got these</h3><ul class="chips"><li v-for="k in known" :key="k"><m-text :t="k"/></li></ul></div>
<p v-if="tip" class="tip"><b>One thing to work on: {{tip.name}}.</b> {{tip.tip}}</p></template>
<div v-if="wrong.length"><h3>{{check?'What was missed':'To try again'}}</h3><ul class="missed"><li v-for="(i,n) in wrong" :key="n"><div class="missed-q"><p v-if="i.q.fig||!i.q.big">{{i.q.ask}}</p><math-figure v-if="i.q.fig" :f="i.q.fig"/><p v-if="i.q.big" class="missed-big"><m-text :t="i.q.big"/></p></div><div><p>Answer: <b><m-text :t="nice(i.q,i.q.ans)+(i.q.unit?' '+i.q.unit:'')"/></b><template v-if="i.a.r">. You put <m-text :t="nice(i.q,i.a.r)"/>.</template></p><p v-for="(t,k) in i.q.lab?[]:i.q.steps" :key="k" class="mini"><m-text :t="t"/></p><p v-if="i.q.lab"><button type="button" class="btn quiet" @click="data.lab={op:i.q.lab[0],a:i.q.lab[1],b:i.q.lab[2],step:0,ask:false};go('lab')">See every step in the Column lab</button></p></div></li></ul></div>
<p v-if="fraction" class="note">Fractions are easier when you can cut something up. Try <a href="../fractions2/">Charlie’s Fraction Bakery</a>.</p><p v-if="money" class="note">Money is decimals you can hold. Try <a href="../cash/">Penny Lane Shop</a>.</p><p v-if="time" class="note">For hours, minutes and days, try <a href="../clock/#practice">Clocktower Station</a>.</p>
<div class="acts"><button v-if="wrong.length&&!check" type="button" class="btn main" @click="again">Try the {{wrong.length===1?'one':wrong.length}} you missed</button><button type="button" class="btn" :class="{main:!wrong.length||check}" @click="done">{{guest?'Go to my own practice':'Done'}}</button><button type="button" class="btn" @click="open=true">Send these questions</button></div>
<share-box v-model:open="open" title="Send these questions" kind="again" :payload="payload" :includes="includes" :leaves-out="['your answers','your saved progress',...(useScore?[]:['your score']),...(useName?[]:['your name'])]" text="Try the same math questions I did."><p><label class="tickline"><input type="checkbox" v-model="useScore"> Show my score, {{right.length}} of {{items.length}}</label></p><p><label class="tickline"><input type="checkbox" v-model="useName"> Add a name</label> <input v-if="useName" v-model="by" class="text" maxlength="24" aria-label="Name to show" placeholder="First name or nickname"></p></share-box></section>`,
};

export default {
  components: { KazuFox, MText, BigSum, MathFigure, ColumnWork, StrokeRow, Results }, props: { which: String },
  setup(p) {
    const s = computed(() => data[p.which]), over = computed(() => !s.value || s.value.at >= s.value.refs.length), cur = computed(() => over.value ? null : s.value.refs[s.value.at]);
    const q = computed(() => cur.value && make(cur.value)), mark = computed(() => over.value ? null : s.value.ans[s.value.at] ?? null), check = computed(() => s.value?.mode === 'check');
    const inputs = ref([]), active = ref(0), hint = ref(''), nextBtn = ref(null), head = ref(null), step = ref(0), upped = ref(false), saying = ref(false);
    const fields = computed(() => !q.value || q.value.kind === 'pick' ? [] : q.value.kind === 'rem' ? ['Answer', 'Left over'] : q.value.kind === 'frac' ? ['Whole number, if any', 'Top number', 'Bottom number'] : ['Your answer']);
    const touch = matchMedia('(pointer: coarse)').matches, draft = computed(() => { const r = mark.value?.r; if (r === undefined) return s.value.draft; if (q.value.kind === 'rem') return r.split(' r '); if (q.value.kind !== 'frac') return [r]; const m = /^(?:(\d+)(?: |$))?(?:(\d+)\/(\d+))?$/.exec(r); return m ? m.slice(1).map(x => x ?? '') : [r]; });
    const set = (i, v) => { const d = [...s.value.draft]; while (d.length < fields.value.length) d.push(''); d[i] = v.replace(/[^\d.,\-−]/g, '').slice(0, 9); s.value.draft = d; hint.value = ''; };
    const focus = i => { active.value = i; nextTick(() => inputs.value[i]?.focus({ preventScroll: true })); };
    const ready = async first => { step.value = 0; hint.value = ''; active.value = q.value?.kind === 'frac' ? 1 : 0; await nextTick(); if (over.value) return document.querySelector('#app [data-head]')?.focus(); if (mark.value) nextBtn.value?.focus({ preventScroll: true }); else if (inputs.value[active.value]) inputs.value[active.value].focus({ preventScroll: true }); else head.value?.focus({ preventScroll: true }); if (!first) document.querySelector('.play')?.scrollIntoView({ block: 'start' }); };
    function compose() {
      const d = fields.value.map((_, i) => (draft.value[i] ?? '').trim());
      if (q.value.kind === 'rem') { if (!d[0]) return ['', 'Type an answer first.', 0]; if (!d[1]) return ['', 'How many are left over? Type 0 if there are none.', 1]; return value(d[0]) && value(d[1]) ? [`${+d[0].replace(/,/g, '')} r ${+d[1].replace(/,/g, '')}`] : ['', 'Use digits only.', 0]; }
      if (q.value.kind === 'frac') { const [w, n, b] = d; if (!w && !n && !b) return ['', 'Type an answer first.', 1]; if (n && !b) return ['', 'The fraction needs a bottom number.', 2]; if (b && !n) return ['', 'The fraction needs a top number.', 1]; if (b && +b === 0) return ['', 'The bottom number cannot be 0.', 2]; const t = [w, n && `${n}/${b}`].filter(Boolean).join(' '); return value(t) ? [t] : ['', 'Use whole numbers in each box.', 1]; }
      if (!d[0]) return ['', 'Type an answer first.', 0]; return value(d[0]) ? [d[0]] : ['', 'That is not a number yet.', 0];
    }
    async function submit(text) {
      if (mark.value || over.value) return; if (typeof text !== 'string') { const [t, why, i] = compose(); if (why) { hint.value = why; focus(i); return; } text = t; }
      hush(); sync(); answer(s.value, text); if (check.value) return next(); await nextTick(); nextBtn.value?.focus({ preventScroll: true }); if (!mark.value.ok) document.querySelector('.verdict')?.scrollIntoView({ block: 'nearest' });
    }
    function next() { if (!mark.value) return; s.value.at++; s.value.draft = []; if (s.value.at >= s.value.refs.length) finish(s.value); store.save(); ready(); }
    const press = k => { const i = active.value, v = draft.value[i] ?? ''; if (k === 'del') set(i, v.slice(0, -1)); else if (k === 'next') focus((i + 1) % fields.value.length); else if (k === '-') set(i, v.startsWith('-') ? v.slice(1) : '-' + v); else set(i, v + k); };
    const key = (e, i) => { if (q.value.kind === 'frac' && (e.key === '/' || e.key === ' ')) { e.preventDefault(); focus(e.key === '/' ? 2 : 1); } else if (q.value.kind === 'rem' && /^r$/i.test(e.key)) { e.preventDefault(); focus(1); } else if (e.key === 'Backspace' && !(draft.value[i] ?? '') && i) { e.preventDefault(); focus(i - 1); } };
    // Time is counted only while the page is visible, and kept if the page is refreshed.
    const ms = ref(s.value?.ms ?? 0); let last = Date.now(), beats = 0; const sync = () => { if (s.value) s.value.ms = ms.value; };
    const beat = setInterval(() => { const t = Date.now(); if (!document.hidden && !over.value) { ms.value += Math.min(2000, t - last); if (++beats % 5 === 0 && s.value.limit) sync(); if (s.value.limit && !upped.value && ms.value >= s.value.limit * 60000) upped.value = true; } last = t; }, 1000);
    function stopHere() { const g = s.value; g.refs = g.refs.slice(0, g.ans.length); g.why = g.why.slice(0, g.ans.length); g.at = g.refs.length; if (!g.refs.length) { data[p.which] = null; return go('today'); } finish(g); ready(); }
    onMounted(() => ready(true)); onBeforeUnmount(() => { clearInterval(beat); sync(); hush(); });
    watch(() => s.value?.id, () => { ms.value = s.value?.ms ?? 0; upped.value = false; ready(true); });
    return {
      s, over, q, mark, check, inputs, active, hint, nextBtn, head, step, fields, draft, touch, set, submit, next, press, key, nice, upped, stopHere, go, leaveLink, byId, WHY, saying, big,
      left: computed(() => s.value.limit ? clock(Math.max(0, s.value.limit * 60000 - ms.value)) : ''), slip: computed(() => mark.value && !mark.value.ok ? q.value.slips?.[mark.value.r] ?? q.value.note?.[mark.value.r] ?? '' : ''),
      extra: computed(() => q.value.kind === 'frac' || q.value.kind === 'rem' ? 'next' : q.value.negative ? '-' : byId[q.value.skill].id.endsWith('dec') ? '.' : ''), canSpeak: canSpeak(), last: computed(() => s.value.at === s.value.refs.length - 1),
      skill: computed(() => byId[q.value.skill]), title: computed(() => s.value.mode === 'shared' ? `Someone shared this: ${s.value.title}, ${s.value.refs.length} questions.` : s.value.title),
      async listen() { saying.value = true; const r = await speak(spoken(q.value), { rate: .85 }); saying.value = false; if (r === 'no-voice') hint.value = 'This browser has no voice to read with.'; },
      quit() { sync(); if (p.which === 'guest') leaveLink(); else go('today'); },
    };
  },
  template: `<section v-if="!s" class="view"><h2 data-head tabindex="-1">Nothing in progress</h2><p>Your last set is finished or put away.</p><button type="button" class="btn main" @click="go('today')">Go to today’s mix</button></section>
<results v-else-if="over" :s="s" :guest="which==='guest'"/>
<section v-else class="play" :class="{answered:mark}"><header class="play-bar"><button type="button" class="btn quiet stop" @click="quit">{{which==='guest'?'My own practice':'Save and stop'}}</button><stroke-row :ans="s.ans" :n="s.refs.length" :at="s.at" :hide="check"/><span v-if="left" class="left" :class="{upped}" aria-hidden="true">{{left}}</span></header>
<p class="play-title">{{title}}<template v-if="s.from?.by"> From {{s.from.by}}.</template><template v-if="check"> Answers are shown at the end.</template></p>
<p v-if="upped" class="note" role="status">Time is up. You can still finish, or <button type="button" class="btn" @click="stopHere">stop here</button></p>
<div class="floor"><div class="sheet-q"><p v-if="!check&&s.why[s.at]&&WHY[s.why[s.at]]" class="why">{{WHY[s.why[s.at]]}}<template v-if="s.why[s.at]==='new'">: {{skill.name}}. {{skill.tip}}</template></p>
<div class="ask-row"><h2 ref="head" data-head tabindex="-1">{{q.ask}}</h2><button v-if="canSpeak" type="button" class="listen" :aria-pressed="saying" @click="listen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l6-5v16l-6-5H3zM16 8q3 4 0 8M19 5q5 7 0 14"/></svg><span>Listen</span></button></div>
<math-figure v-if="q.fig" :f="q.fig"/><big-sum v-if="q.big" :q="q"/>
<div v-if="q.kind==='pick'" class="choices" :class="{few:q.choices.length<4}"><button v-for="c in q.choices" :key="c" type="button" :disabled="!!mark" :class="{chosen:mark?.r===c,isright:mark&&c===q.ans}" @click="submit(c)"><b><m-text :t="c"/></b><span v-if="q.labels">{{q.labels[c]}}</span><em v-if="mark&&c===q.ans">✓ answer</em></button></div>
<form v-else class="answer" @submit.prevent="submit()" novalidate><div class="boxes" :class="'boxes-'+q.kind"><label v-for="(f,i) in fields" :key="f" :class="'box-'+i"><span :class="{'lb-sr':q.kind==='num'}">{{f}}</span><input :ref="el=>inputs[i]=el" type="text" :inputmode="touch?'none':'decimal'" :value="draft[i]??''" :readonly="!!mark" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" :class="{on:active===i&&!mark}" @focus="active=i" @input="set(i,$event.target.value);$event.target.value=draft[i]" @keydown="key($event,i)"></label><span v-if="q.unit" class="unit">{{q.unit}}</span></div>
<p class="hint" role="status">{{hint}}</p>
<div v-if="!mark" class="pad"><button v-for="k in ['7','8','9','4','5','6','1','2','3']" :key="k" type="button" :style="{gridArea:'k'+k}" @click="press(k)">{{k}}</button><button type="button" class="pad-0" @click="press('0')">0</button><button type="button" class="pad-del" :class="{tall:!extra}" @click="press('del')" aria-label="Delete"><svg viewBox="0 0 28 20" aria-hidden="true"><path d="M9 2h17v16H9L2 10zM13 7l6 6M19 7l-6 6"/></svg></button><button v-if="extra" type="button" class="pad-extra" @click="press(extra)">{{extra==='next'?'Next box':extra==='-'?'−':'.'}}</button><button class="pad-go">Check</button></div></form>
<button v-if="check" type="button" class="btn quiet" @click="submit('')">I have not learned this yet</button>
</div>
<div v-if="mark" class="verdict" :class="mark.ok?'good':'miss'"><div aria-live="assertive"><p class="v-head"><svg v-if="mark.ok" class="v-stroke" viewBox="0 0 60 44" aria-hidden="true"><path d="M5 24C12 28 17 34 21 39C28 24 40 11 55 5"/></svg>{{mark.ok?'Right':'Not yet'}}</p>
<template v-if="!mark.ok"><p class="v-ans">You put <m-text :t="nice(q,mark.r)"/>. The answer is <b><m-text :t="nice(q,q.ans)+(q.unit?' '+q.unit:'')"/></b>.</p><p v-if="slip" class="v-slip">{{slip}}</p></template></div>
<template v-if="!mark.ok"><column-work v-if="q.lab" :op="q.lab[0]" :a="q.lab[1]" :b="q.lab[2]" v-model:step="step"/><ol v-else class="how"><li v-for="t in q.steps" :key="t"><m-text :t="t"/></li></ol></template>
<div class="v-next"><button ref="nextBtn" type="button" class="btn main big-btn" @click="next">{{last?'See how you did':'Next question'}}</button></div></div>
<kazu-fox v-if="!mark||mark.ok" class="side-fox" :pose="mark?'cheer':'think'"/></div></section>`,
};

// The question types and the session that runs through a list of them.
import { ref, computed, watch, nextTick } from '../../shared/vue.js';
import { data, clock, sharePuzzle } from './state.js';
import { item, lesson, hanzi } from './content.js';
import { gradeOrder, tray, mixed, record, patternQuestion } from './logic.js';
import { Py, Rich, Han, Icon, Listen, Words, Still } from './parts.js';
/** The unfinished answer for one question, kept so a refresh loses nothing. */
function draftOf(key, id, blank) { const d = data.draft[key]; if (!d || d.id !== id) data.draft[key] = { id, ...blank }; return data.draft[key]; }
export const OrderQ = {
  components: { Py, Rich, Han, Icon, Listen, Words }, props: { q: Object, dkey: String, id: String, next: { type: String, default: 'Continue' } }, emits: ['graded', 'next'],
  setup(p, { emit }) {
    draftOf(p.dkey, p.q.id, { picks: [], gap: -1, check: null, tries: 0, solved: false, graded: false, shown: false });
    const d = computed(() => data.draft[p.dkey] ?? { picks: [], check: null }), all = tray(p.q), by = i => all.find(w => w.i === i), need = p.q.words.length;
    const left = computed(() => all.filter(w => !d.value.picks.includes(w.i))), line = ref(null), bank = ref(null), go = ref(null), done = ref(null);
    const g = computed(() => d.value.check ? gradeOrder(p.q, d.value.check.map(by)) : null), same = computed(() => d.value.check?.join() === d.value.picks.join());
    const hints = computed(() => !g.value || g.value.ok ? [] : [...g.value.extra.map(x => ({ ...x, kind: 'x' })), ...g.value.wrong].sort((a, b) => a.at - b.at));
    const bad = at => same.value && hints.value.some(x => x.at === at), focus = (box, i) => nextTick(() => { const b = box.value?.$el?.querySelectorAll('button') ?? box.value?.querySelectorAll('button'); (b?.[Math.min(i, b.length - 1)] ?? go.value)?.focus(); });
    const add = (w, i) => { const x = d.value, at = x.gap >= 0 && x.gap <= x.picks.length ? x.gap : x.picks.length; x.picks.splice(at, 0, w.i); x.gap = -1; if (x.picks.length >= need) nextTick(() => go.value?.focus()); else focus(bank, i); };
    const back = at => { if (d.value.solved) return; d.value.picks.splice(at, 1); d.value.gap = at < d.value.picks.length ? at : -1; if (d.value.picks.length) focus(line, at); else focus(bank, 0); };
    const move = (e, at) => { const to = at + ({ ArrowLeft: -1, ArrowRight: 1 }[e.key] ?? 0), x = d.value; if (to === at || to < 0 || to >= x.picks.length || x.solved) return; e.preventDefault(); const [w] = x.picks.splice(at, 1); x.picks.splice(to, 0, w); x.gap = -1; focus(line, to); };
    const grade = ok => { if (!d.value.graded) { d.value.graded = true; emit('graded', ok); } };
    const check = () => { const x = d.value; x.check = [...x.picks]; x.tries++; const ok = gradeOrder(p.q, x.picks.map(by)).ok; grade(ok); if (ok) { x.solved = true; nextTick(() => done.value?.focus()); } };
    const show = () => { grade(false); const x = d.value, pool = [...all]; x.picks = p.q.words.map(w => pool.splice(pool.findIndex(t => t.w === w.w && !t.why), 1)[0].i); x.check = [...x.picks]; x.solved = x.shown = true; nextTick(() => done.value?.focus()); };
    const msg = computed(() => { const x = d.value; if (x.solved) return x.shown ? 'Here is the sentence.' : g.value?.alt ? 'Correct. Your order works too.' : 'Correct.'; if (!g.value) return ''; const n = hints.value.length; return n ? `Not yet. ${n === 1 ? 'One word needs' : n + ' words need'} another look.` : 'Not yet.'; });
    return { d, all, by, need, left, line, bank, go, done, g, same, hints, bad, add, back, move, check, show, msg, data, hanzi, sharePuzzle, L: lesson(p.q.lesson), canShare: p.q.id.startsWith('s:') || p.q.id.startsWith('q:') };
  },
  template: `<div class="q order"><p class="ask">Put the words in order<template v-if="q.extras?.length">. {{q.extras.length===1?'One word doesn’t':'Two words don’t'}} belong</template>:</p><p class="target">{{q.en}}</p>
  <div class="line" :class="{solved:d.solved}"><span class="blot" aria-hidden="true"></span><transition-group tag="ol" name="tile" ref="line" aria-label="Your sentence"><li v-for="(i,at) in d.picks" :key="i"><button type="button" class="tile" :class="{bad:bad(at)}" :disabled="d.solved" @click="back(at)" @keydown="move($event,at)"><py v-if="data.set.py==='always'||d.solved" :t="by(i).py"/><han :t="by(i).w"/><span v-if="bad(at)" class="lb-sr">, needs another look</span><span class="lb-sr" v-else>. Press to take it out, arrow keys to move it.</span></button></li></transition-group><p v-if="!d.picks.length" class="empty">Tap the words below, first word first.</p><span v-if="d.solved&&!d.shown" class="stamp" lang="zh-Hans" aria-hidden="true">对</span></div>
  <ul v-if="!d.solved" class="bank" ref="bank" aria-label="Words to use"><li v-for="(w,i) in left" :key="w.i"><button type="button" class="tile" @click="add(w,i)"><py v-if="data.set.py==='always'" :t="w.py"/><han :t="w.w"/></button></li></ul>
  <p role="status" class="verdict" :class="{good:d.solved&&!d.shown}">{{msg}}</p>
  <div v-if="!d.solved&&hints.length" class="hints"><ul><li v-for="x in hints" :key="x.at"><b><han :t="x.word.w"/></b> <span><rich :t="x.why"/> <template v-if="!x.kind"><template v-if="x.after">Here it comes right after <han :t="x.after"/>.</template><template v-else>Here it comes first.</template></template></span></li></ul></div>
  <div v-if="!d.solved" class="lb-row"><button type="button" class="lb-main" ref="go" :disabled="d.picks.length<need||(d.picks.length===d.check?.length&&same)" @click="check">Check</button><listen big :text="hanzi(q.words)"/><button v-if="d.tries" type="button" class="lb-quiet" @click="show">Show the answer</button></div>
  <div v-else class="answer" ref="done" tabindex="-1"><p v-if="g?.alt">The usual order, if nothing needs stressing:</p><words :words="q.words" :hl="L.hl"/><p v-if="q.note" class="note"><rich :t="q.note"/></p><div class="lb-row"><button type="button" class="lb-main" @click="$emit('next')">{{next}} <icon n="next"/></button><listen :text="hanzi(q.words)"/><button v-if="canShare" type="button" @click="sharePuzzle(q)"><icon n="share"/> Share this puzzle</button></div></div></div>`,
};
export const ChoiceQ = {
  components: { Rich, Icon, Listen, Still }, props: { q: Object, dkey: String, id: String, next: { type: String, default: 'Continue' } }, emits: ['graded', 'next'],
  setup(p, { emit }) {
    draftOf(p.dkey, p.id ?? p.q.id, { pick: -1 }); const d = computed(() => data.draft[p.dkey] ?? { pick: -1 }), box = ref(null);
    const opts = mixed(p.q), right = p.q.options.find(o => o.right), picked = computed(() => p.q.options[d.value.pick]), whole = !p.q.words || p.q.words.some(w => w.gap);
    const text = computed(() => p.q.words ? p.q.words.map(w => w.zh.replace('___', right.text)).join('') : right.words ? right.text : '');
    const choose = i => { if (d.value.pick >= 0) return; d.value.pick = i; emit('graded', p.q.options[i].right); nextTick(() => box.value?.focus()); };
    return { d, box, opts, right, picked, text, choose, whole };
  },
  template: `<div class="q choice"><p class="ask"><template v-if="q.q">{{q.q}}</template><template v-else>Choose what fits:</template></p><p v-if="q.en" class="target">{{q.en}}</p><p v-if="q.words" class="quote"><still :words="q.words" :fill="picked&&whole?right:null" :py="!!picked" :gloss="q.k==='read'"/></p>
  <ul class="options"><li v-for="o in opts" :key="o.i" :class="{right:picked&&o.right,wrong:picked&&!o.right&&o.i===d.pick}"><button type="button" :disabled="!!picked" @click="choose(o.i)"><still v-if="o.words" :words="o.words" :py="!!picked"/><span v-else>{{o.text}}</span></button><p v-if="picked" class="why"><icon :n="o.right?'yes':'no'"/><span><b>{{o.right?'Right.':o.i===d.pick?'Your pick.':'No.'}}</b> <rich :t="o.why"/></span></p></li></ul>
  <div v-if="picked" class="answer" ref="box" tabindex="-1"><p role="status" class="verdict" :class="{good:picked.right}">{{picked.right?'Correct.':'Not this time. The reasons are next to each answer.'}}</p><div class="lb-row"><button type="button" class="lb-main" @click="$emit('next')">{{next}} <icon n="next"/></button><listen v-if="text" :text="text"/></div></div></div>`,
};
export const WordQ = {
  components: { Py, Han, Rich, Listen }, props: { q: Object, dkey: String, id: String }, emits: ['graded', 'next'],
  setup(p, { emit }) { draftOf(p.dkey, p.q.id, { open: false }); const d = computed(() => data.draft[p.dkey] ?? {}), box = ref(null); return { d, box, show() { d.value.open = true; nextTick(() => box.value?.focus()); }, grade(ok) { emit('graded', ok); emit('next'); } }; },
  template: `<div class="q flip"><p class="ask">What does it mean, and how do you say it?</p><p class="bigword"><han :t="q.zh"/></p><button v-if="!d.open" type="button" class="wide" @click="show">Show the answer</button><div v-else class="answer" ref="box" tabindex="-1"><p class="mean"><py :t="q.py"/><span>{{q.en}}</span></p><p v-if="q.story" class="note"><rich :t="q.story"/></p><div class="lb-row"><button type="button" class="lb-main" @click="grade(true)">I knew it</button><button type="button" @click="grade(false)">Not yet</button><listen :text="q.zh"/></div></div></div>`,
};
/** Runs data.sessions[skey]. The slot is shown under the results. */
export const Session = {
  components: { OrderQ, ChoiceQ, WordQ, Icon, Han, Rich, Still }, props: { skey: String, title: String, live: { type: Boolean, default: true } }, emits: ['done'],
  setup(p, { emit }) {
    const s = computed(() => data.sessions[p.skey]), head = ref(null), end = computed(() => !s.value || s.value.step >= s.value.queue.length), id = computed(() => s.value?.queue[s.value.step]), base = computed(() => item(id.value));
    const real = x => { if (x?.k !== 'pattern') return x; const kept = data.draft[p.skey]?.of === x.id && item(data.draft[p.skey].qid); return kept || patternQuestion(x.lesson, data); };
    // A pattern card picks its question once, so answering it can't change what is on the screen.
    const cur = ref(null), load = () => { const x = base.value; if (!x) return; cur.value = real(x); if (x.k === 'pattern') { if (data.draft[p.skey]?.of !== x.id) data.draft[p.skey] = { id: x.id, of: x.id, qid: cur.value.id, pick: -1 }; } }; load();
    const graded = ok => { s.value.res[s.value.step] = !!ok; record(data, id.value, !!ok, clock.today); };
    const next = () => { s.value.step++; delete data.draft[p.skey]; if (end.value) emit('done'); else load(); nextTick(() => head.value?.focus()); };
    const rows = computed(() => !s.value ? [] : s.value.queue.map((id, i) => { const x = item(id); return { ok: s.value.res[i], id, x, l: lesson(x.lesson), right: x.options?.find(o => o.right) }; })), score = computed(() => rows.value.filter(r => r.ok).length);
    watch(s, () => { if (!end.value) load(); }); // a new round replaces the session
    const again = () => { const q = rows.value.filter(r => !r.ok).map(r => r.id); data.sessions[p.skey] = { queue: q, step: 0, res: {}, day: clock.today }; delete data.draft[p.skey]; load(); nextTick(() => head.value?.focus()); };
    return { s, head, end, id, base, cur, graded, next, rows, score, again, kind: computed(() => ({ order: 'OrderQ', build: 'OrderQ', word: 'WordQ' })[cur.value?.k] ?? 'ChoiceQ') };
  },
  template: `<section class="session" v-if="s"><header class="shead"><h2 ref="head" tabindex="-1">{{title}}</h2><p v-if="!end">{{s.step+1}} of {{s.queue.length}}</p></header>
  <template v-if="!end&&cur"><div class="track" aria-hidden="true"><i v-for="(q,i) in s.queue" :key="i" :class="{on:i===s.step,ok:s.res[i]===true,miss:s.res[i]===false}"></i></div><p v-if="base.k==='pattern'" class="tag">Pattern: {{rows[s.step].l.name}}</p><component :is="kind" :key="s.step+id" :q="cur" :dkey="skey" :id="base.id" @graded="graded" @next="next"/></template>
  <div v-else class="results"><p class="score">{{score}} of {{rows.length}} right the first time.</p><ul><li v-for="(r,i) in rows" :key="i" :class="r.ok?'ok':'miss'"><icon :n="r.ok?'yes':'no'"/><div><span class="lb-sr">{{r.ok?'Right: ':'Missed: '}}</span><template v-if="r.x.k==='word'"><han :t="r.x.zh"/> {{r.x.en}}</template><template v-else-if="r.x.k==='pattern'">{{r.l.name}}</template><template v-else-if="r.x.options"><template v-if="r.x.words"><still :words="r.x.words" :fill="r.right.words?r.right:null"/></template><template v-else-if="r.right.words"><still :words="r.right.words"/></template><small>{{r.x.en||r.x.q}}<template v-if="!r.ok&&!r.right.words"> {{r.right.text}}</template></small></template><template v-else><han :t="r.x.words.map(w=>w.zh).join('')"/><small>{{r.x.en}}</small></template></div></li></ul><div class="lb-row"><button v-if="score<rows.length" type="button" @click="again">Try the missed ones again</button><slot></slot></div></div></section>`,
};

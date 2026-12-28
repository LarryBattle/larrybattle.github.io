// One component for each page.
import { ref, computed, watch } from '../../shared/vue.js';
import { data, store, clock, route, share, shareCard, start, dueCount } from './state.js';
import { LESSONS, DRILLS, lesson, level, item, FIRST, hanzi } from './content.js';
import { planReview, planWeak, weakPatterns, nextPattern, finishLesson, lessonState, record } from './logic.js';
import { fmt, diffDays } from '../../shared/dates.js';
import { level as strength } from '../../shared/srs.js';
import { DataBox, say as toast } from '../../shared/ui.js';
import { audio, say, loadVoices, NO_VOICE } from './audio.js';
import { Py, Rich, Han, Icon, Listen, Words, Still, Scroll } from './parts.js';
import { OrderQ, Session } from './questions.js';
import { TracePad, ToneQuiz, Contour } from './tones.js';
const go = hash => { location.hash = hash; };
const when = (d, t) => { const n = diffDays(t, d); return n <= 0 ? 'today' : n === 1 ? 'tomorrow' : fmt(d, { weekday: 'long', month: 'short', day: 'numeric' }); };
const nextDue = () => { const list = Object.values(data.cards).map(c => c.due).filter(d => d > clock.today).sort(); return list[0] ?? ''; };

const WeatherPractice = {
  components: { Listen },
  setup() {
    const reverse = ref(false), count = ref(0), clue = ref(''), ready = ref(false), pinyin = ref(false), step = ref(-1);
    const tiles = computed(() => reverse.value ? ['昨天','比','今天','冷'] : ['今天','比','昨天','热']);
    const sound = { 今天:'jīntiān', 昨天:'zuótiān', 比:'bǐ', 热:'rè', 冷:'lěng' };
    function choose(day) {
      ready.value = day === 'Today';
      clue.value = ready.value ? 'Yes. Build the sentence one tile at a time.' : 'Compare the temperatures. Which number is larger?';
    }
    function place(word) {
      const i = count.value;
      if (word !== tiles.value[i]) {
        clue.value = ['Start with the day the sentence describes.', '比 goes between the two days.', 'Now name the other day.', 'Finish with the temperature word.'][i];
        return;
      }
      count.value++;
      clue.value = count.value === 4 ? 'Correct! Tap each word to hear it slowly.' : '';
    }
    function flip() { reverse.value = !reverse.value; count.value = 0; clue.value = ''; step.value = -1; }
    function replay(i) { step.value = i; say(tiles.value[i], true); }
    return { reverse, tiles, count, sound, clue, pinyin, step, ready, choose, place, flip, replay };
  },
  template: `<details class="weather"><summary>Compare two things with 比 · Try the weather</summary>
    <div class="lb-row"><div v-for="(day,i) in ['Yesterday','Today']" :key="day">
      <svg width="80" height="50" viewBox="0 0 80 50" aria-hidden="true"><rect width="80" height="50" rx="10" fill="#e3f3fd"/><circle cx="48" cy="20" r="13" fill="#f6ad2f"/><path v-if="!i" d="M14 39a9 9 0 0 1 0-18 14 14 0 0 1 27 1 9 9 0 0 1 0 17Z" fill="white" stroke="#567997"/></svg>
      <div>{{day}} · {{i?30:18}}°C</div></div></div>
    <p>{{reverse?'Yesterday was colder than today.':'Today is hotter than yesterday.'}}</p>
    <listen :text="tiles.join('')" big/>
    <div v-if="!ready"><p>Which day is hotter?</p><button v-for="day in ['Yesterday','Today']" type="button" @click="choose(day)">{{day}}</button></div>
    <template v-else>
      <label><input type="checkbox" v-model="pinyin"> Show pinyin</label>
      <div class="lb-row" lang="zh-CN"><button v-for="(word,i) in tiles.slice(0,count)" type="button" class="placed" :class="{speaking:step===i}" @click="replay(i)">{{word}}<small v-if="pinyin">{{sound[word]}}</small></button></div>
      <div v-if="count<4" class="lb-row" lang="zh-CN"><button v-for="i in [2,3,0,1]" type="button" :disabled="i<count" @click="place(tiles[i])">{{tiles[i]}}<small v-if="pinyin">{{sound[tiles[i]]}}</small></button></div>
      <div v-else class="lb-row"><button type="button" @click="flip">Reverse the comparison</button><a href="#lesson-2">Continue to the lesson</a></div>
      <details><summary>Show the pattern</summary><p>First day + 比 + other day + adjective</p></details>
    </template>
    <p role="status">{{clue}}</p></details>`
};
export const TodayView = {
  components: { WeatherPractice, OrderQ, Session, Scroll, Icon, Rich, Han },
  setup() {
    const first = computed(() => !data.welcomed), q = computed(() => item(FIRST[data.level])), s = computed(() => data.sessions.review), active = computed(() => !!s.value && s.value.step < s.value.queue.length), ended = computed(() => !!s.value && !active.value && s.value.day === clock.today);
    const plan = computed(() => planReview(data, clock.today)), next = computed(() => nextPattern(data, clock.today)), weak = computed(() => weakPatterns(data));
    const learn = () => { data.welcomed = true; go('lesson-' + (data.level === 2 ? 11 : 1)); };
    const drill = l => { start('weak-' + l.id, planWeak(l.id)); go('weak-' + l.id); };
    return { data, first, q, active, ended, plan, next, weak, learn, drill, dueCount, begin: () => start('review', planReview(data, clock.today)), graded: ok => record(data, q.value.id, ok, clock.today), when: d => when(d, clock.today), nextDue, l1: level(1), l2: level(2), hasFresh: computed(() => plan.value.length > Math.min(12, dueCount.value)) };
  },
  template: `<div v-if="first" class="cols"><section class="sheet main"><h2 tabindex="-1" class="vh">Build your first sentence</h2><fieldset class="switch wide2"><legend>Start with</legend><label><input type="radio" name="lv" :value="1" v-model="data.level"><span>Level 1 <small>everyday patterns</small></span></label><label><input type="radio" name="lv" :value="2" v-model="data.level"><span>Level 2 <small>finer points, idioms</small></span></label></fieldset><weather-practice/><order-q :key="q.id" :q="q" dkey="first" next="See the pattern behind it" @graded="graded" @next="learn"/></section>
    <aside class="side"><p class="plainp">The crane up there is Yun. Listen to the sentence, then build it. It comes back in a day or so, just before you’d forget it.</p><p class="plainp">Already know your way around? Open <a href="#level-1">Level 1</a> or <a href="#level-2">Level 2</a> and pick any pattern. Nothing is locked.</p></aside></div>
  <div v-else class="cols"><div class="main"><section v-if="active||ended" class="sheet"><session skey="review" title="Today’s review"><button v-if="plan.length&&dueCount" type="button" class="lb-main" @click="begin">Review {{dueCount}} more</button></session><p v-if="ended" class="after">{{dueCount?'':'That’s everything due today. '}}<template v-if="nextDue()">Next review: {{when(nextDue())}}.</template></p></section>
    <section v-else class="sheet"><h2 tabindex="-1">Today</h2><p class="duebig"><b>{{dueCount}}</b> <span>{{dueCount===1?'item is':'items are'}} due for review</span></p><template v-if="plan.length"><p>{{dueCount?'Words and patterns first'+(dueCount>12?', 12 at a time':'')+(hasFresh?', then one new sentence.':'.'):'Nothing is due, but there’s one new sentence ready.'}}</p><button type="button" class="lb-main wide" @click="begin">{{dueCount?'Start the review':'Try the new sentence'}}</button></template><p v-else>Finish a pattern and its words and sentences come back here from the next day.<template v-if="nextDue()"> Next review: {{when(nextDue())}}.</template></p></section></div>
    <aside class="side"><section v-if="next" class="box"><h3>{{next.started?'Carry on with':'Next pattern'}}</h3><a class="nextp" :href="'#lesson-'+next.lesson.id"><han :t="next.lesson.short"/><span>{{next.lesson.name}}</span><icon n="next"/></a><p v-if="next.wait" class="lb-small">Suggested for {{when(next.on)}}, so the last one has time to settle. You can open it now if you like.</p></section><section v-else class="box"><h3>All 20 patterns done</h3><p>Your reviews keep them fresh. The <a href="#contrasts">contrast drills</a> are good for a quick test.</p></section>
    <section v-if="weak.length" class="box"><h3>Worth another look</h3><p class="lb-small">The patterns you’ve missed most. Each drill takes about two minutes.</p><ul class="weak"><li v-for="l in weak" :key="l.id"><button type="button" @click="drill(l)"><han :t="l.short"/><span>{{l.name}}</span></button></li></ul></section>
    <section class="box"><scroll :lessons="l1" label="Level 1"/><scroll :lessons="l2" label="Level 2"/></section></aside></div>`,
};
export const LevelView = {
  components: { Scroll, Han, Rich },
  setup() { const n = computed(() => +route.arg); watch(n, v => { if (v) data.level = v; }, { immediate: true }); return { n, list: computed(() => level(n.value)), state: l => data.lessons[l.id]?.done ? { new: 'Done', weak: 'Needs practice', learning: 'Learning', strong: 'Strong' }[strength(data.cards['p:' + l.id])] : data.lessons[l.id]?.started ? 'Started' : '' }; },
  template: `<section class="sheet full"><h2 tabindex="-1">Level {{n}}: {{n===1?'everyday patterns':'finer points and idioms'}}</h2><p class="lead">{{n===1?'For learners who know basic sentences. Each pattern builds on the ones before it.':'For learners who are comfortable with Level 1. It starts with experience and emphasis, then moves to formal Chinese and idioms.'}}</p><scroll :lessons="list" :label="'Level '+n"/><ol class="lessons"><li v-for="l in list" :key="l.id"><a :href="'#lesson-'+l.id"><span class="num">{{l.n}}</span><han class="big" :t="l.short"/><span class="txt"><b>{{l.name}}</b><span><rich :t="l.idea"/></span><small v-if="state(l)">{{state(l)}}</small></span></a></li></ol></section>`,
};
const PatternStrip = { components: { Rich }, props: { l: Object }, template: `<ol class="pattern" aria-label="Pattern"><li v-for="(p,i) in l.pattern" :key="i" :class="{key:/[\\u4e00-\\u9fff]/.test(p)}"><rich :t="p"/></li></ol>` };
const Examples = { components: { Words, Listen, Rich }, props: { l: Object, max: { type: Number, default: 9 } }, setup: () => ({ hanzi }), template: `<ol class="examples"><li v-for="e in l.ex.slice(0,max)" :key="e.id"><words :words="e.words" :hl="l.hl"/><div class="exfoot"><p>{{e.en}}</p><listen :text="e.text"/></div><p v-if="e.note" class="note"><rich :t="e.note"/></p></li></ol>` };
const Mistake = { components: { Words, Rich, Icon }, props: { l: Object }, template: `<section class="box mistake"><h3>The common mistake</h3><p class="mk no"><icon n="no"/><b>Not this</b></p><words :words="l.mistake.bad" :gloss="false"/><p class="mk yes"><icon n="yes"/><b>Say this</b></p><words :words="l.mistake.good" :gloss="false"/><p class="en">{{l.mistake.en}}</p><p><rich :t="l.mistake.why"/></p></section>` };
const Contrast = { components: { Words, Rich, Listen }, props: { l: Object }, setup: () => ({ hanzi }), template: `<section class="box"><h3><rich :t="l.contrast.title"/></h3><div class="pair"><div v-for="x in [l.contrast.a,l.contrast.b]" :key="x.zh"><words :words="x.words" :gloss="false" :hl="l.hl"/><p class="en">{{x.en}}</p><p class="say">{{x.say}}</p><listen :text="hanzi(x.words)"/></div></div><p><rich :t="l.contrast.tip"/></p></section>` };
export const LessonView = {
  components: { PatternStrip, Examples, Mistake, Contrast, Rich, Han, Py, Icon, Listen },
  setup() {
    const l = computed(() => lesson(+route.arg)), s = computed(() => data.sessions['lesson-' + l.value.id]), mid = computed(() => !!s.value && s.value.step < s.value.queue.length);
    const practice = () => { if (!mid.value) start('lesson-' + l.value.id, l.value.questions.map(q => q.id)); lessonState(data, l.value.id).started = true; data.welcomed = true; go('lesson-' + l.value.id + '-practice'); };
    return { l, mid, s, practice, shareCard, print: () => print(), drill: computed(() => DRILLS.find(d => d.l === l.value.id)) };
  },
  template: `<article class="lesson" :key="l.id"><header class="lhead"><p class="crumb lb-noprint"><a :href="'#level-'+l.level">Level {{l.level}}</a> · pattern {{l.n}} of 10</p><h2 tabindex="-1"><rich :t="l.title"/></h2><p class="idea"><rich :t="l.idea"/></p><pattern-strip :l="l"/><div class="lb-row lb-noprint"><button type="button" class="lb-main" @click="practice">{{mid?'Carry on practising ('+(s.step+1)+' of '+s.queue.length+')':'Practise: 7 questions'}}</button><button type="button" @click="shareCard(l)"><icon n="share"/> Share card</button><button type="button" @click="print"><icon n="print"/> Print</button></div></header>
  <div class="cols"><div class="main"><section class="sheet"><h3>When you’d use it</h3><p><rich :t="l.when"/></p><h3>Examples</h3><p class="lb-small lb-noprint">Tap a word to hear it. The speaker reads the whole sentence.</p><examples :l="l"/></section></div>
  <aside class="side"><mistake :l="l"/><contrast :l="l"/><section class="box"><h3>{{l.id>18?'The idioms':'Words to know'}}</h3><ul class="vocab"><li v-for="w in l.words" :key="w.id"><span class="vz"><py :t="w.py"/><han :t="w.zh"/></span><span class="ve">{{w.en}}<small v-if="w.story"><rich :t="w.story"/></small></span><listen :text="w.zh"/></li></ul></section><section class="box lb-noprint"><h3>Write it</h3><p class="chars"><a v-for="c in l.trace" :key="c" :href="'#trace-'+c" :aria-label="'Trace '+c"><han :t="c"/></a></p><p v-if="drill">Mixing these up? Try the drill <a :href="'#contrasts-'+drill.id"><rich :t="drill.title"/></a>.</p></section></aside></div>
  <div class="cta lb-noprint"><button type="button" class="lb-main" @click="practice">{{mid?'Carry on practising':'Practise this pattern'}} <icon n="next"/></button><p class="lb-small">Not yet reviewed by a fluent teacher. Spotted a mistake? <a href="https://larrybattle.me/#write">Tell me</a>.</p></div></article>`,
};
export const PracticeView = {
  components: { Session, Rich, PatternStrip },
  setup() {
    const l = computed(() => lesson(+route.arg)), key = computed(() => 'lesson-' + l.value.id); watch(key, k => { if (!data.sessions[k]) { start(k, l.value.questions.map(q => q.id)); lessonState(data, l.value.id).started = true; } }, { immediate: true });
    const following = computed(() => LESSONS[l.value.id]);
    const over = computed(() => { const s = data.sessions[key.value]; return !!s && s.step >= s.queue.length; });
    return { l, key, over, following, done: () => { const first = !data.lessons[l.value.id]?.done; finishLesson(data, l.value.id, clock.today); data.welcomed = true; if (first) toast('Pattern done. Its words join your reviews tomorrow.'); } };
  },
  template: `<div class="cols"><section class="sheet main" :key="key"><p class="crumb"><a :href="'#lesson-'+l.id">Back to the pattern</a></p><session :skey="key" :title="l.name" @done="done"><a class="btn" href="#today">Today</a><a v-if="following" class="btn" :href="'#lesson-'+following.id">Next pattern: {{following.name}}</a></session></section><aside class="side"><section class="box"><h3>The pattern</h3><p><rich :t="l.idea"/></p><pattern-strip :l="l"/></section></aside></div>`,
};
export const WeakView = {
  components: { Session, Rich, PatternStrip, Mistake },
  setup() { const l = computed(() => lesson(+route.arg)), key = computed(() => 'weak-' + l.value.id); watch(key, k => { if (!data.sessions[k]) start(k, planWeak(l.value.id)); }, { immediate: true }); return { l, key, again: () => start(key.value, planWeak(l.value.id)) }; },
  template: `<div class="cols"><section class="sheet main"><p class="crumb"><a href="#today">Today</a></p><session :key="key" :skey="key" :title="'Two-minute drill: '+l.name"><button type="button" class="lb-main" @click="again">Another round</button><a class="btn" :href="'#lesson-'+l.id">Read the pattern</a></session></section><aside class="side"><section class="box"><h3>Remember</h3><p><rich :t="l.idea"/></p><pattern-strip :l="l"/></section></aside></div>`,
};
export const ContrastView = {
  components: { Session, Rich },
  setup() {
    const d = computed(() => DRILLS.find(x => x.id === route.arg)), key = computed(() => 'drill-' + d.value?.id); watch(d, x => { if (x && !data.sessions['drill-' + x.id]) start('drill-' + x.id, x.items.map(i => i.id)); }, { immediate: true });
    const last = x => { const s = data.sessions['drill-' + x.id]; return !s ? '' : s.step >= s.queue.length ? `Last time: ${Object.values(s.res).filter(Boolean).length} of ${s.queue.length}` : s.step ? `Stopped at ${s.step + 1} of ${s.queue.length}` : ''; };
    const open = x => { const s = data.sessions['drill-' + x.id]; if (s && s.step >= s.queue.length) start('drill-' + x.id, x.items.map(i => i.id)); go('contrasts-' + x.id); };
    return { d, key, DRILLS, last, open, again: () => start(key.value, d.value.items.map(i => i.id)) };
  },
  template: `<div v-if="d" class="cols"><section class="sheet main" :key="d.id"><p class="crumb"><a href="#contrasts">All contrasts</a></p><session :skey="key" :title="d.title"><button type="button" class="lb-main" @click="again">Start again</button><a class="btn" href="#contrasts">Another pair</a></session></section><aside class="side"><section class="box"><h3>How to choose</h3><p><rich :t="d.tip"/></p><p><a :href="'#lesson-'+d.l">Read the pattern</a></p></section></aside></div>
  <section v-else class="sheet full"><h2 tabindex="-1">Contrasts</h2><p class="lead">Words and patterns that are easy to mix up. Read the situation, choose one, and see why.</p><ul class="pairs"><li v-for="x in DRILLS" :key="x.id"><button type="button" @click="open(x)"><b><rich :t="x.title"/></b><span><rich :t="x.tip"/></span><small>{{last(x)||x.items.length+' situations'}}</small></button></li></ul></section>`,
};
export const TonesView = {
  components: { TracePad, ToneQuiz, Contour, Listen, Py, Han, Rich },
  setup: () => ({ route, four: [[1, '妈', 'mā', 'high and level', 'mum'], [2, '麻', 'má', 'rises, like “huh?”', 'hemp; numb'], [3, '马', 'mǎ', 'low, with a small rise at the end', 'horse'], [4, '骂', 'mà', 'falls hard, like “no!”', 'to scold'], [5, '吗', 'ma', 'light and short', '(question)']] }),
  template: `<div class="cols even"><section class="sheet"><h2 tabindex="-1">Tones</h2><p>The mark above the vowel draws the shape of the tone.</p><ul class="four"><li v-for="[n,z,p,d,e] in four" :key="n"><contour :n="n"/><span class="fz"><py :t="p"/><han :t="z"/></span><span class="fd"><b>{{n===5?'Neutral':'Tone '+n}}</b> {{d}}<small>{{z}} {{e}}</small></span><listen :text="z"/></li></ul><h3>Which tone is it?</h3><tone-quiz/><h3>How pinyin is written here</h3><ul class="plainl"><li><rich t="不 is normally bù. Before a tone 4 it is said, and written here, as bú: bú qù."/></li><li><rich t="一 alone is yī. It is written yí before a tone 4 and yì before tones 1, 2 and 3, as you’d say it."/></li><li><rich t="Two tone 3 words in a row: say the first one like tone 2. The spelling stays the same, so 可以 is written kěyǐ and said kéyǐ."/></li><li><rich t="In 看不懂 the 不 is light, so it has no mark: kàn bu dǒng."/></li></ul></section>
  <section class="sheet"><h2>Trace a character</h2><trace-pad :first="route.arg"/></section></div>`,
};
export const SettingsView = {
  components: { DataBox, Listen }, setup() { loadVoices(); return { data, store, audio, NO_VOICE }; },
  template: `<section class="sheet full"><h2 tabindex="-1">Settings</h2><div class="cols even"><div><h3>Voice</h3><p v-if="audio.list&&!audio.list.length" class="note">{{NO_VOICE}}</p><label v-else class="field">Mandarin voice<select v-model="data.set.voice"><option value="">Best match</option><option v-for="v in audio.list||[]" :key="v.voiceURI" :value="v.voiceURI">{{v.name}}</option></select></label><p><listen text="你好，我们开始吧。"/></p><label class="tick"><input type="checkbox" v-model="data.set.slow"> Read single words slowly</label><h3>Pinyin colors</h3><label class="tick"><input type="checkbox" v-model="data.set.color"> Give each tone its own color</label><p class="lb-small">The tone marks always stay, so the color is only an extra.</p></div><div><h3>Your data</h3><data-box :store="store"/></div></div></section>`,
};
export const SharedView = {
  components: { OrderQ, PatternStrip, Examples, Rich, Icon, Mistake },
  setup() {
    const l = computed(() => lesson(route.shared.lesson)), q = computed(() => route.shared.kind === 'puzzle' ? item(route.shared.id) : null), added = ref(false), solved = ref(null);
    const leave = hash => { data.welcomed = true; go(hash); };
    return { route, l, q, added, solved, leave, keep: () => { record(data, `s:${q.value.lesson}.${q.value.i ?? q.value.id.split('.')[1]}`, !!solved.value, clock.today); added.value = true; toast('Added. It comes back tomorrow.'); } };
  },
  template: `<div class="cols"><section class="sheet main"><p class="shared">{{q?'Someone shared this sentence puzzle with you.':'Someone shared this pattern card with you.'}}</p><template v-if="q"><h2 tabindex="-1" class="vh">Shared puzzle</h2><order-q :q="q" dkey="shared" next="See the pattern" @graded="solved=$event" @next="leave('lesson-'+l.id)"/><p v-if="solved!==null&&q.id[0]==='s'"><button type="button" class="btn" :disabled="added" @click="keep">{{added?'Added to your reviews':'Add it to my reviews'}}</button></p></template>
  <template v-else><h2 tabindex="-1"><rich :t="l.title"/></h2><p class="idea"><rich :t="l.idea"/></p><pattern-strip :l="l"/><examples :l="l" :max="4"/><div class="lb-row"><button type="button" class="lb-main" @click="leave('lesson-'+l.id)">See all examples and practise</button></div></template></section><aside class="side"><mistake v-if="!q" :l="l"/><section v-else class="box"><h3>Ink &amp; Tone</h3><p>Chinese grammar, one pattern at a time, with audio and short daily reviews.</p><p><button type="button" class="btn" @click="leave('today')">Start from the beginning</button></p></section></aside></div>`,
};

import { SpiritArt } from '../data/spirits.js';
import { animate } from '../../../shared/motion.js';
import { ref, onBeforeUnmount, computed, watch } from '../../../shared/vue.js';
import { data, now, openDaily, touched, dailyResult } from '../state.js';
import { BoardGame } from './board.js';
import { when } from '../logic/trend.js';
import { startOfWeek, addDays, weekday } from '../../../shared/dates.js';
export const WeekRow = { setup() { return { days: computed(() => Array.from({ length: 7 }, (_, i) => { const d = addDays(startOfWeek(now.value, 1), i); return { d, l: 'Mon Tue Wed Thu Fri Sat Sun'.split(' ')[i], b: !!dailyResult(d), n: !!dailyResult(d, 'd'), t: d === now.value }; })) }; },
  template: `<ol class="week"><li v-for="x in days" :key="x.d" :class="{t:x.t}"><span aria-hidden="true">{{x.l[0]}}</span><i class="lamp" :class="{lit:x.b}" aria-hidden="true"></i><i class="dot" :class="{lit:x.n}" aria-hidden="true"></i><span class="lb-sr">{{x.l}}{{x.t?', today':''}}: {{x.b&&x.n?'board and digits played':x.b?'board played':x.n?'digits played':'open'}}</span></li></ol>` };
const Warmup = {
  components: { SpiritArt },
  setup() {
    const faces = ['pom', 'fox', 'pom', 'fox'], open = ref([]), found = ref([]), missed = ref(null);
    let timer;
    function close() { clearTimeout(timer); open.value = []; }
    onBeforeUnmount(close);
    function replay(ms) {
      data.prefs.stay = ms;
      close();
      open.value = missed.value;
      if (ms) timer = setTimeout(close, ms);
    }
    function pick(i, el) {
      if (open.value.includes(i) || found.value.includes(i)) return;
      if (open.value.length === 2) close();
      open.value = [...open.value, i];
      animate(el, [{ transform: 'rotateY(78deg)' }, { transform: 'none' }], 190);
      if (open.value.length < 2) return;
      if (faces[open.value[0]] === faces[i]) {
        found.value = found.value.concat(open.value);
        close();
      } else {
        missed.value = open.value;
        if (data.prefs.stay) timer = setTimeout(close, data.prefs.stay);
      }
    }
    return { faces, open, found, missed, replay, pick, close };
  },
  template: `<details class="slip"><summary style="cursor:pointer;padding:.6rem">Try four cards first</summary>
    <p role="status">{{found.length===4?'Two matches! You’re ready for today’s board.':open.length===2?'Different pictures. Try another pair.':found.length?'One pair left.':'Find the two round lanterns. Try 1 and 3.'}}</p>
    <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;max-width:330px">
      <button v-for="(face,i) in faces" :key="i" type="button" style="padding:4px;aspect-ratio:1" :aria-label="'Card '+(i+1)+(found.includes(i)?' matched':open.includes(i)?' '+face:' face down')" @click="pick(i,$event.currentTarget)">
        <spirit-art v-if="open.includes(i)||found.includes(i)" :id="face" style="width:100%"/><b v-else>{{i+1}}</b>
      </button>
    </div>
    <p v-if="missed&&found.length===0">Need longer? Replay and save this pace for all boards.</p>
    <div v-if="missed&&found.length===0" class="lb-row"><button type="button" @click="replay(2500)">Give me longer</button><button type="button" @click="replay(0)">Wait for my tap</button></div>
    <button v-if="open.length===2" type="button" @click="close">Turn them back</button>
    <button type="button" @click="$event.currentTarget.closest('details').open=false">Back to today’s board</button>
  </details>`,
};
export const TodayView = {
  components: { BoardGame, WeekRow, Warmup }, emits: ['go'],
  setup(_, { emit }) {
    openDaily();
    // Nothing is lost by moving an untouched board on to the new day.
    watch([now, () => data.going.daily], () => { const g = data.going.daily; if (!g || g.spec.day !== now.value && !touched(g)) openDaily(true); }, { flush: 'sync' });
    const board = computed(() => data.going.daily), old = computed(() => board.value?.spec.day !== now.value);
    return { board, old, now, when, digits: computed(() => dailyResult(now.value, 'd')), going: computed(() => data.round?.kind === 'daily' && data.round.day === now.value), swap: () => openDaily(true), go: x => emit('go', x) };
  },
  template: `<div class="cols"><div class="big"><h2 class="day" tabindex="-1">{{old?'Board for '+when(board.spec.day,true):when(now,true)}}</h2>
  <p v-if="old" class="note-bar" role="status"><span v-if="board.over">Today’s new board is ready.</span><span v-else>It is past midnight. You can finish this board, and it still counts for {{when(board.spec.day)}}.</span> <button type="button" @click="swap">{{board.over?'Open today’s board':'Leave it and open today’s board'}}</button></p>
  <p v-else-if="!board?.over" class="lede"><strong>Find matching pictures.</strong> Turn over two cards at a time to find six pairs, or <button type="button" @click="go('digits')">recall numbers forward or backward</button>.</p>
  <warmup v-if="!board?.over"/>
  <board-game v-if="board" slot="daily" @go="go"/></div>
  <aside class="slips" aria-label="More for today"><div class="slip"><h3>Today’s digits</h3><template v-if="digits"><p>Done: {{digits.span||'no'}} digits {{digits.dir==='back'?'backward':'forward'}}, {{digits.how==='hear'?'by ear':'by sight'}}.</p><button type="button" @click="go('digits')">Practice more</button></template><template v-else><p>Remember a short list of numbers, then a longer one. About two minutes.</p><button type="button" class="pri" @click="go('digits')">{{going?'Carry on':'Try the digits'}}</button></template></div>
  <div class="slip"><h3>This week</h3><week-row/><p class="key"><i class="lamp lit" aria-hidden="true"></i> board <i class="dot lit" aria-hidden="true"></i> digits</p><button type="button" @click="go('progress')">Calendar and past boards</button></div>
  <div class="slip"><h3>More boards</h3><p>Bigger boards, words, sums, your own pairs, or two players.</p><button type="button" @click="go('boards')">Choose a board</button></div></aside></div>`,
};

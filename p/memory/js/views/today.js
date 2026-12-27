import { computed, watch } from '../../../shared/vue.js';
import { data, now, openDaily, touched, dailyResult } from '../state.js';
import { BoardGame } from './board.js';
import { when } from '../logic/trend.js';
import { startOfWeek, addDays, weekday } from '../../../shared/dates.js';
export const WeekRow = { setup() { return { days: computed(() => Array.from({ length: 7 }, (_, i) => { const d = addDays(startOfWeek(now.value, 1), i); return { d, l: 'Mon Tue Wed Thu Fri Sat Sun'.split(' ')[i], b: !!dailyResult(d), n: !!dailyResult(d, 'd'), t: d === now.value }; })) }; },
  template: `<ol class="week"><li v-for="x in days" :key="x.d" :class="{t:x.t}"><span aria-hidden="true">{{x.l[0]}}</span><i class="lamp" :class="{lit:x.b}" aria-hidden="true"></i><i class="dot" :class="{lit:x.n}" aria-hidden="true"></i><span class="lb-sr">{{x.l}}{{x.t?', today':''}}: {{x.b&&x.n?'board and digits played':x.b?'board played':x.n?'digits played':'open'}}</span></li></ol>` };
export const TodayView = {
  components: { BoardGame, WeekRow }, emits: ['go'],
  setup(_, { emit }) {
    openDaily();
    // Nothing is lost by moving an untouched board on to the new day.
    watch([now, () => data.going.daily], () => { const g = data.going.daily; if (!g || g.spec.day !== now.value && !touched(g)) openDaily(true); }, { flush: 'sync' });
    const board = computed(() => data.going.daily), old = computed(() => board.value?.spec.day !== now.value);
    return { board, old, now, when, digits: computed(() => dailyResult(now.value, 'd')), going: computed(() => data.round?.kind === 'daily' && data.round.day === now.value), swap: () => openDaily(true), go: x => emit('go', x) };
  },
  template: `<div class="cols"><div class="big"><h2 class="day" tabindex="-1">{{old?'Board for '+when(board.spec.day,true):when(now,true)}}</h2>
  <p v-if="old" class="note-bar" role="status"><span v-if="board.over">Today’s new board is ready.</span><span v-else>It is past midnight. You can finish this board, and it still counts for {{when(board.spec.day)}}.</span> <button type="button" @click="swap">{{board.over?'Open today’s board':'Leave it and open today’s board'}}</button></p>
  <p v-else-if="!board?.over" class="lede">Turn two cards at a time and find the six matching spirits. Everyone gets this same board today.</p>
  <board-game v-if="board" slot="daily" @go="go"/></div>
  <aside class="slips" aria-label="More for today"><div class="slip"><h3>Today’s digits</h3><template v-if="digits"><p>Done: {{digits.span||'no'}} digits {{digits.dir==='back'?'backward':'forward'}}, {{digits.how==='hear'?'by ear':'by sight'}}.</p><button type="button" @click="go('digits')">Practice more</button></template><template v-else><p>Remember a short list of numbers, then a longer one. About two minutes.</p><button type="button" class="pri" @click="go('digits')">{{going?'Carry on':'Try the digits'}}</button></template></div>
  <div class="slip"><h3>This week</h3><week-row/><p class="key"><i class="lamp lit" aria-hidden="true"></i> board <i class="dot lit" aria-hidden="true"></i> digits</p><button type="button" @click="go('progress')">Calendar and past boards</button></div>
  <div class="slip"><h3>More boards</h3><p>Bigger boards, words, sums, your own pairs, or two players.</p><button type="button" @click="go('boards')">Choose a board</button></div></aside></div>`,
};

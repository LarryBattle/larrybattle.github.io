import { ref, computed, onBeforeUnmount, onMounted, nextTick } from '../../../shared/vue.js';
import { data, now, keep, dailyResult } from '../state.js';
import { newRound, nextDigits, expected, mark } from '../logic/digits.js';
import { newSeed } from '../logic/board.js';
import { usual } from '../logic/trend.js';
import { canSpeak, speak, hush } from '../../../shared/speech.js';
import { say } from '../../../shared/ui.js';
export const HonestNote = { template: `<div class="honest"><h3>What this number tells you</h3><p>It is the longest list you repeated correctly in one round, on this device, today. It often moves up or down by one or two with sleep, noise, typing slips and luck. Backward lists are usually shorter than forward ones.</p><p>It is not an IQ score or a health check, and it says nothing about how smart you are. Playing often mostly makes you better at this game. If you are worried about your memory, a doctor can help and this page can’t.</p></div>` };
export const DigitsView = {
  components: { HonestNote }, emits: ['go'],
  setup(_, { emit }) {
    const p = computed(() => data.prefs), round = computed(() => data.round), stage = ref(data.round ? 'ready' : 'setup'), show = ref(null), at = ref(0), typed = ref(''), told = ref(null), last = ref(null), trouble = ref(''), pad = ref(null), head = ref(null), readyBtn = ref(null);
    // The list itself is kept out of the page state, so in sound mode it cannot appear on screen before the answer.
    let list = [], run = 0, timer = 0; const wait = ms => new Promise(ok => { timer = setTimeout(ok, ms); });
    const daily = computed(() => dailyResult(now.value, 'd')), kind = computed(() => daily.value ? 'free' : 'daily');
    const stop = () => { run++; clearTimeout(timer); hush(); show.value = null; };
    const focus = el => nextTick(() => el.value?.focus());
    function start() { data.round = newRound({ kind: kind.value, day: now.value, dir: p.value.dir, how: p.value.how, seed: newSeed() }); told.value = null; last.value = null; trouble.value = ''; stage.value = 'ready'; focus(readyBtn); }
    async function play() {
      stop(); const mine = ++run, r = data.round; list = nextDigits(r); trouble.value = ''; typed.value = ''; at.value = 0; stage.value = 'show'; focus(head); await wait(900); if (mine !== run) return;
      for (let i = 0; i < list.length; i++) {
        at.value = i + 1; const t = performance.now();
        if (r.how === 'hear') { const got = await speak(String(list[i]), { rate: .9 }); if (mine !== run) return; if (got !== 'done') { list = []; trouble.value = got === 'no-voice' ? 'This browser has no voice to read the digits.' : 'The voice stopped before the list was finished.'; stage.value = 'ready'; focus(readyBtn); return; } await wait(Math.max(150, 1000 - (performance.now() - t))); }
        else { show.value = list[i]; await wait(800); if (mine !== run) return; show.value = null; await wait(250); }
        if (mine !== run) return;
      }
      stage.value = 'enter'; focus(pad);
    }
    const put = d => { if (stage.value === 'enter' && typed.value.length < round.value.len) typed.value += d; }, back = () => { typed.value = typed.value.slice(0, -1); };
    function answer() {
      const r = data.round; if (stage.value !== 'enter' || typed.value.length !== r.len) return; const want = expected(r, list), right = typed.value === want; told.value = { right, list: list.join(' '), want: want.split('').join(' '), got: typed.value.split('').join(' '), dir: r.dir }; mark(r, right); list = [];
      if (!r.over) { stage.value = 'ready'; return focus(readyBtn); }
      last.value = keep({ t: 'd', kind: r.kind, day: r.day, dir: r.dir, how: r.how, span: r.span, tries: r.log.length }); trail.value = r.log.map(x => [...x]); data.round = null; stage.value = 'done'; focus(head);
    }
    const trail = ref([]), own = computed(() => last.value && usual(data.results, last.value));
    function quit() { stop(); const r = data.round; data.round = null; told.value = null; stage.value = 'setup'; if (r?.log.length) say('Round ended without a result.', () => { data.round = r; stage.value = 'ready'; }); }
    const swap = () => { data.round.how = 'see'; trouble.value = ''; play(); };
    const key = e => { if (stage.value !== 'enter' || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return; if (/^\d$/.test(e.key)) { put(e.key); e.preventDefault(); } else if (e.key === 'Backspace') { back(); e.preventDefault(); } else if (e.key === 'Enter' && !e.target.closest?.('button,a')) { e.preventDefault(); answer(); } };
    const hidden = () => { if (document.hidden && stage.value === 'show') { stop(); stage.value = 'ready'; trouble.value = 'The page was hidden, so that list was dropped. The next one is new.'; } };
    onMounted(() => { addEventListener('keydown', key); document.addEventListener('visibilitychange', hidden); }); onBeforeUnmount(() => { stop(); removeEventListener('keydown', key); document.removeEventListener('visibilitychange', hidden); });
    return { demo: ref(''), p, round, stage, show, at, typed, told, last, trouble, pad, head, readyBtn, daily, kind, start, play, put, back, answer, quit, swap, trail, own, now, canSpeak: canSpeak(), go: x => emit('go', x), again: () => { stage.value = 'setup'; told.value = null; focus(head); } };
  },
  template: `<h2 ref="head" tabindex="-1">{{stage==='done'?(last.span?'Your longest list was '+last.span+' digits.':'No full list this time.'):'Digit recall'}}</h2>
  <div class="cols even"><div class="big">
  <form v-if="stage==='setup'" class="sheet" @submit.prevent="start"><p>{{daily?'You have done today’s digits. This is practice with new lists.':'Today’s round uses the same digits for everyone.'}} Each right answer adds one digit. Two misses at the same length end the round.</p>
    <fieldset><legend>Repeat the digits</legend><div class="picks two"><label class="pick"><input type="radio" value="back" v-model="p.dir" name="dir"><span><strong>Backward</strong><small>4 7 2 becomes 2 7 4</small></span></label><label class="pick"><input type="radio" value="forward" v-model="p.dir" name="dir"><span><strong>Forward</strong><small>4 7 2 stays 4 7 2</small></span></label></div></fieldset>
    <details v-if="p.dir==='back'"><summary>Try backward recall without scoring</summary>
      <label>Type 8 5 3 backward <input inputmode="numeric" maxlength="3" autocomplete="off" v-model="demo" @keydown.enter.prevent></label>
      <p role="status">{{demo.length===3?(demo==='358'?'Correct! Start the round when ready.':'Start at the right. Try 3, then 5, then 8.'):'Enter three digits.'}}</p>
    </details>
    <fieldset><legend>Take them in</legend><div class="picks two"><label class="pick"><input type="radio" value="see" v-model="p.how" name="how"><span><strong>By sight</strong><small>One at a time on a lantern</small></span></label><label class="pick"><input type="radio" value="hear" v-model="p.how" name="how" :disabled="!canSpeak"><span><strong>By ear</strong><small>{{canSpeak?'Spoken only, never shown':'This browser cannot speak'}}</small></span></label></div></fieldset>
    <button type="submit" class="pri big-btn">{{daily?'Start practice':'Start today’s digits'}}</button></form>
  <div v-else class="stage" :class="stage">
    <template v-if="stage==='ready'"><div role="status"><template v-if="told"><p class="verdict" :class="{right:told.right}">{{told.right?'Right.':'Not this time.'}}</p><p>The list was <b>{{told.list}}</b><template v-if="told.dir==='back'">, so backward it is <b>{{told.want}}</b></template>.<template v-if="!told.right"> You entered <b>{{told.got}}</b>.</template></p></template><p v-if="trouble" class="warn">{{trouble}}</p></div>
      <p class="next">Next: <b>{{round.len}} digits</b>, {{round.how==='hear'?'spoken':'shown'}} one at a time. Then enter them {{round.dir==='back'?'backward':'forward'}}.</p><p v-if="round.miss">One miss at this length. One more ends the round.</p>
      <div class="lb-row dark"><button ref="readyBtn" type="button" class="pri big-btn" @click="play">{{round.how==='hear'?'Play the list':'Show the list'}}</button><button v-if="trouble&&round.how==='hear'" type="button" @click="swap">Show them instead</button><button type="button" @click="quit">End round</button></div></template>
    <template v-else-if="stage==='show'"><div class="lamp-big" :class="{on:show!==null||round.how==='hear'}"><svg viewBox="0 0 200 210" aria-hidden="true"><path d="M100 0v24" stroke="#8f98c4" stroke-width="4"/><rect x="66" y="20" width="68" height="14" rx="5" fill="#3a3148"/><ellipse class="glow" cx="100" cy="106" rx="88" ry="76"/><path d="M18 78q82-22 164 0M12 106q88-8 176 0M18 134q82 22 164 0" fill="none" stroke="#2a2433" opacity=".2" stroke-width="3"/><rect x="66" y="178" width="68" height="14" rx="5" fill="#3a3148"/><path v-if="round.how==='hear'" d="M72 94v24h16l20 16V78L88 94zM122 92q12 14 0 28M134 82q22 24 0 48" fill="none" stroke="#2a2433" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/></svg><b role="status">{{show??''}}</b></div><p class="count">{{round.how==='hear'?'Listen':'Watch'}}. {{at?at+' of '+round.len:'Get ready'}}</p><div class="lb-row dark"><button type="button" @click="quit">End round</button></div></template>
    <div v-else-if="stage==='enter'" ref="pad" tabindex="-1" class="enter" role="group" :aria-label="'Enter '+round.len+' digits '+(round.dir==='back'?'backward':'forward')"><p>Enter the {{round.len}} digits <b>{{round.dir==='back'?'backward':'forward'}}</b>. You can type them.</p><div class="slots" aria-hidden="true"><i v-for="n in round.len" :key="n" :class="{f:typed[n-1]!==undefined}">{{typed[n-1]}}</i></div><p class="lb-sr" role="status">{{typed?'Entered '+typed.split('').join(' '):''}}</p>
      <div class="pad"><button v-for="n in ['1','2','3','4','5','6','7','8','9']" :key="n" type="button" @click="put(n)">{{n}}</button><button type="button" class="word" :disabled="!typed" @click="back">Delete</button><button type="button" @click="put('0')">0</button><button type="button" class="word ok" :disabled="typed.length!==round.len" @click="answer">Check</button></div></div>
    <template v-else-if="stage==='done'"><p>{{last.dir==='back'?'Backward':'Forward'}}, {{last.how==='hear'?'by ear':'by sight'}}. <template v-if="own">{{own.best?'That is your longest so far this way. ':''}}You usually reach {{own.typical}} this way.</template></p><p v-if="told&&!told.right">The last list was <b>{{told.list}}</b>.</p><ol class="tries"><li v-for="(x,i) in trail" :key="i" :class="{hit:x[1]}">{{x[0]}} digits: {{x[1]?'right':'missed'}}</li></ol><div class="lb-row dark"><button type="button" class="pri" @click="again">Practice again</button><button type="button" @click="go('progress')">See my progress</button><button type="button" @click="go('today')">Today’s board</button></div></template>
  </div></div><aside class="sheet"><honest-note/></aside></div>`,
};

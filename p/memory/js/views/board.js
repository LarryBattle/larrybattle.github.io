// One playable board. `slot` says which saved game it shows: daily, free or link.
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from '../../../shared/vue.js';
import { data, store, keep, drop, begin, rules, now } from '../state.js';
import { makeBoard, turn, settle, SETS } from '../logic/board.js';
import { usual, clock, when } from '../logic/trend.js';
import { SpiritArt } from '../data/spirits.js';
import { ShareBox, say } from '../../../shared/ui.js';
import { copy } from '../../../shared/share.js';
import { picture, sendPicture } from '../../../shared/share-image.js';
import { reduced, burst } from '../../../shared/motion.js';
import { drawResult } from '../picture.js';

/** Lanterns on a wire. One lights up for each pair found. */
export const LanternString = {
  props: { total: Number, lit: Number },
  setup(p) { const W = 44; return { W, x: i => i * W + W / 2, y: i => 8 + 14 * Math.sin(Math.PI * (i + .5) / p.total), wire: computed(() => { const w = p.total * W; return `M0 4Q${w / 2} 34 ${w} 4`; }) }; },
  template: `<svg class="string" :viewBox="'0 0 '+total*W+' 62'" aria-hidden="true"><path :d="wire" fill="none" stroke="#8f98c4" stroke-width="2"/><g v-for="i in total" :key="i" :class="['bulb',{lit:i<=lit}]" :transform="'translate('+x(i-1)+' '+y(i-1)+')'"><circle class="halo" cy="22" r="21"/><path d="M0 0v8" stroke="#8f98c4" stroke-width="2"/><ellipse class="paper" cy="22" rx="13" ry="12"/><path class="rib" d="M-12 18q12 4 24 0M-12 26q12-4 24 0" fill="none"/><path d="M-6 9h12M-6 35h12" stroke-width="4" class="rim"/></g></svg>`,
};
const spread = (n, width, text) => {
  const gap = width < 500 ? 6 : 10, least = text ? 88 : 44, most = text ? 190 : 150, shape = text ? 1.15 : .8, tall = Math.max(320, innerHeight - 345); let best;
  for (let c = 2; c <= 9; c++) { const wide = (width - gap * (c - 1)) / c; if (wide < least && best) break; const rows = Math.ceil(n / c), w = Math.floor(Math.min(most, wide, Math.max(least, (tall - gap * (rows - 1)) / rows * shape))), score = w * (n % c ? .82 : 1); if (!best || score >= best.score) best = { c, w, score, gap }; }
  return best;
};
export const BoardGame = {
  components: { SpiritArt, LanternString, ShareBox }, props: { slot: String }, emits: ['go'],
  setup(props, { emit }) {
    const game = computed(() => data.going[props.slot]), spec = computed(() => game.value.spec), cards = computed(() => makeBoard(spec.value)), text = computed(() => spec.value.set !== 'spirits');
    const wrap = ref(null), head = ref(null), focusAt = ref(0), closing = ref([]), voice = ref(''), ms = ref(game.value.ms), width = ref(Math.min(innerWidth - 32, 860)), high = ref(innerHeight);
    const lay = computed(() => { high.value; return spread(cards.value.length, width.value, text.value); });
    let flip = 0, tick = 0, last = 0, warned = 0;
    const shown = i => game.value.up.includes(i) || game.value.won.includes(cards.value[i].pair) || closing.value.includes(i);
    const isUp = i => game.value.up.includes(i) || game.value.won.includes(cards.value[i].pair), isWon = i => game.value.won.includes(cards.value[i].pair);
    const place = i => `Row ${Math.floor(i / lay.value.c) + 1}, card ${i % lay.value.c + 1}`;
    const label = i => `${place(i)}: ${isUp(i) ? cards.value[i].name + (isWon(i) ? ', matched' : ', face up') : 'face down'}`;
    const who = n => data.prefs.names[n].trim() || `Player ${n + 1}`;
    const running = computed(() => !game.value.over && (game.value.log !== '' || game.value.up.length > 0));
    const left = computed(() => Math.max(0, spec.value.limit * 1000 - ms.value));
    const commit = () => { if (game.value && !game.value.over && Math.round(ms.value) !== game.value.ms) game.value.ms = Math.round(ms.value); };
    const leave = () => { commit(); store.save(); };
    function pulse() {
      const t = performance.now(), d = t - last; last = t; if (!running.value || document.hidden || d > 2000) return; ms.value += d;
      if (!spec.value.limit) return; const s = Math.ceil(left.value / 1000);
      if (s === 30 && warned !== 30 || s === 10 && warned !== 10) { warned = s; voice.value = `${s} seconds left.`; }
      if (left.value <= 0) finish('time');
    }
    function down() { clearTimeout(flip); flip = 0; const g = game.value; if (g?.up.length !== 2) return; closing.value = [...g.up]; settle(g); setTimeout(() => { closing.value = []; }, reduced() ? 0 : 300); }
    function press(i) {
      focusAt.value = i; const g = game.value; if (g.over) return; if (isWon(i)) { voice.value = `${cards.value[i].name}, already matched.`; return; }
      if (g.up.length === 2) { down(); } closing.value = closing.value.filter(x => x !== i);
      const did = turn(g, cards.value, i), name = cards.value[i].name; if (!did) return; commit();
      const next = spec.value.players === 2;
      if (did === 'first') voice.value = `${name}.`;
      if (did === 'match') voice.value = `${name}. A match. ${g.won.length} of ${spec.value.pairs} pairs.${next ? ` ${who(g.who)} goes again.` : ''}`;
      if (did === 'miss') { voice.value = `${name}. No match.${next ? ` ${who(1 - g.who)} is next.` : ''}`; if (data.prefs.stay) flip = setTimeout(down, data.prefs.stay); }
      if (did === 'done') finish('done');
    }
    function finish(how) {
      const g = game.value, s = g.spec; clearTimeout(flip); if (g.up.length === 2) settle(g); g.up = []; g.ms = Math.round(s.limit && how === 'time' ? s.limit * 1000 : ms.value); g.over = how;
      if (g.rid) drop(g.rid);
      const day = s.kind === 'daily' ? s.day : now.value;
      const r = { t: 'b', kind: s.kind, set: s.set, day, pairs: s.pairs, found: g.won.length, turns: g.log.length, ms: g.ms, log: g.log, limit: s.limit, players: s.players, score: [...g.score] }; if (s.again) r.again = true; if (s.title) r.title = s.title;
      g.rid = keep(r).id; voice.value = ''; store.save();
      if (how === 'done') burst(wrap.value, { colors: ['#ffb63d', '#e8492f', '#fff0c8'], count: 18 });
      nextTick(() => head.value?.focus({ preventScroll: false }));
    }
    const untimed = () => { const g = game.value; g.over = ''; g.spec.limit = 0; ms.value = g.ms; nextTick(() => focusCard(focusAt.value)); };
    const focusCard = i => { focusAt.value = i; wrap.value?.querySelectorAll('.card')[i]?.focus(); };
    function keys(e) {
      const n = cards.value.length, c = lay.value.c, i = focusAt.value, to = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + c, ArrowUp: i - c, Home: 0, End: n - 1 }[e.key];
      if (to === undefined || e.ctrlKey || e.altKey || e.metaKey) return; e.preventDefault(); if (to >= 0 && to < n) focusCard(to);
    }
    // A different game in this slot (new board, import, another tab): reset what is only on screen.
    watch(game, g => { clearTimeout(flip); if (!g) return; if (g.up.length === 2) settle(g); ms.value = g.ms; closing.value = []; focusAt.value = 0; warned = 0; voice.value = ''; });
    const result = computed(() => game.value.over ? data.results.find(r => r.id === game.value.rid) ?? { id: '', t: 'b', ...spec.value, found: game.value.won.length, turns: game.value.log.length, ms: game.value.ms, log: game.value.log, score: game.value.score } : null);
    const own = computed(() => result.value?.id ? usual(data.results, result.value) : null);
    const title = computed(() => { const r = result.value, s = spec.value; if (!r) return ''; if (game.value.over === 'time') return `Time is up. You found ${r.found} of ${s.pairs} pairs.`; if (s.players === 2) { const [a, b] = game.value.score; return a === b ? `A draw, ${a} pairs each.` : `${who(a > b ? 0 : 1)} wins, ${Math.max(a, b)} pairs to ${Math.min(a, b)}.`; } return `All ${s.pairs} pairs in ${r.turns} turns.`; });
    const versus = computed(() => { const v = game.value.vs; if (!v?.log) return ''; const n = v.log.length, name = v.by || 'The sender', r = result.value; if (!r) return `${name} took ${n} turns and ${clock(v.ms)}.`; if (r.found < r.pairs || spec.value.players === 2) return `${name} took ${n} turns.`; return r.turns === n ? `${name} also took ${n} turns.` : `${name} took ${n} turns, so you used ${Math.abs(n - r.turns)} ${r.turns < n ? 'fewer' : 'more'}.`; });

    function fresh(slot, s, message, vs = null) { leave(); const back = begin(slot, s, vs); emit('go', slot === 'free' ? 'play' : slot === 'daily' ? 'today' : 'shared'); if (back) say(message, back); nextTick(() => setTimeout(() => focusCard(0), 60)); }
    const again = () => { const s = spec.value; fresh(props.slot === 'daily' ? 'free' : props.slot, { ...s, kind: props.slot === 'daily' ? 'past' : s.kind, again: true }, 'Your unfinished board was put away.', game.value.vs); };
    // Always the chosen settings, so every way of starting a board follows the same rules.
    const next = () => fresh('free', rules(), 'Your unfinished board was put away.');
    const over = () => { const back = begin(props.slot, spec.value, game.value.vs); say('Board turned back over.', back); nextTick(() => focusCard(0)); };

    const sharing = ref(false), withScore = ref(false), withName = ref(false), myName = ref('');
    const done = computed(() => game.value.over === 'done' && spec.value.players === 1);
    const payload = computed(() => { const s = spec.value, out = { seed: s.seed, set: s.set, pairs: s.pairs, limit: s.limit, players: s.players }; if (s.day) out.day = s.day; if (s.custom) { out.custom = s.custom; out.title = s.title; } const by = withName.value ? myName.value.trim().slice(0, 24) : ''; if (by) out.by = by; if (withScore.value && done.value) Object.assign(out, { log: result.value.log, ms: result.value.ms }); return out; });
    const includes = computed(() => [`this ${spec.value.pairs}-pair board and its rules`, ...(spec.value.custom ? [`the text of your ${spec.value.pairs} pairs`] : []), ...(payload.value.log ? [`your result, ${result.value.turns} turns in ${clock(result.value.ms)}`] : []), ...(payload.value.by ? [`the name ${payload.value.by}`] : [])]);
    const leaves = computed(() => [...(payload.value.log ? [] : ['your result']), ...(payload.value.by ? [] : ['your name']), 'your other games']);
    const what = computed(() => spec.value.day ? when(spec.value.day) : spec.value.title || SETS[spec.value.set].name);
    const line = computed(() => `Lantern Pairs, ${what.value}: ${spec.value.pairs} pairs in ${result.value?.turns} turns\n${(result.value?.log ?? '').replace(/1/g, '●').replace(/0/g, '○')}`);
    const copyText = async () => say(await copy(line.value) === 'copied' ? 'Result copied. It does not show where any card was.' : 'Copying is blocked in this browser.');
    const save = async () => { try { const r = result.value, how = await sendPicture(await picture(drawResult({ log: r.log, turns: r.turns, pairs: r.pairs, time: clock(r.ms), what: what.value })), 'lantern-pairs.png', 'Lantern Pairs'); if (how === 'saved') say('Picture saved.'); } catch { say('The picture could not be made.'); } };
    let watcher; const size = () => { high.value = innerHeight; };
    const hide = () => { if (document.hidden) leave(); };
    onMounted(() => { last = performance.now(); tick = setInterval(pulse, 200); width.value = wrap.value.clientWidth; watcher = new ResizeObserver(([e]) => { width.value = Math.floor(e.contentRect.width); }); watcher.observe(wrap.value); addEventListener('resize', size); addEventListener('pagehide', leave); document.addEventListener('visibilitychange', hide); });
    onBeforeUnmount(() => { down(); clearInterval(tick); watcher.disconnect(); removeEventListener('resize', size); removeEventListener('pagehide', leave); document.removeEventListener('visibilitychange', hide); leave(); });
    return { game, spec, cards, text, wrap, head, focusAt, voice, ms, lay, shown, isUp, isWon, label, press, keys, left, clock, who, running, over, untimed, result, own, title, versus, again, next, sharing, withScore, withName, myName, done, payload, includes, leaves, copyText, save, data, props };
  },
  template: `<section class="table" :aria-label="'Board of '+cards.length+' cards'">
  <div class="status">
    <lantern-string :total="spec.pairs" :lit="game.won.length"/>
    <p class="counts"><span><b>{{game.won.length}}</b> of {{spec.pairs}} pairs</span><span><b>{{game.log.length}}</b> {{game.log.length===1?'turn':'turns'}}</span><span v-if="spec.limit" class="clock" :class="{low:left<15000}"><b>{{clock(left)}}</b> left</span></p>
    <div v-if="spec.players===2" class="players"><p v-for="n in [0,1]" :key="n" :class="{on:game.who===n&&!game.over}"><b>{{who(n)}}</b> <span>{{game.score[n]}} {{game.score[n]===1?'pair':'pairs'}}</span> <em v-if="game.who===n&&!game.over">Your turn</em></p></div>
  </div>
  <div v-if="result" class="result">
    <h2 ref="head" tabindex="-1">{{title}}</h2>
    <p v-if="game.over==='done'"><template v-if="spec.players===1">Time: {{clock(result.ms)}}. </template><template v-if="own&&own.best">Your fewest turns yet on this kind of board. </template><template v-if="own">You usually take about {{own.typical}} here.</template><template v-if="spec.again"> You had seen this board before, so it stays out of your trend.</template></p>
    <p v-if="versus">{{versus}}</p>
    <p v-if="result.log&&spec.players===1&&game.over==='done'" class="trail" role="img" :aria-label="'Your turns in order: '+result.log.split('').map(x=>x==='1'?'match':'miss').join(', ')"><i v-for="(x,i) in result.log" :key="i" :class="{hit:x==='1'}"></i></p>
    <div class="lb-row"><button v-if="game.over==='time'" type="button" class="lb-main" @click="untimed">Finish without the clock</button><button type="button" :class="{'lb-main':game.over!=='time'}" @click="next">{{props.slot==='free'?'Play again':'Play another board'}}</button><button type="button" @click="again">Same board again</button><button type="button" @click="sharing=true">Share this board</button><template v-if="done"><button type="button" @click="copyText">Copy result</button><button type="button" @click="save">Save picture</button></template></div>
  </div>
  <div ref="wrap" class="wrap"><div class="cards" role="group" aria-label="Cards. Arrow keys move, Enter or Space turns a card." :class="{text,names:data.prefs.captions}" :style="{'--c':lay.c,'--w':lay.w+'px','--g':lay.gap+'px'}" :key="spec.seed+spec.set" @keydown="keys">
    <button v-for="(c,i) in cards" :key="i" type="button" class="card" :class="{up:isUp(i),won:isWon(i)}" :tabindex="i===focusAt?0:-1" :aria-label="label(i)" @click="press(i)"><span class="turner"><span class="back" aria-hidden="true"></span><span class="front" aria-hidden="true"><template v-if="shown(i)"><template v-if="c.art"><spirit-art :id="c.art"/><small>{{c.name}}</small></template><span v-else class="words" :class="{long:c.text.length>14,wide:c.text.length<6}">{{c.text}}</span><i v-if="isWon(i)" class="tick"></i></template></span></span></button>
  </div></div>
  <p class="lb-sr" role="status">{{voice}}</p>
  <div v-if="!result" class="under"><p v-if="game.vs">{{versus||game.vs.by+' sent you this board.'}}</p><div class="lb-row dark"><button v-if="running" type="button" @click="over">Start this board over</button><button type="button" @click="sharing=true">Share this board</button></div></div>
  <share-box v-model:open="sharing" title="Share this board" kind="board" :payload="payload" :includes="includes" :leaves-out="leaves" text="Same cards, same places. Want to try this board?">
    <label v-if="done" class="tick-row"><input type="checkbox" v-model="withScore"> Add my result</label>
    <label class="tick-row"><input type="checkbox" v-model="withName"> Add my name</label><label v-if="withName" class="field">Name<input v-model="myName" maxlength="24" autocomplete="off"></label>
  </share-box></section>`,
};

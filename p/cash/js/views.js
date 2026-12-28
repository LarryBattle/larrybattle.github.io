import { ref, computed, watch, nextTick, reactive } from '../../shared/vue.js';
import { MoneyPiece, Thing, Tanpo, Customer, folkName } from './art.js';
import { Pile, MoneyTill, quiet } from './pieces.js';
import { TaskCard } from './task.js';
import { SETS, SET_IDS, piece, money, plainAmount, readMoney, sum, fewest, nearest, describe, noun, defaultOn, ordered } from './money.js';
import { levels, ART, PER_DAY, skillName } from './questions.js';
import { data, store, now, setId, onNow, openShop, reopen, nextPractice, missedList, easyCount, puzzlePayload, shopPayload, randomAmount, newShop, MAX_PRICE, MAX_ITEMS, MAX_BASKET } from './state.js';
import { ShareBox, DataBox, say } from '../../shared/ui.js';
import { burst, reveal } from '../../shared/motion.js';

const levelLine = n => n === 7 ? 'You have passed all six levels. Now try it in a real shop.' : `New level: ${levels(setId())[n - 1].name.toLowerCase()}.`;
const PencilDemo = {
  components: { MoneyTill, Thing, MoneyPiece },
  setup() {
    const set = setId(), on = onNow(), placed = ref([]);
    const pair = set === 'usd' && on.includes('c25') && on.includes('c10') ? ['c25','c10'] : [on[0], on[1] ?? on[0]];
    const price = sum(set, pair), left = computed(() => price - sum(set, placed.value));
    const m = n => money(set, n);
    return { set, on, pair, price, left, m, placed };
  },
  template: `<details class="pencil-demo"><summary>Try buying a pencil · no score</summary>
    <div class="lb-row"><thing art="pencil"/><strong class="price">{{m(price)}}</strong>
      <template v-if="placed.length<=2">
        <span v-for="(id,i) in pair" :key="i" class="coin-slot" aria-hidden="true"><money-piece v-if="placed[i]" :set="set" :id="placed[i]"/></span>
      </template>
      <span v-else>{{placed.length}} pieces on the counter</span>
    </div>
    <p role="status">{{m(price-left)}} paid · {{left>0?m(left)+' left. Tap money below to pay.':left<0?m(-left)+' too much. Tap money on the counter to take it back.':'Exact payment! Take money back to try another way.'}}</p>
    <money-till :set="set" :on="on" :placed="placed"/>
  </details>`,
};
export const TodayView = {
  components: { TaskCard, Tanpo, Customer, PencilDemo },
  setup() {
    openShop(); const t = computed(() => data.today[setId()]), q = computed(() => t.value.list[t.value.at]), end = ref(null);
    async function next() { data.served++; t.value.at++; if (now.levelUp) { say(levelLine(now.levelUp)); now.levelUp = 0; } if (!q.value) { await nextTick(); end.value?.focus({ preventScroll: true }); const e = end.value?.closest('section'); if (e?.getBoundingClientRect().top < 0) reveal(e, 'start'); burst(end.value, { count: 18, colors: ['#c33a2d', '#e0a52f', '#1f6f69'] }); } }
    const what = x => x.type === 'count' ? `Counted ${describe(x.set, x.items)}` : x.type === 'make' ? `Made ${money(x.set, x.target)}` : `Gave ${money(x.set, x.target - x.price)} change`;
    const level = computed(() => levels(setId())[data.level[setId()] - 1]), missed = computed(missedList);
    return { t, q, next, end, what, level, missed, folkName, PER_DAY, data, setId };
  },
  template: `<section aria-labelledby="v"><div class="top"><h2 id="v" tabindex="-1">Today’s customers</h2><ol class="queue" :aria-label="q?'Customer '+(t.at+1)+' of 6':'All 6 served'"><li v-for="(c,i) in t.list" :key="i" :class="{done:i<t.at,now:i===t.at}"><customer :who="c.who" :happy="i<t.at"/></li></ol></div>
    <task-card v-if="q" :q="q" :next="t.at<5?'Next customer':'Close the shop'" @next="next"/>
    <div v-else class="closed"><tanpo mood="yay"/><div class="receipt"><h3 ref="end" tabindex="-1">Everyone is served</h3>
      <ol><li v-for="(c,i) in t.list" :key="i"><span>{{what(c)}}</span><b>{{c.missed?'with help':'first try'}}</b></li></ol>
      <p>Customers now bring: <b>{{level.name.toLowerCase()}}</b> (level {{level.n}} of 6).</p>
      <p v-if="missed.length">{{missed.length===1?'One kind of sale you missed':missed.length+' kinds of sale you missed'}} will come back on another day.</p>
      <p>New customers come tomorrow.</p><div class="lb-row"><a class="btn main" href="#practice">Practice more</a><a class="btn" href="#shop">Buy something</a></div></div></div>
    <pencil-demo :key="setId()"/></section>`,
};

export const PracticeView = {
  components: { TaskCard, MoneyPiece },
  setup() {
    const p = computed(() => data.practice), missed = computed(missedList), easy = computed(easyCount), cur = computed(() => data.level[setId()]);
    if (p.value.q && p.value.q.set !== setId()) { p.value.q = null; p.value.from = 0; }
    const focus = () => nextTick(() => document.querySelector('.task h3, #v')?.focus({ preventScroll: true }));
    const start = n => { data.practice.from = n; nextPractice(); focus(); };
    function next() { nextPractice(); if (now.levelUp) { say(levelLine(now.levelUp)); now.levelUp = 0; } if (!data.practice.q) { say('No missed ones are left to practice here.'); focus(); } }
    function stop() { data.practice.from = 0; data.practice.q = null; focus(); }
    const setLevel = e => { data.level[setId()] = +e.target.value; reopen(); say('New customers will arrive at this level.'); };
    const pics = computed(() => { const on = onNow(), c = on.filter(i => i[0] === 'c'), b = on.filter(i => i[0] === 'b'), k = (l, i) => l[Math.min(i, l.length - 1)] ?? on[0]; return [[k(c, 1), k(c, 1), k(c, 1)], [k(c, 3), k(c, 1), k(c, 1)], [k(c, 3), k(c, 2), k(c, 1), k(c, 0)], [k(b, 0), k(c, 3), k(c, 2)], [k(c, 2), k(c, 2), k(c, 0)], [k(b, 1), k(c, 0)]]; });
    const last = n => data.recent[setId()][n] ?? [];
    return { p, missed, easy, cur, start, next, stop, setLevel, pics, last, LEVELS: computed(() => levels(setId())), skillName, setId, SETS };
  },
  template: `<section aria-labelledby="v"><div class="top"><h2 id="v" tabindex="-1">{{p.q?(p.from===7?'Practice: the ones you missed':'Practice: '+LEVELS[p.from-1].name.toLowerCase()):'Practice'}}</h2><button v-if="p.q" type="button" class="btn" @click="stop">All levels</button></div>
    <task-card v-if="p.q" :q="p.q" next="Next one" @next="next"/>
    <template v-else><ol class="levels"><li v-for="l in LEVELS" :key="l.n" :class="{cur:l.n===cur}"><button type="button" @click="start(l.n)"><span class="num">{{l.n}}</span><span class="txt"><b>{{l.name}}</b><span>{{l.tip}}</span><em v-if="l.n===cur">Your level</em><em v-if="last(l.n).length" class="last">Last {{last(l.n).length}}: {{last(l.n).filter(Boolean).length}} right first try</em></span><span class="pics" aria-hidden="true"><money-piece v-for="(id,i) in pics[l.n-1]" :key="i" :set="setId()" :id="id"/></span></button></li></ol>
      <div class="two"><div class="sign"><h3>Ones you missed</h3><template v-if="missed.length"><ul class="missed"><li v-for="id in missed.slice(0,6)" :key="id"><span>{{skillName(id).how}}</span> <span class="kinds"><span v-for="k in skillName(id).kinds" :key="k.id"><money-piece :set="setId()" :id="k.id"/>{{k.name}}</span></span></li></ul><button type="button" class="btn main" @click="start(7)">Practice these</button><p class="lb-small">They also come back among the daily customers until you get them right on four different days.</p></template><p v-else>Nothing here. If you miss a sale, it waits here until it is easy.</p><p v-if="easy">{{easy}} that you once missed {{easy===1?'is':'are'}} easy now.</p></div>
      <div class="sign"><h3>Set the level</h3><label class="field">Customers arrive at<select :value="cur" @change="setLevel"><option v-for="l in LEVELS" :key="l.n" :value="l.n">{{l.n}}. {{l.name}}</option></select></label><p class="lb-small">The level goes up by itself after 5 right first tries out of 6. It never goes down unless you change it here.</p></div></div></template></section>`,
};

export const ShopView = {
  components: { Thing, MoneyTill, Pile, ShareBox, Tanpo },
  props: { guest: Boolean }, emits: ['keep', 'mine'],
  setup(props) {
    const set = computed(() => props.guest ? data.guest.set : setId()), shop = computed(() => props.guest ? data.guest.shop : data.shop[set.value]);
    const edit = ref(false), share = ref(false), withName = ref(false), run = ref(shop.value.stage === 'paid' ? 1 : 0), note = ref(''), msg = ref(null);
    const m = n => money(set.value, n), find = id => shop.value.items.find(i => i.id === id), on = computed(() => onNow(set.value));
    const total = computed(() => shop.value.basket.reduce((n, id) => n + (find(id)?.p ?? 0), 0)), paid = computed(() => sum(set.value, shop.value.placed)), over = computed(() => paid.value - total.value);
    const back = computed(() => over.value > 0 ? fewest(set.value, on.value, over.value) : []), closest = computed(() => fewest(set.value, on.value, total.value) ? null : nearest(set.value, on.value, total.value));
    const lines = computed(() => shop.value.basket.map((id, i) => ({ ...find(id), i })));
    const focus = sel => nextTick(() => document.querySelector(sel)?.focus({ preventScroll: true }));
    function add(id) { if (shop.value.basket.length >= MAX_BASKET) return say(`The basket holds ${MAX_BASKET} things.`); shop.value.basket.push(id); }
    function stage(s) { quiet(); shop.value.stage = s; note.value = ''; run.value = 0; if (s !== 'paid') shop.value.placed = []; focus('.pay h3, #v'); }
    function pay() {
      if (over.value < 0) { note.value = `That is ${m(paid.value)}. ${m(-over.value)} more to go.`; return; }
      if (!back.value) { note.value = `The till can’t make ${m(over.value)} change with the money that is switched on. Try paying another way.`; return; }
      shop.value.stage = 'paid'; note.value = ''; run.value = 0; nextTick(() => run.value++); focus('.pay h3');
    }
    function done() { shop.value.basket = []; shop.value.placed = []; stage('shelves'); }
    const prices = reactive({}), bad = reactive({}), show = i => prices[i.id] ?? plainAmount(i.p);
    function price(i, text) { prices[i.id] = text; const n = readMoney(text); if (n === null || n < 1 || n > MAX_PRICE) bad[i.id] = `Use a price from ${plainAmount(1)} to ${plainAmount(MAX_PRICE)}, like 1.25.`; else { delete bad[i.id]; i.p = n; } }
    const settle = i => { if (!bad[i.id]) delete prices[i.id]; };
    const name = (i, e) => { const t = e.target.value.trim(); if (t) i.n = t.slice(0, 24); else e.target.value = i.n; };
    function remove(i) { const s = shop.value, at = s.items.indexOf(i), was = { ...i }; s.items.splice(at, 1); s.basket = s.basket.filter(id => id !== i.id); delete bad[i.id]; delete prices[i.id]; say(`${was.n} removed.`, () => s.items.splice(at, 0, was)); focus('.editor .add'); }
    function newItem() { const s = shop.value; s.items.push({ id: Math.max(0, ...s.items.map(i => i.id)) + 1, n: 'New thing', p: 50, a: 'box' }); nextTick(() => { const all = document.querySelectorAll('.editor input.nm'); all[all.length - 1]?.select(); }); }
    function restock() { const old = data.shop[set.value]; data.shop[set.value] = newShop(); say('The first shelves are back.', () => { data.shop[set.value] = old; }); }
    function toggle() { edit.value = !edit.value; if (edit.value) shop.value.stage = 'shelves'; }
    const has = computed(() => { const s = shop.value; return [`${s.items.length} things with prices (${s.items.slice(0, 4).map(i => i.n).join(', ')}${s.items.length > 4 ? '…' : ''})`, SETS[set.value].label, ...(withName.value ? [`the shop name “${s.name}”`] : [])]; });
    const payload = computed(() => shopPayload(set.value, shop.value, withName.value)), out = computed(() => ['Your level and progress', 'Your basket', ...(withName.value ? [] : ['The shop name'])]);
    return { set, shop, edit, share, withName, run, note, msg, m, total, paid, over, back, closest, lines, on, add, stage, pay, done, show, price, settle, bad, name, remove, newItem, restock, toggle, has, payload, out, ART, MAX_ITEMS, describe, SETS, print: () => window.print() };
  },
  template: `<section aria-labelledby="v"><div class="top"><h2 id="v" tabindex="-1">{{shop.name}}</h2><div v-if="!guest&&shop.stage==='shelves'" class="lb-row"><button type="button" :aria-pressed="edit" @click="toggle">{{edit?'Done editing':'Change prices'}}</button><button type="button" @click="share=true">Share price list</button><button type="button" @click="print">Print price list</button></div></div>
    <template v-if="shop.stage==='shelves'">
      <div v-if="edit&&!guest" class="editor sign"><label class="field">Shop name<input v-model.lazy.trim="shop.name" maxlength="30"></label>
        <ul><li v-for="i in shop.items" :key="i.id"><thing :art="i.a"/><label>Name<input class="nm" :value="i.n" maxlength="24" @change="name(i,$event)"></label><label>Price ({{SETS[set].sign}})<input class="pr" :value="show(i)" inputmode="decimal" :aria-invalid="!!bad[i.id]||null" @input="price(i,$event.target.value)" @blur="settle(i)"></label><label>Picture<select v-model="i.a"><option v-for="a in ART" :key="a">{{a}}</option></select></label><button type="button" class="btn" :disabled="shop.items.length<2" :aria-label="'Remove '+i.n" @click="remove(i)">Remove</button><p v-if="bad[i.id]" class="lb-bad" role="alert">{{bad[i.id]}}</p></li></ul>
        <div class="lb-row"><button type="button" class="add lb-main" :disabled="shop.items.length>=MAX_ITEMS" @click="newItem">Add a thing</button><button type="button" @click="restock">Put the first shelves back</button></div></div>
      <template v-else><p class="say">Pick what you want, then pay for it at the counter.</p><ul class="shelf"><li v-for="i in shop.items" :key="i.id"><button type="button" :aria-label="'Put '+i.n+' in the basket, '+m(i.p)" @click="add(i.id)"><thing :art="i.a"/><b class="price">{{m(i.p)}}</b><span>{{i.n}}</span></button></li></ul></template>
      <div v-if="!edit" class="basket sign"><h3>Basket</h3><p v-if="!lines.length">Empty for now.</p><ul v-else><li v-for="l in lines" :key="l.i"><button type="button" :aria-label="'Put back '+l.n" @click="shop.basket.splice(l.i,1)"><thing :art="l.a"/><span>{{l.n}}</span><b>{{m(l.p)}}</b><span aria-hidden="true">×</span></button></li></ul><div v-if="lines.length" class="sum"><span role="status">Total <b>{{m(total)}}</b></span><button type="button" class="big" @click="stage('pay')">Go and pay</button></div></div>
    </template>
    <div v-else class="pay work"><div class="payhead"><tanpo :mood="shop.stage==='paid'?'yay':'hi'"/><div><h3 tabindex="-1">{{shop.stage==='paid'?(over?'Here is your change: '+m(over):'Paid. Thank you!'):'That is '+m(total)+', please'}}</h3><ul class="bill-lines"><li v-for="l in lines" :key="l.i">{{l.n}} <b>{{m(l.p)}}</b></li></ul></div></div>
      <template v-if="shop.stage==='pay'"><p v-if="closest" class="say">You can’t make {{m(total)}} exactly with the money that is switched on. {{closest.above?'Pay '+m(closest.above)+' or more and get change.':''}}</p><money-till :set="set" :on="on" :placed="shop.placed" @change="note=''"><button type="button" class="lb-main" :disabled="!shop.placed.length" @click="pay">Hand it over</button><button type="button" @click="stage('shelves')">Back to the shelves</button></money-till><p class="result try" role="status">{{note}}</p></template>
      <template v-else><p v-if="over" class="say">You paid {{m(paid)}}. Counting up from {{m(total)}} gives {{describe(set,back)}}.</p><p v-else class="say">You paid {{m(paid)}} exactly, with {{describe(set,shop.placed)}}.</p><div class="mat"><pile :set="set" :items="over?back:shop.placed" :start="over?total:0" :up="over>0" :run="run"/></div><div class="lb-row after"><button type="button" class="big" @click="done">Shop again</button><button type="button" @click="run++">Count again</button></div></template></div>
    <div class="print prices" aria-hidden="true"><h2>{{shop.name}}</h2><ul><li v-for="i in shop.items" :key="i.id"><thing :art="i.a"/><span>{{i.n}}</span><b>{{m(i.p)}}</b></li></ul></div>
    <share-box v-if="!guest" v-model:open="share" title="Share this price list" kind="shop" :payload="payload" :includes="has" :leaves-out="out" text="A little shop to practice paying in"><p><label><input type="checkbox" v-model="withName"> Include the shop name</label></p></share-box></section>`,
};

export const TableView = {
  components: { MoneyPiece, MoneyTill, Pile, ShareBox },
  props: { guest: Boolean },
  setup(props) {
    if (!props.guest && data.table.set !== setId()) Object.assign(data.table, { set: setId(), on: defaultOn(setId()).filter(i => i[0] === 'c'), placed: [], amount: 67 });
    const t = computed(() => props.guest ? data.guest.table : data.table), m = n => money(t.value.set, n), run = ref(0), note = ref(''), tone = ref(''), shown = ref(null), share = ref(false), text = ref(plainAmount(t.value.amount)), err = ref('');
    const best = computed(() => t.value.goal === 'make' ? fewest(t.value.set, t.value.on, t.value.amount) : null), near = computed(() => nearest(t.value.set, t.value.on, t.value.amount)), kinds = ids => describe(t.value.set, ids);
    const reset = () => { t.value.placed.splice(0); note.value = tone.value = ''; shown.value = null; run.value = 0; };
    function amount(v) { text.value = v; const n = readMoney(v); if (n === null || n < 1 || n > MAX_PRICE) { err.value = `Use an amount from 0.01 to ${plainAmount(MAX_PRICE)}, like 0.67.`; return; } err.value = ''; if (n !== t.value.amount) { t.value.amount = n; reset(); } }
    function fresh() { let n, k = 0; do n = randomAmount(t.value.set, t.value.on); while (n === t.value.amount && k++ < 9); t.value.amount = n; text.value = plainAmount(n); err.value = ''; reset(); }
    function flip(id) { const l = t.value.on; if (l.includes(id)) { if (l.length === 1) return say('Keep at least one kind of money.'); t.value.on = l.filter(x => x !== id); } else t.value.on = ordered(t.value.set, [...l, id]); reset(); }
    function check() {
      const have = sum(t.value.set, t.value.placed), gap = Math.abs(t.value.amount - have), n = t.value.placed.length; shown.value = null; run.value = 0; tone.value = 'try';
      if (have !== t.value.amount) return note.value = have < t.value.amount ? `You are at ${m(have)}. ${m(gap)} more to go.` : `That is ${m(gap)} too much.`;
      if (n > best.value.length) return note.value = `That makes ${m(have)} with ${noun(t.value.set, t.value.placed)}. It can be done with ${best.value.length}. Can you swap some?`;
      tone.value = 'good'; note.value = `${m(have)} with ${noun(t.value.set, t.value.placed)}. Nobody can do it with fewer.`; burst(document.querySelector('.till .mat'));
    }
    function show() { shown.value = best.value; nextTick(() => run.value++); tone.value = ''; note.value = `${m(t.value.amount)} with the fewest: ${kinds(best.value)}.`; }
    const changed = () => { note.value = ''; if (tone.value) tone.value = ''; };
    const tell = computed(() => near.value.below > 0 ? `The closest you can make: ${m(near.value.below)} or ${m(near.value.above)}.` : `The smallest you can make is ${m(near.value.above)}.`);
    const payload = computed(() => puzzlePayload(t.value)), has = computed(() => [`the amount ${m(t.value.amount)}`, `the money to use (${t.value.on.map(id => piece(t.value.set, id).name).join(', ')})`]);
    return { t, m, run, note, tone, shown, share, text, err, best, tell, amount, fresh, flip, check, show, changed, reset, payload, has, SETS, piece, data };
  },
  template: `<section aria-labelledby="v"><div class="top"><h2 id="v" tabindex="-1">{{t.goal==='make'?'Make '+m(t.amount)+' with the fewest':'Free counting'}}</h2><div class="lb-row" v-if="!guest"><button v-if="t.goal==='make'" type="button" @click="fresh">New amount</button><button v-if="t.goal==='make'" type="button" @click="share=true" :disabled="!best">Share puzzle</button></div></div>
    <div class="bench"><div class="work">
      <div v-if="t.goal==='make'&&!best" class="cannot" role="status"><h3>{{m(t.amount)}} can’t be made</h3><p>No mix of {{t.on.map(id=>piece(t.set,id).many.toLowerCase()).join(', ')}} adds up to {{m(t.amount)}}. {{tell}}</p></div>
      <money-till v-else :set="t.set" :on="t.on" :placed="t.placed" @change="changed"><template v-if="t.goal==='make'"><button type="button" class="lb-main" :disabled="!t.placed.length" @click="check">Check</button><button type="button" @click="show">Show the fewest</button></template></money-till>
      <p class="result" :class="tone" role="status">{{note}}</p><div v-if="shown&&best" class="mat"><pile :set="t.set" :items="shown" :run="run"/></div></div>
    <form v-if="!guest" class="sign setup" @submit.prevent><h3>Set up the counter</h3><fieldset><legend>What to do</legend><label><input type="radio" v-model="t.goal" value="make" @change="reset"> Make an amount</label><label><input type="radio" v-model="t.goal" value="free" @change="reset"> Count freely</label></fieldset>
      <label v-if="t.goal==='make'" class="field">Amount ({{SETS[t.set].sign}})<input :value="text" inputmode="decimal" autocomplete="off" :aria-invalid="!!err||null" @input="amount($event.target.value)"></label><p v-if="err" class="lb-bad" role="alert">{{err}}</p>
      <fieldset><legend>Money to use</legend><div class="chips"><label v-for="p in SETS[t.set].pieces" :key="p.id"><input type="checkbox" :checked="t.on.includes(p.id)" @change="flip(p.id);$event.target.checked=t.on.includes(p.id)"><span>{{p.name}}</span></label></div></fieldset></form></div>
    <share-box v-if="!guest" v-model:open="share" :title="'Share: make '+m(t.amount)" kind="puzzle" :payload="payload" :includes="has" :leaves-out="['Your answer','Your level and progress']" :text="'Can you make '+m(t.amount)+' with the fewest coins?'"/></section>`,
};

const LOOK = {
  c1: 'Copper color, smooth edge.', c5: 'Thick, smooth edge. Bigger than a dime but worth less.', c10: 'The smallest and thinnest. Ridges on the edge.', c25: 'The biggest one you will see often. Ridges on the edge.', c50: 'Very big. Not often used.', c100: 'Gold color. Not often used.',
};
const NOTE = { eur: { c20: 'Seven small notches in the edge.', c100: 'Two colors: gold outside, silver inside.', c200: 'Two colors: silver outside, gold inside.' }, gbp: { c20: 'Seven curved sides.', c50: 'Seven curved sides and larger than the 20p.', c100: 'Twelve sides and two colors.', c200: 'Round, two colors, the biggest coin here.', c5: 'The smallest and lightest.' } };
export const CoinsView = {
  components: { MoneyPiece },
  setup() {
    const set = computed(setId), pieces = computed(() => SETS[set.value].pieces), back = ref({}), all = ref(false), copies = ref(8), face = ref('front'), pickd = ref(pieces.value.filter(p => p.on && p.kind === 'coin').map(p => p.id)); watch(set, () => { back.value = {}; pickd.value = pieces.value.filter(p => p.on && p.kind === 'coin').map(p => p.id); });
    const look = p => set.value === 'usd' ? LOOK[p.id] : NOTE[set.value][p.id] ?? { copper: 'Copper color.', silver: 'Silver color.', gold: 'Gold color.' }[p.metal];
    const sheet = computed(() => pieces.value.filter(p => pickd.value.includes(p.id)).map(p => ({ ...p, list: Array.from({ length: Math.min(40, Math.max(1, Math.round(copies.value) || 1)) }, (_, i) => face.value === 'both' ? i % 2 === 1 : face.value === 'back') })));
    const small = computed(() => pieces.value.filter(p => p.kind === 'coin').map(p => p).sort((a, b) => a.mm - b.mm));
    return { set, pieces, back, all, copies, face, pickd, look, sheet, small, money, SETS, print: () => window.print() };
  },
  template: `<section aria-labelledby="v"><div class="top"><h2 id="v" tabindex="-1">{{SETS[set].label}}</h2><button type="button" class="btn" :aria-pressed="all" @click="all=!all;back={}">{{all?'Show the fronts':'Show the backs'}}</button></div>
    <div class="lineup sign"><h3>Smallest to biggest</h3><ul><li v-for="p in small" :key="p.id"><money-piece :set="set" :id="p.id" :back="all"/><span>{{p.name}}</span></li></ul></div>
    <ul class="guide"><li v-for="p in pieces" :key="p.id"><button type="button" :aria-label="'Turn over the '+p.name+'. Showing the '+(!!back[p.id]!==all?'back':'front')" @click="back[p.id]=!back[p.id]"><money-piece :set="set" :id="p.id" :back="!!back[p.id]!==all"/></button><div><b>{{p.name}}</b> <span v-if="p.name!==money(set,p.v)" class="worth">{{money(set,p.v)}}</span><p v-if="p.kind==='coin'">{{look(p)}} {{p.mm}} mm across.</p><p v-else>Real ones are {{p.w}} by {{p.h}} mm.</p></div></li></ul>
    <p class="lb-small">The pictures are our own and don’t copy real money. Coin sizes are correct compared with each other. Bills are drawn smaller, and none of this can be spent.</p>
    <form class="sign printer" @submit.prevent="print"><h3>Print coins to cut out</h3><fieldset><legend>Which</legend><div class="chips"><label v-for="p in pieces" :key="p.id"><input type="checkbox" v-model="pickd" :value="p.id"><span>{{p.name}}</span></label></div></fieldset><div class="lb-row"><label class="field">How many of each<input type="number" v-model.number="copies" min="1" max="40"></label><label class="field">Side<select v-model="face"><option value="front">Fronts</option><option value="back">Backs</option><option value="both">Some of each</option></select></label><button class="lb-main" :disabled="!pickd.length">Print the sheet</button></div><p class="lb-small">Coins print at their real size if the print window is set to 100% scale.</p></form>
    <div class="print sheet" aria-hidden="true"><p>Penny Lane Shop play money. Cut around each piece.</p><div v-for="p in sheet" :key="p.id" class="row"><h3>{{p.name}}, {{money(set,p.v)}}</h3><money-piece v-for="(b,i) in p.list" :key="i" :set="set" :id="p.id" :back="b"/></div></div></section>`,
};

export const SettingsView = {
  components: { DataBox },
  setup() {
    const set = computed(() => data.settings), pieces = computed(() => SETS[set.value.set].pieces), one = ref('');
    const change = e => { set.value.set = e.target.value; data.practice.q = null; data.practice.from = 0; openShop(); };
    function flip(id) { const s = set.value, l = s.on[s.set]; one.value = ''; if (l.includes(id)) { if (l.length === 1) { one.value = 'Keep at least one kind of money switched on.'; return; } s.on[s.set] = l.filter(x => x !== id); } else s.on[s.set] = ordered(s.set, [...l, id]); reopen(); }
    return { s: set, pieces, one, change, flip, SETS, SET_IDS, store };
  },
  template: `<section aria-labelledby="v"><div class="top"><h2 id="v" tabindex="-1">Settings</h2></div><div class="two">
    <div class="sign"><h3>Money</h3><label class="field">Kind of money<select :value="s.set" @change="change"><option v-for="k in SET_IDS" :key="k" :value="k">{{SETS[k].label}}</option></select></label><fieldset><legend>Money in the till</legend><div class="chips"><label v-for="p in pieces" :key="p.id"><input type="checkbox" :checked="s.on[s.set].includes(p.id)" @change="flip(p.id);$event.target.checked=s.on[s.set].includes(p.id)"><span>{{p.name}}</span></label></div></fieldset><p v-if="one" class="lb-bad" role="alert">{{one}}</p><p class="lb-small">Customers only use what is switched on.</p></div>
    <div class="sign"><h3>Help while counting</h3><div class="ticks"><label><input type="checkbox" v-model="s.labels"> Show values on the money</label><label><input type="checkbox" v-model="s.running"> Show the running total while paying</label><label><input type="checkbox" v-model="s.typed"> Type the total instead of choosing it</label><label><input type="checkbox" v-model="s.voice"> Count aloud</label></div><voice-picker/></div>
    <div class="sign wide"><h3>Your data</h3><data-box :store="store"/></div></div></section>`,
};

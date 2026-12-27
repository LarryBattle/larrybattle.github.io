// Progress, and making an order for someone else.
import { computed, reactive, ref } from '../../../shared/vue.js';
import { data, store } from '../state.js';
import { TOPICS, topicState, skillState, STATE } from '../skills.js';
import { ticket, fromText } from '../orders.js';
import { DataBox, ShareBox, say } from '../../../shared/ui.js';
import { fmt } from '../../../shared/dates.js';
import { Rich, FracField } from '../parts/bits.js';
export const Progress = {
  components: { DataBox, Rich },
  setup: () => ({ TOPICS, STATE, data, store, fmt, state: t => topicState(data.cards, t), sk: skillState, box: id => Math.min(4, data.cards[id]?.box ?? 0), done: computed(() => TOPICS.every(t => topicState(data.cards, t) === 'solid')) }),
  template: `<div class="view"><h2 class="view-h" tabindex="-1">Progress</h2><p class="lead">{{data.finished}} {{data.finished===1?'order':'orders'}} served so far. A skill turns solid after right answers on at least four separate days. Days off cost nothing.</p><p v-if="done" class="after">Every topic is solid. This bakery has nothing left to teach, so you can move on.</p>
    <ul class="topics"><li v-for="t in TOPICS" :key="t.id" :data-s="state(t)"><header><h3>{{t.name}}</h3><span class="state" :data-s="state(t)">{{STATE[state(t)]}}</span></header><ul><li v-for="s in t.skills" :key="s[0]"><span>{{s[1]}}</span><span class="pips" role="img" :aria-label="STATE[sk(data.cards[s[0]])]+', '+box(s[0])+' of 4'"><i v-for="n in 4" :key="n" :class="{on:n<=box(s[0])}"></i></span><span v-if="data.cards[s[0]]?.seen" class="soft">{{STATE[sk(data.cards[s[0]])]}}. {{data.cards[s[0]].right}} of {{data.cards[s[0]].seen}} right<template v-if="data.cards[s[0]].due">, next check {{fmt(data.cards[s[0]].due)}}</template></span><span v-else class="soft">Not started</span></li></ul><p v-if="state(t)==='solid'">This topic is complete.</p><div class="lb-row"><a class="btn" :href="'#practice/'+t.id">Practice<span class="lb-sr"> {{t.name}}</span></a><a class="link" :href="'#learn/'+t.id">Lesson<span class="lb-sr">: {{t.name}}</span></a></div></li></ul>
    <h3>Your saved data</h3><data-box :store="store"/></div>`,
};
const KINDS = [['build', 'Build an amount', ''], ['name', 'Name a picture', ''], ['compare', 'Which is more?', ''], ['add', 'Add two amounts', ''], ['sub', 'Take one from another', ''], ['mixed', 'Change to a mixed number', ''], ['top', 'Change to one fraction', '']];
const START = { build: ['1 5/8'], name: ['5/6'], compare: ['2/3', '3/5'], add: ['1/2', '1/3'], sub: ['3/4', '1/3'], mixed: ['7/3'], top: ['2 1/4'] };
export const MakeOrder = {
  components: { Rich, FracField, ShareBox },
  setup() {
    const f = reactive({ kind: 'build', a: '1 5/8', b: '', shape: 'bar', error: '' }), d = computed(() => data.draft), open = ref(false), two = computed(() => ['compare', 'add', 'sub'].includes(f.kind));
    const change = () => { f.a = START[f.kind][0]; f.b = START[f.kind][1] ?? ''; f.error = ''; };
    function add() {
      const type = { add: 'sum', sub: 'sum', mixed: 'convert', top: 'convert' }[f.kind] ?? f.kind, r = fromText(type, f.a, f.b, { shape: ['build', 'name'].includes(f.kind) ? f.shape : 'bar', ...(type === 'sum' ? { op: f.kind === 'add' ? '+' : '-' } : {}), ...(type === 'convert' ? { to: f.kind } : {}) });
      if (r.error) { f.error = r.error; return; } f.error = ''; if (d.value.orders.length > 5) { f.error = 'Six orders is the most one link can hold.'; return; } d.value.orders.push({ ...r.order, who: d.value.orders.length % 10 }); say('Order added.');
    }
    const drop = i => { const [x] = d.value.orders.splice(i, 1); say('Order removed.', () => d.value.orders.splice(i, 0, x)); };
    const payload = computed(() => ({ v: 1, title: d.value.title.trim(), ...(d.value.sign && d.value.by.trim() ? { by: d.value.by.trim() } : {}), topic: d.value.topic, orders: d.value.orders.map(({ skill, ...o }) => o) }));
    return { KINDS, TOPICS, f, d, two, change, add, drop, open, payload, ticket, includes: computed(() => [d.value.orders.length === 1 ? '1 order' : `${d.value.orders.length} orders`, d.value.title.trim() && 'the title', d.value.topic && 'a lesson to start with', payload.value.by && `the name “${payload.value.by}”`].filter(Boolean)) };
  },
  template: `<div class="view make"><h2 class="view-h" tabindex="-1">Make an order for someone</h2><p class="lead">Set a puzzle for a friend or a warm-up for a class. The link opens straight at the counter.</p>
    <div class="make-grid"><form class="card" @submit.prevent="add"><h3>Add an order</h3><label class="plain">What should they do?<select v-model="f.kind" @change="change"><option v-for="k in KINDS" :key="k[0]" :value="k[0]">{{k[1]}}</option></select></label>
      <label v-if="['build','name'].includes(f.kind)" class="plain">With<select v-model="f.shape"><option value="bar">Chocolate bars</option><option value="round">Berry tarts</option></select></label>
      <frac-field v-model="f.a" :label="two?'First amount':'Amount'" :bad="!!f.error" describedby="make-err" @enter="add"/><frac-field v-if="two" v-model="f.b" label="Second amount" :bad="!!f.error" describedby="make-err" @enter="add"/><p id="make-err" class="lb-bad" role="alert">{{f.error}}</p><button class="btn" type="submit">Add this order</button></form>
    <section class="card"><h3>In this set</h3><p v-if="!d.orders.length" class="soft">No orders yet.</p><ol class="tickets"><li v-for="(o,i) in d.orders" :key="i"><rich :t="ticket(o).title"/><button type="button" class="link" :aria-label="'Remove order '+(i+1)" @click="drop(i)">Remove</button></li></ol>
      <label class="plain">Title (optional)<input v-model="d.title" type="text" maxlength="80"></label><label class="plain">Start with a lesson (optional)<select v-model="d.topic"><option value="">No lesson</option><option v-for="t in TOPICS" :key="t.id" :value="t.id">{{t.name}}</option></select></label>
      <button type="button" class="go" :disabled="!d.orders.length&&!d.topic" @click="open=true">Get the link</button></section></div>
    <share-box v-model:open="open" title="Share this set" kind="order" :payload="payload" :includes="includes" :leaves-out="['your progress','your own orders']" text="Can you serve this order?"><label class="check"><input v-model="d.sign" type="checkbox"> Add a name so they know who sent it</label><label v-if="d.sign" class="plain">Name to show<input v-model="d.by" type="text" maxlength="30" autocomplete="off"></label></share-box></div>`,
};

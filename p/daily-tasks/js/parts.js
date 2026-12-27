// Small pieces used on several screens.
import { useHome } from './home.js';
import { presetsFor } from './presets.js';
import { tasks, isOpen, open, doneCount, logFor, stars } from './store.js';
const { ref, computed } = Vue;
export const PIECES = {
  // One block per step. Fills as steps are done; striped means skipped; the next one pulses.
  'step-bar': {
    template: `<div class="stepbar" role="progressbar" aria-label="Steps done" :aria-valuenow="doneCount" aria-valuemin="0" :aria-valuemax="tasks.length"><i v-for="t in ordered" :key="t.id" :class="{on:!isOpen(t),off:logFor().s[t.id],now:open[0]===t}"></i></div>`,
    setup: () => ({ ordered: computed(() => [...tasks.value.filter(t => !isOpen(t)), ...open.value]) }),
  },
  'star-count': { template: `<button class="stars" :aria-label="stars+' stars. See treats'" @click="S.doneTab='treats';S.tab='done'"><span class="ic" v-html="icon('star')"></span><b class="num">{{stars}}</b></button>` },
  // The choices under every home screen: which part of the day, one thing only, and how steps are shown.
  'home-more': {
    template: `<div class="gap"><button v-if="next" @click="S.tab='focus'">Too much? Just one thing</button>
      <div class="glance" role="group" aria-label="Part of the day"><button v-for="p in parts" :key="p.id" :aria-pressed="S.part===p.id" @click="setPart(p.id)"><b>{{PARTS[p.id]}}</b><span class="track"><i :style="{width:p.all?p.done/p.all*100+'%':0}"></i></span><span class="num">{{p.done}}/{{p.all}}</span></button></div>
      <p v-if="treat" class="mute">{{stars>=treat.cost?'You have enough stars for “'+treat.name+'”.':(treat.cost-stars)+' more stars for “'+treat.name+'”.'}}</p>
      <button v-if="next" @click="S.tab='do'">Do it as: {{view[D.aud].name}}</button></div>`,
    setup: useHome,
  },
  // Ready-made routines as cards. Emits pick with { name, steps, min }.
  'preset-cards': {
    props: { person: String, part: String, chosen: String }, emits: ['pick'],
    template: `<div class="presets"><button v-for="r in list" :key="r.name" :aria-pressed="chosen===undefined?null:chosen===r.name" @click="$emit('pick',r)"><b>{{r.name}}</b><span class="num">{{r.steps.length}} steps, {{r.min>=120?Math.floor(r.min/60)+' h '+(r.min%60?r.min%60+' min':''):r.min+' min'}}</span><span class="pics"><i v-for="s in r.steps.slice(0,8)" class="ic" v-html="icon(s.icon)"></i></span><small v-if="chosen===r.name">{{r.steps.map(s=>s.name).join(', ')}}</small></button></div>`,
    setup: props => ({ list: computed(() => presetsFor(props.person, props.part)) }),
  },
  // Shows the first few of a long list. Use: <few :items="open" v-slot="{items}">…</few>
  few: {
    props: { items: Array, n: { type: Number, default: 3 } },
    template: `<slot :items="all?items:items.slice(0,n)"></slot><button v-if="items.length>n" class="txt" @click="all=!all">{{all?'Show less':'Show all '+items.length}}</button>`,
    setup: () => ({ all: ref(false) }),
  },
};

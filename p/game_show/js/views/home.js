import { computed } from '../../../shared/vue.js';
import { D, go, playLevel } from '../state.js';
import { LEVELS, TOPICS, pool, BANK } from '../logic/bank.js';
import { say } from '../../../shared/ui.js';
export const HomeView = {
  setup() {
    const p = D.prefs, list = computed(() => pool(p.level, p.topics)), seen = computed(() => list.value.filter(q => D.seen[q.id]).length), size = computed(() => Math.min(p.len, list.value.length));
    return { D, p, LEVELS, TOPICS, go, list, seen, size, total: BANK.length, play: () => playLevel(),
      toggle(t) { p.topics = p.topics.includes(t) ? p.topics.filter(x => x !== t) : [...p.topics, t]; },
      fresh() { const old = { ...D.seen }; list.value.forEach(q => delete D.seen[q.id]); say('Those questions count as new again.', () => Object.assign(D.seen, old)); } };
  },
  template: `<div class="home"><nav class="lb-row" style="grid-column:1/-1;margin-bottom:1rem" aria-label="Choose a game"><button type="button" class="btn main" @click="$refs.solo.focus()">Play by myself</button><a class="btn" href="#host">Host teams</a><a class="btn" href="#packs">Write questions</a></nav>
<section class="hero" aria-labelledby="hero"><div class="speech"><h2 id="hero" data-focus tabindex="-1">Answer questions. Win something silly.</h2><p>I am Baron Bling. My prizes are small, and so is my patience.</p></div><baron-bling/></section>
<form ref="solo" tabindex="-1" class="card start" @submit.prevent="play"><p v-if="D.solo&&!D.solo.done" class="carry"><span>You have a game going: question {{D.solo.i+1}} of {{D.solo.qs.length}}.</span><button type="button" class="btn small" @click="go('play')">Carry on</button></p>
<fieldset><legend>Who is playing?</legend><div class="seg"><label v-for="(l,k) in LEVELS" :key="k"><input type="radio" name="level" :value="k" v-model="p.level"><span><b>{{l.name}}</b><small>{{l.note}}</small></span></label></div></fieldset>
<button type="submit" class="btn big">Play {{size}} questions</button>
<fieldset><legend>Topics <small>{{p.topics.length?'':'all of them, or pick some'}}</small></legend><div class="chips"><label v-for="(name,k) in TOPICS" :key="k"><input type="checkbox" :checked="p.topics.includes(k)" @change="toggle(k)"><span>{{name}}</span></label></div></fieldset>
<fieldset><legend>How many questions?</legend><div class="chips"><label v-for="n in [5,10,20]" :key="n"><input type="radio" name="len" :value="n" v-model="p.len"><span>{{n}}</span></label></div></fieldset>
<p class="fine">You have seen {{seen}} of these {{list.length}} questions. New ones come first. <button v-if="seen" type="button" class="link" @click="fresh">Count them all as new</button></p></form>
<section class="doors" aria-label="More ways to play"><a href="#host" class="door host"><b>Host a game night</b><span>Teams, buzzers and a big-screen view. Pick questions, name two teams, start.</span></a><a href="#packs" class="door packs"><b>Make your own pack</b><span>Type questions or paste them from a spreadsheet, then play or share them.</span></a></section></div>` };

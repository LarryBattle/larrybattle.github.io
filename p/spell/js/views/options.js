import { computed } from '../../../shared/vue.js';
import { store, d, voice, tell } from '../state.js';
import { DataBox } from '../../../shared/ui.js';
export const OptionsView = {
  components: { DataBox },
  setup: () => ({ store, d, voice, test: () => tell('Weather. The weather is sunny today. Weather.'), uri: computed({ get: () => voice.all.some(v => v.voiceURI === d.settings.voice) ? d.settings.voice : '', set: v => { d.settings.voice = v; } }) }),
  template: `<div class="spread"><section class="leaf"><h2 tabindex="-1" data-focus>Options</h2>
<h3>Voice</h3><p v-if="voice.state==='no'">This device has no English reading voice. You can often add one in its language or accessibility settings. Until then, words are shown, covered, then written.</p>
<template v-if="voice.all.length"><label class="field">Reading voice<select v-model="uri"><option value="">Pick for me</option><option v-for="v in voice.all" :value="v.voiceURI">{{v.name}} ({{v.lang}})</option></select></label></template>
<label class="field">Speed<input type="range" min="0.5" max="1.2" step="0.05" v-model.number="d.settings.rate" :aria-valuetext="Math.round(d.settings.rate*100)+' percent'"></label>
<div class="lb-row"><button type="button" :disabled="voice.state==='no'" @click="test">Test the voice</button></div><p v-if="voice.problem" class="lb-bad" role="alert">The voice did not play. Check the volume or choose another voice.</p>
<label class="check"><input type="checkbox" v-model="d.settings.sentence"> Read a sentence with each word</label><p class="lb-small">Words that sound the same, like “their” and “there”, always get a sentence.</p>
<h3>How to practice</h3><fieldset class="opts"><legend>Start each word by</legend><label><input type="radio" value="hear" v-model="d.settings.method"> Hearing it</label><label><input type="radio" value="look" v-model="d.settings.method"> Looking at it, then covering it</label></fieldset>
<fieldset class="opts"><legend>Answer by</legend><label><input type="radio" :value="false" v-model="d.settings.pen"> Typing</label><label><input type="radio" :value="true" v-model="d.settings.pen"> Writing by hand</label></fieldset></section>
<section class="leaf"><h2>Letters</h2><p class="sample" aria-hidden="true">because</p>
<fieldset class="opts row"><legend>Size</legend><label v-for="(n,i) in ['Normal','Large','Largest']"><input type="radio" :value="i" v-model="d.settings.size"> {{n}}</label></fieldset>
<fieldset class="opts row"><legend>Space between letters</legend><label v-for="(n,i) in ['Normal','Wide','Widest']"><input type="radio" :value="i" v-model="d.settings.space"> {{n}}</label></fieldset>
<fieldset class="opts"><legend>Letter shapes</legend><label><input type="radio" value="andika" v-model="d.settings.font"> Andika, a font made for new readers</label><label><input type="radio" value="device" v-model="d.settings.font"> This device’s own font</label><label><input type="radio" value="mono" v-model="d.settings.font"> Evenly spaced letters</label></fieldset>
<h2>Your data</h2><data-box :store="store"></data-box></section></div>`,
};

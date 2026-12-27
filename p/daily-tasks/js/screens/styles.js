// Style: try the seven looks, or let the app walk you through them and narrow it down.
import { D, S, toast, setStyle, startTour } from '../store.js';
import { STYLES } from '../styles/index.js';
const { computed } = Vue;
export default {
  template: `
<div class="pad gap"><h1>{{results?'How they did':'Find your style'}}</h1>
  <template v-if="results"><p>{{liked.length===0?'None made the cut. Try again, or pick the closest one below.':liked.length===1?'One clear winner.':'You liked '+liked.length+'. Go again with just those to narrow it down.'}}</p>
    <button v-if="liked.length>1" class="go xl" @click="startTour(liked.map(s=>s.id))">Compare those {{liked.length}} again</button><button v-else-if="liked.length" class="go xl" @click="use(liked[0])">Use {{liked[0].name}}</button><button v-else class="go xl" @click="startTour()">Start again</button></template>
  <template v-else><p>Each one is a different app: new layout, new way to tick things off. Your steps and stars stay the same.</p><button class="go xl" @click="startTour()">Help me choose</button></template>
  <ul class="looks"><li v-for="s in STYLES" :key="s.id"><button :aria-pressed="D.style[D.aud]===s.id" :style="{background:s.sample.bg,color:s.sample.ink,fontFamily:s.sample.font+',sans-serif'}" @click="use(s)"><b>{{s.name}}</b><span>{{s.feel}}</span><i :style="{background:s.sample.accent}"></i><em v-if="results&&D.tour.votes[s.id]">{{D.tour.votes[s.id]==='yes'?'Liked':'Passed'}}</em><em v-else-if="D.style[D.aud]===s.id">Using now</em></button></li></ul>
</div>`,
  setup() {
    const results = computed(() => D.tour?.over), liked = computed(() => STYLES.filter(s => D.tour?.votes[s.id] === 'yes'));
    return { STYLES, results, liked, use(s) { setStyle(s.id); D.tour = null; S.tab = 'today'; toast('Now using ' + s.name); } };
  },
};

import { ref, computed, watch } from '../../../shared/vue.js';
import { data, today, place, begin } from '../state.js';
import { GRADES, ofGrade, byId } from '../logic/skills.js';
import { practice, buildMix, status, LEVELS, newSeed, buildSet } from '../logic/sets.js';
import { MText } from '../parts.js';
export default {
  components: { MText },
  setup() {
    const grade = ref(+place.value.arg || data.grade || 1); watch(place, p => { if (p.view === 'skills' && p.arg) grade.value = +p.arg; });
    const list = computed(() => ofGrade(grade.value));
    return {
      grade, GRADES, list, data, status: id => status(data.progress, id), LEVELS,
      drill: id => begin({ title: byId[id].name, refs: practice(id, data.settings.n, data.progress, today.value), grade: grade.value }),
      all() { begin({ title: `Grade ${grade.value} practice`, grade: grade.value, refs: buildSet({ skills: list.value.map(s => s.id), n: data.settings.n, seed: newSeed() }) }); },
    };
  },
  template: `<section class="view"><h2 data-head tabindex="-1">Grade {{grade}} practice</h2><div class="bar"><fieldset class="grade-row"><legend>Grade</legend><label v-for="g in GRADES" :key="g"><input type="radio" name="skill-grade" :value="g" v-model="grade"><span>{{g}}</span></label></fieldset><button type="button" class="btn main" @click="all">Practice a mix of these</button><a class="btn" href="#make">Make, share or print a set</a></div>
<p>Each skill hangs on its own plaque. It turns red when the skill is solid.</p>
<div class="plaques"><button v-for="s in list" :key="s.id" type="button" class="plaque" :data-s="status(s.id)" @click="drill(s.id)"><b>{{s.name}}</b><span class="eg"><m-text :t="s.eg"/></span><em>{{LEVELS[status(s.id)]}}</em></button></div>
<h3>Taught in their own apps</h3><ul class="doors"><li v-if="grade<4"><a href="../clock/#practice"><b>Clocktower Station</b><span>Telling time and reading dates</span></a></li><li v-if="grade<4"><a href="../cash/"><b>Penny Lane Shop</b><span>Coins, notes and change</span></a></li><li v-if="grade>2"><a href="../fractions2/"><b>Charlie’s Fraction Bakery</b><span>Fractions you can cut and share</span></a></li><li v-if="grade<4"><a href="../spell/#sounds"><b>Spellbound</b><span>Letters, sounds and spelling</span></a></li></ul></section>`,
};

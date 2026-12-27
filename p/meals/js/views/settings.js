import { computed } from '../../../shared/vue.js';
import { store, data, find, dislike } from '../state.js';
import { FOODS } from '../foods.js';
import { DataBox } from '../../../shared/ui.js';
export const SettingsView = {
  components: { DataBox }, setup: () => ({ store, data, dislike, FOODS, no: computed(() => data.no.map(id => ({ id, name: find(id)?.name ?? 'A deleted recipe' }))), home: computed(() => Object.keys(data.home).map(k => ({ k, name: k.replace(/^x:/, '') }))),
    fix(k, max) { const v = Math.round(+data.set[k] || 0); data.set[k] = v > 0 ? Math.min(max, v) : 0; } }),
  template: `<div class="settings"><h2 tabindex="-1">Settings</h2><div class="pair"><section class="card form"><h3>Amounts and numbers</h3><label class="field">Units <select v-model="data.set.units"><option value="us">Cups, ounces and pounds</option><option value="metric">Grams and milliliters</option></select></label>
      <label class="tick"><input type="checkbox" v-model="data.set.est"> Show calorie and protein estimates</label>
      <template v-if="data.set.est"><p class="lb-small">If you follow an eating plan for training or on advice, you can set a daily aim. New plans will lean toward it. Leave these empty if not. They stay on this device and are never put in a link.</p><div class="two"><label class="field">Calories a day <input type="number" min="0" max="8000" step="50" :value="data.set.aimKcal||''" @change="data.set.aimKcal=$event.target.value;fix('aimKcal',8000)"></label><label class="field">Protein a day, grams <input type="number" min="0" max="400" step="5" :value="data.set.aimP||''" @change="data.set.aimP=$event.target.value;fix('aimP',400)"></label></div></template>
      <p><a class="btn" href="#setup">Change food limits, people and meals</a></p></section>
    <section class="card"><h3>Not suggested</h3><p v-if="!no.length">Nothing here. Use “Do not suggest” on a recipe to add it.</p><ul class="list"><li v-for="x in no" :key="x.id"><span class="item">{{x.name}}</span><button type="button" class="have" @click="dislike(x.id)" :aria-label="'Suggest '+x.name+' again'">Suggest again</button></li></ul>
      <h3>Always at home</h3><p v-if="!home.length">Nothing here. Press “Have it” on the shopping list to add something.</p><ul class="list"><li v-for="x in home" :key="x.k"><span class="item">{{x.name}}</span><button type="button" class="have" @click="delete data.home[x.k]" :aria-label="'Remove '+x.name">Remove</button></li></ul></section>
    <section class="card"><h3>Your data</h3><data-box :store="store"/></section></div></div>`,
};

import { ref } from '../../../shared/vue.js';
import * as S from '../state.js';
import { RULE, RULE_LIMITS, cleanRule } from '../logic/suggest.js';
import { csv } from '../logic/history.js';
import { saveFile } from '../../../shared/files.js';
import { fmt, isDay } from '../../../shared/dates.js';
import { DataBox } from '../../../shared/ui.js';
export const SettingsView = {
  components: { DataBox },
  setup() {
    const s = () => S.data.settings, keep = ref(''), rule = (k, e) => { S.data.settings.rule = cleanRule({ ...s().rule, [k]: e.target.value.replace(',', '.') }); S.save(); e.target.value = s().rule[k]; };
    const persist = async () => { try { keep.value = await navigator.storage.persist() ? 'The browser agreed to keep it.' : 'The browser did not promise. Exporting now and then is the safe choice.'; } catch { keep.value = 'This browser has no such setting. Exporting now and then is the safe choice.'; } };
    return { S, data: S.data, store: S.dataStore, RULE_LIMITS, rule, keep, persist, fmt, isDay, save: S.save, reset: () => { S.data.settings.rule = { ...RULE }; S.save(); }, toCsv: () => saveFile(`weights-${S.todayDay.value}.csv`, csv(S.history.value), 'text/csv') };
  },
  template: `<div class="settings"><header class="day-head"><h2 tabindex="-1" data-focus>Settings</h2></header>
<fieldset><legend>Units</legend><div class="pair"><label class="check"><input v-model="data.settings.unit" type="radio" value="lb" @change="save"> Pounds (lb)</label><label class="check"><input v-model="data.settings.unit" type="radio" value="kg" @change="save"> Kilograms (kg)</label></div><p class="hint">Every set keeps the unit it was lifted in. This changes what you see and what new sets use.</p></fieldset>
<fieldset class="rule"><legend>How the next weight is worked out</legend>
<p>When every planned set reaches the top of the rep range, add <label><span class="lb-sr">Step in pounds</span><input :value="data.settings.rule.stepLb" inputmode="decimal" @change="rule('stepLb',$event)"> lb</label> or <label><span class="lb-sr">Step in kilograms</span><input :value="data.settings.rule.stepKg" inputmode="decimal" @change="rule('stepKg',$event)"> kg</label>. Each exercise can use half or double this.</p>
<p>When every set is inside the range, keep the weight and aim for one more rep.</p>
<p>When a set falls below the range, repeat the weight. After <label><span class="lb-sr">Times below the range before going lighter</span><input :value="data.settings.rule.misses" inputmode="numeric" @change="rule('misses',$event)"> in a row</label>, go <label><span class="lb-sr">Percent lighter after misses</span><input :value="data.settings.rule.lighter" inputmode="decimal" @change="rule('lighter',$event)">%</label> lighter.</p>
<p>After <label><span class="lb-sr">Days away that count as a break</span><input :value="data.settings.rule.breakDays" inputmode="numeric" @change="rule('breakDays',$event)"> days</label> away from an exercise, start <label><span class="lb-sr">Percent lighter after a break</span><input :value="data.settings.rule.breakLighter" inputmode="decimal" @change="rule('breakLighter',$event)">%</label> lighter.</p>
<p>With no added weight, reps go up or down instead.</p><p class="hint">This is arithmetic on your last sets, not coaching or medical advice. It can’t see pain, sleep or form. You decide.</p><button type="button" class="btn" @click="reset">Use the standard rule</button></fieldset>
<fieldset><legend>Rest timer</legend><label class="check"><input v-model="data.settings.rest.auto" type="checkbox" @change="save"> Start when a set is ticked</label><label class="check"><input v-model="data.settings.rest.sound" type="checkbox" @change="save"> Sound at the end</label><label class="check"><input v-model="data.settings.rest.buzz" type="checkbox" @change="save"> Vibrate, where the phone allows it</label><p class="hint">A locked phone may stay quiet, but the time is always right when you look.</p></fieldset>
<section id="data" class="panel"><h3>Your data</h3><data-box :store="store"/><p class="hint">The file holds all workouts, the program, settings and any workout in progress. Importing replaces what is here, and Undo puts it back. {{isDay(data.exportedAt)?'Last export: '+fmt(data.exportedAt,{month:'long',day:'numeric',year:'numeric'})+'.':''}}</p><div class="tools"><button type="button" @click="toCsv">Save history as CSV</button><button type="button" @click="persist">Ask the browser to keep this data</button></div><p role="status">{{keep}}</p><p class="hint">Some browsers clear data for sites you have not opened for a while.</p></section></div>`,
};

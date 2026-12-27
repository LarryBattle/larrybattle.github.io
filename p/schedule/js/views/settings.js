import { DataBox } from '../../../shared/ui.js';
import { D, store } from '../state.js';
import { DAY_NAMES } from '../logic/rules.js';
export const SettingsView = {
  components: { DataBox }, setup: () => ({ D, store, DAY_NAMES }),
  template: `<div class="page"><h2 tabindex="-1">Settings</h2><section class="card setg">
    <label class="field">Week starts on<select v-model="D.settings.first"><option :value="0">Sunday</option><option :value="1">Monday</option><option :value="6">Saturday</option></select></label>
    <label class="field">Weekly review on<select v-model="D.settings.reviewDay"><option v-for="(n,i) in DAY_NAMES" :key="i" :value="i">{{n}}</option></select></label>
    <label class="field">Colors<select v-model="D.settings.theme"><option value="auto">Match my device</option><option value="light">Light</option><option value="dark">Dark</option></select></label>
    <label class="field">Seasons in the picture<select v-model="D.settings.south"><option :value="false">Northern half of the world</option><option :value="true">Southern half of the world</option></select></label></section>
    <section class="card"><h3>Your data</h3><data-box :store="store"/><p class="lb-small">A backup includes your dates, tasks, answers, templates and any custom JavaScript. After loading a backup, its JavaScript stays off until you read it and turn it on under Export.</p></section>
    <section class="card"><h3>Keyboard</h3><p>On the calendar, arrow keys move by day, Page Up and Page Down by month, Home and End to the ends of the week. Enter picks a day, and Shift with Enter or a click picks everything since the last one.</p><p>Looking for a daily routine instead? Use <a href="../daily-tasks/">Daily Tasks</a>.</p></section></div>`,
};

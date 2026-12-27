// What every home screen needs to know. Each style in js/styles draws it differently.
import { D, S, PARTS, open, tasks, doneCount, slack, tasksFor, isOpen, logFor, treats, stars, partNow, today } from './store.js';
import { clockText } from './parse.js';
import { VIEWS } from './views/index.js';
const { computed } = Vue;
const count = p => { const l = tasksFor(D.aud, p); return { id: p, all: l.length, done: l.filter(t => !isOpen(t)).length }; };
export function useHome() {
  const lastDone = computed(() => { const l = logFor(), m = tasks.value.filter(t => l.d[t.id] != null).sort((a, b) => l.d[b.id] - l.d[a.id])[0]; return m && { t: m, at: l.d[m.id] }; });
  const nextPart = computed(() => { const o = Object.keys(PARTS); return o.slice(o.indexOf(S.part) + 1).find(p => { const c = count(p); return c.all > c.done; }); });
  return {
    next: computed(() => open.value[0]), nextPart, lastDone, parts: computed(() => Object.keys(PARTS).map(count)),
    view: computed(() => VIEWS.find(v => v.id === D.view[D.aud]) ?? VIEWS[0]),
    greeting: computed(() => { const h = new Date(S.now).getHours(); return (h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening') + (D.name ? ', ' + D.name : ''); }),
    dateText: computed(() => new Date(today.value + 'T12:00').toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })),
    treat: computed(() => [...treats.value].sort((a, b) => a.cost - b.cost).find(t => t.cost > stars.value) ?? treats.value[0]),
    status: computed(() => {
      if (!tasks.value.length) return 'Nothing planned here yet.';
      if (!open.value.length) return `All ${tasks.value.length} steps are done.`;
      const s = Math.floor(slack.value), n = open.value.length, steps = `${n} ${n === 1 ? 'step' : 'steps'} left`;
      const since = lastDone.value ? ` Last done: ${lastDone.value.t.short || lastDone.value.t.name}, ${clockText(lastDone.value.at)}.` : '';
      return steps + (S.part !== partNow() ? '.' : s >= 0 ? `, ${s >= 120 ? Math.floor(s / 60) + ' hours' : s + ' min'} to spare.` : `, ${-s} min behind.`) + since;
    }),
    // The one button to press when nothing is left in this part, so no home screen is ever a dead end.
    onward: computed(() => nextPart.value ? 'Go to ' + PARTS[nextPart.value].toLowerCase() : tasks.value.length ? 'See what you did' : 'Add your first step'),
    goOnward() { if (nextPart.value) S.part = nextPart.value; else S.tab = tasks.value.length ? 'done' : 'plan'; },
  };
}

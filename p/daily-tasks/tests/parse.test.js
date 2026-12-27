// Run: node tests/parse.test.js   (needs "type": "module", see package.json)
import assert from 'node:assert/strict';
import { parseTask, parseEdit, parseCommand, parseList, taskText } from '../js/parse.js';
import { starterPlans } from '../js/defaults.js';
const { times, tasks } = starterPlans().kids, now = new Date(2026, 11, 23, 9);
const cases = {
  'piano at 4 for 20 min': { name: 'Piano', at: 960, min: 20, part: 'day' },
  'Soccer practice on Mon and Wed at 5:30pm for an hour': { name: 'Soccer practice', at: 1050, min: 60, days: [1, 3], part: 'day' },
  'Wake up at 6:30am': { name: 'Wake up', at: 390, part: 'morning' },
  'bath in the evening 15 mins': { name: 'Bath', min: 15, part: 'evening' },
  'English book (20 mins)': { name: 'English book', min: 20 },
  'dentist tomorrow at 2 pm': { name: 'Dentist', on: '2026-12-24', at: 840, part: 'day' },
  'Read tonight for half an hour': { name: 'Read', min: 30, on: '2026-12-23', part: 'evening' },
  'take the bins out on thursday evening': { name: 'Take the bins out', days: [4], part: 'evening' },
  'Snack after school': { name: 'Snack', part: 'day' },
  'Gym on Mon Wed Fri at 6 pm for 45 min': { name: 'Gym', days: [1, 3, 5], at: 1080, min: 45, part: 'evening' },
  'Put on sun cream': { name: 'Put on sun cream' }, 'Read 2 books': { name: 'Read 2 books' }, 'Read for 1.5 hours': { name: 'Read', min: 90 },
  'Vacuum every day': { name: 'Vacuum', days: null }, 'Story at 8 in the evening': { name: 'Story', part: 'evening', at: 1200 },
  'Call mom sunday at 3': { name: 'Call mom', days: [0], at: 900, part: 'day' }, '- [ ] Stretch in the morning for 5 min': { name: 'Stretch', part: 'morning', min: 5 },
};
for (const [text, want] of Object.entries(cases)) assert.deepEqual(parseTask(text, times, now), want, text);
// Every starter task survives being turned into a sentence and back.
for (const aud of ['kids', 'adult']) { const p = starterPlans()[aud]; for (const t of p.tasks) { const r = parseEdit(taskText(t), t, p.times, now); assert.deepEqual([r.name, r.min, r.part, r.at], [t.name, t.min, t.part, t.at], taskText(t)); } }
assert.equal(parseCommand('delete vacuum', tasks).task.id, 'e-vac');
assert.equal(parseCommand('move math to morning', tasks).part, 'morning');
assert.equal(parseCommand('move math to daytime', tasks).part, 'day');
assert.deepEqual(parseList('Daytime\n- Nap', times, now).map(t => t.part), ['day']);
assert.equal(parseCommand('Remove stains', tasks), null);
assert.deepEqual(parseList('Morning\n- Yoga 10 min\nEvening:\nRead', times, now).map(t => [t.name, t.part]), [['Yoga', 'morning'], ['Read', 'evening']]);
console.log('parse: all good');

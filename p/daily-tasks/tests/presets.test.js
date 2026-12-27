// Run: node tests/presets.test.js
import assert from 'node:assert/strict';
import { PEOPLE, libraryFor, presetsFor } from '../js/presets.js';
import { ICONS } from '../js/icons.js';
const plain = new Set(); let steps = 0, presets = 0;
assert.equal(PEOPLE.length, 7);
for (const p of PEOPLE) {
  const lib = libraryFor(p.id); assert.equal(lib.length, 10, p.id + ' categories');
  for (const c of lib) { assert.equal(c.steps.length, 5, p.id + ', ' + c.name); for (const s of c.steps) { steps++; assert.ok(s.min > 0 && ICONS[s.icon], s.name); if (s.icon === 'star') plain.add(s.name); } }
  assert.equal(new Set(lib.flatMap(c => c.steps.map(s => s.name))).size, 50, p.id + ' has a repeated activity');
  for (const part of ['morning', 'day', 'evening']) { const l = presetsFor(p.id, part); assert.ok(l.length >= 3 && l.length <= 5); presets += l.length;
    for (const r of l) { assert.equal(new Set(r.steps.map(s => s.name)).size, r.steps.length, r.name); r.steps.forEach((s, i) => assert.ok(!s.last || i === r.steps.length - 1, r.name + ': ' + s.name + ' must be at the end')); if (process.argv[2]) console.log(p.id, part, r.name, r.min); } }
}
console.log(`presets: all good. ${presets} routines, ${steps} activities, ${plain.size} with the plain star picture`); if (process.argv[2]) console.log([...plain].join(' | '));

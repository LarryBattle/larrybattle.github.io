// node p/box-breathing/tests/breath.test.mjs
import assert from 'node:assert/strict';
import { locate, total, shift, SIDES } from '../js/core/breath.js';
import { PATTERNS } from '../js/data/patterns.js';
const extra = [{ in: 4, hold: 0, out: 6, rest: 0 }, { in: 2, hold: 0, out: 2, rest: 3 }];
for (const p of [...PATTERNS, ...extra]) {
  const T = total(p), step = 1 / 240; let a = locate(p, 0); const seen = {};
  for (let t = 0; t < T * 2; t += step) {
    const b = locate(p, t); (seen[b.side] ??= new Set()).add(b.count);
    for (const k of ['level', 'full', 'empty']) assert.ok(Math.abs(b[k] - a[k]) < .02, `${k} jumps at ${t} in ${JSON.stringify(p)}`);
    const d = Math.abs(b.box - a.box); assert.ok(Math.min(d, 4 - d) < .02, `box jumps at ${t} in ${JSON.stringify(p)}`); a = b;
  }
  for (const k of SIDES) assert.equal(seen[k]?.size ?? 0, p[k], `${k} counts 1 to ${p[k]}`);
}
assert.deepEqual(shift({ in: 2, hold: 4, out: 12, rest: 0 }, -1), { in: 2, hold: 3, out: 11, rest: 0 });
console.log('breath ok');

// node p/shared/tests/logic.test.mjs America/Chicago
if (process.argv[2]) process.env.TZ = process.argv[2];
import assert from 'node:assert/strict';
import * as D from '../dates.js'; import * as R from '../srs.js'; import { calendar } from '../remind.js'; import { clean, pack, unpack, readLink } from '../share.js';
assert.equal(D.weekday('2026-12-07'), 1); assert.deepEqual(D.range('2026-12-12', '2026-12-10'), ['2026-12-10', '2026-12-11', '2026-12-12']);
for (let d = '2026-01-01', n = 0; n < 800; n++) { const e = D.addDays(d, 1); assert.equal(D.diffDays(d, e), 1); assert.equal((D.weekday(d) + 1) % 7, D.weekday(e)); d = e; }
assert.equal(D.addMonths('2027-01-31', 1), '2027-02-28'); assert.equal(D.addMonths('2026-12-15', 1), '2027-01-15'); assert.equal(D.isDay('2026-02-30'), false); assert.equal(D.isDay('2028-02-29'), true);
for (let m = 0; m < 24; m++) for (const f of [0, 1]) { const y = 2026 + (m > 11), g = D.monthGrid(y, m % 12, f).flat(); assert.equal(g.filter(s => D.day(s).getMonth() === m % 12).length, D.daysInMonth(y, m % 12)); assert.equal(D.weekday(g[0]), f); }
const p = {}; R.review(p, 'a', true, '2026-01-01'); assert.equal(p.a.due, '2026-01-02'); R.review(p, 'a', true, '2026-01-01'); assert.equal(p.a.box, 1); R.review(p, 'a', false, '2026-01-02'); assert.equal(p.a.due, '2026-01-03'); assert.deepEqual(R.due(p, ['a', 'b'], '2026-01-03'), ['a']);
const ids = [...'abcdefghijklmnop'], s = R.session(p, ids, { today: '2026-01-03' }); assert.equal(s.length, 10); assert.equal(new Set(s).size, 10); assert.ok(s.includes('a')); assert.equal(R.session({}, ['x'], {}).length, 1);
const r1 = R.seeded('2026-12-27'), r2 = R.seeded('2026-12-27'); assert.deepEqual([r1(), r1()], [r2(), r2()]);
const x = { t: '你好 '.repeat(200) }; assert.deepEqual(await unpack(await pack(x)), x); assert.deepEqual((await readLink('#s=list.' + await pack(x))).payload, x); assert.ok((await readLink('#s=list.zAAAA')).error); assert.equal(await readLink('#other'), null);
await assert.rejects(async () => { const big = new Uint8Array(await new Response(new Blob([new Uint8Array(5e6)]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); await unpack('z' + Buffer.from(big).toString('base64url')); });
assert.equal(clean.int('9', 1, 5), 1); assert.equal(clean.str('a\u202eb'), 'ab'); assert.equal(clean.str('a\tb\nc'), 'a\tb\nc');
const ics = calendar('T', [{ uid: '1', title: 'A, b; ' + 'é'.repeat(80), date: '2026-12-31', alert: 30 }, { uid: '2', title: 'x', date: '2026-12-31', time: '18:30', minutes: 45, except: ['2027-01-07'], rrule: 'FREQ=WEEKLY' }]);
assert.ok(ics.includes('DTEND;VALUE=DATE:20270101') && ics.includes('EXDATE:20270107T183000') && ics.includes('A\\, b\\;')); assert.ok(ics.split('\r\n').every(l => Buffer.byteLength(l) <= 75));
console.log('shared logic ok', Intl.DateTimeFormat().resolvedOptions().timeZone, new Date(2026, 6, 1).getTimezoneOffset());

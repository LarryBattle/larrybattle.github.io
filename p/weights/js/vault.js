// Finished workouts live in IndexedDB, not localStorage. localStorage holds about 5 million characters for the whole
// site (every app here shares it) and rewrites everything on each save; years of sets would crowd it.
// The old tracker's database, PPLTracker, is only ever read.
import { fromOld } from './logic/history.js';
const NAME = 'lb.weights', OLD = 'PPLTracker', OLD_STORE = 'workouts';
let opening = null;
const wait = (p, ms, text) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(Error(text)), ms); })]).finally(() => clearTimeout(t)); };
function openVault() {
  return opening ??= wait(new Promise((ok, no) => {
    const q = indexedDB.open(NAME, 1);
    q.onupgradeneeded = () => { q.result.createObjectStore('workouts', { keyPath: 'id' }); q.result.createObjectStore('meta'); };
    q.onsuccess = () => { const db = q.result; db.onversionchange = () => { db.close(); opening = null; }; db.onclose = () => { opening = null; }; ok(db); };
    q.onerror = () => no(q.error);
  }), 6000, 'The browser did not open the workout storage.').catch(e => { opening = null; throw e; });
}
/** Runs fn(workouts, meta) in one transaction. Resolves only once it is on disk; any error undoes all of it. */
async function run(mode, fn) {
  let db = await openVault(), tx; const start = () => db.transaction(['workouts', 'meta'], mode, mode === 'readwrite' ? { durability: 'strict' } : undefined);
  try { tx = start(); } catch { opening = null; db = await openVault(); tx = start(); }
  return new Promise((ok, no) => {
    let out; tx.oncomplete = () => ok(out); tx.onabort = () => no(tx.error ?? Error('Saving was interrupted.')); tx.onerror = () => { };
    const fail = e => { try { tx.abort(); } catch { } no(e); }, step = q => new Promise((y, n) => { q.onsuccess = () => y(q.result); q.onerror = () => n(q.error); });
    try { Promise.resolve(fn(tx.objectStore('workouts'), tx.objectStore('meta'), step)).then(v => { out = v; }, fail); } catch (e) { fail(e); }
  });
}
export const all = () => run('readonly', (w, m, step) => step(w.getAll()));
export const put = list => run('readwrite', w => { for (const x of list) w.put(x); });
export const remove = id => run('readwrite', w => { w.delete(id); });
/** Swaps the whole history. The one it replaces is kept so it can be put back. */
export const replaceAll = list => run('readwrite', async (w, m, step) => { const before = await step(w.getAll()); m.put(before, 'before-import'); w.clear(); for (const x of list) w.put(x); });
export const restore = () => run('readwrite', async (w, m, step) => { const before = await step(m.get('before-import')); if (!before) return; w.clear(); for (const x of before) w.put(x); });

/** Reads the old records, or null when there is no old database. Never creates, changes or deletes it. */
export async function readOld() {
  if (typeof indexedDB.databases === 'function') { let names = null; try { names = await indexedDB.databases(); } catch { } if (names && !names.some(d => d.name === OLD)) return null; }
  const db = await wait(new Promise((ok, no) => {
    let absent = false; const q = indexedDB.open(OLD); // No version: opens whatever is there.
    q.onupgradeneeded = () => { absent = true; q.transaction.abort(); }; // It did not exist, so cancel its creation.
    q.onsuccess = () => ok(q.result); q.onerror = e => { e.preventDefault(); absent ? ok(null) : no(q.error); };
  }), 6000, 'The old workouts did not open.');
  if (!db) return null;
  try {
    if (!db.objectStoreNames.contains(OLD_STORE)) return null;
    return await new Promise((ok, no) => { const q = db.transaction(OLD_STORE, 'readonly').objectStore(OLD_STORE).getAll(); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
  } finally { db.close(); }
}
/**
 * Copies old workouts across. The records and the list of what has been copied are saved in the same transaction,
 * so an interruption leaves nothing behind and the next visit tries again. Copied ids are remembered, so nothing is
 * copied twice, and workouts deleted here later stay deleted.
 */
export async function migrate() {
  const old = await readOld(); if (!old?.length) return { added: 0, skipped: 0 };
  return run('readwrite', async (w, m, step) => {
    const seen = new Set(await step(m.get('copied')) ?? []); let added = 0, skipped = 0;
    for (const rec of old) { const tag = JSON.stringify(rec?.id ?? null); if (seen.has(tag)) continue; let x = null; try { x = fromOld(rec); } catch { } if (x) { w.put(x); added++; } else skipped++; seen.add(tag); }
    if (added || skipped) m.put([...seen], 'copied'); return { added, skipped };
  });
}

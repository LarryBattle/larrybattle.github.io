// Saving on this device. Data is a Vue reactive object; every change is saved shortly after.
import { reactive, watch, nextTick } from './vue.js';
import { saveFile } from './files.js';
const plain = x => x && typeof x === 'object' && !Array.isArray(x);
/** Adds missing defaults without touching what the person already has. */
export function fill(defaults, data) {
  if (!plain(defaults)) return data === undefined ? structuredClone(defaults) : data;
  if (!plain(data)) return structuredClone(defaults);
  const out = { ...data }; for (const k in defaults) out[k] = fill(defaults[k], data[k]);
  delete out.__proto__; return out;
}
const read = k => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => localStorage.setItem(k, v);
/**
 * @param o.key      storage key, 'lb.<app>'
 * @param o.app      folder name, checked on import
 * @param o.version  whole number, raise it when the shape changes
 * @param o.defaults plain object
 * @param o.migrate  (data, fromVersion) => data
 * @param o.legacy   () => data | null. Reads the old app's keys. Runs once and must not delete them.
 * @param o.check    (data) => data. Throw an Error with a readable message to refuse an import.
 */
export function createStore({ key, app, version = 1, defaults, migrate = d => d, legacy = () => null, check = d => d }) {
  const status = reactive({ ok: true, message: '', savedAt: '', fromLegacy: false, canUndoImport: false });
  const upgrade = p => fill(defaults, p.version < version ? migrate(p.data, p.version) : p.data);
  let first, raw = read(key);
  if (raw) try { const p = JSON.parse(raw); if (!plain(p?.data)) throw 0; first = upgrade(p); }
  catch { try { write(key + '.damaged', raw); } catch { } status.message = 'Saved data could not be read, so this is a fresh start. A copy of the old data was kept.'; }
  if (!first && !raw) try { const old = legacy(); if (old) { first = fill(defaults, old); status.fromLegacy = true; } } catch (e) { console.warn('Old data was not imported', e); }
  const data = reactive(first ?? structuredClone(defaults));
  let timer = 0, dirty = false, quiet = false;
  const pack = () => JSON.stringify({ app, version, savedAt: new Date().toISOString(), data });
  function save() {
    clearTimeout(timer); timer = 0; dirty = false;
    try { write(key, pack()); status.ok = true; status.savedAt = new Date().toISOString(); return true; }
    catch (e) { status.ok = false; status.message = e?.name === 'QuotaExceededError' ? 'This browser is out of storage space. Export your data, then remove some.' : 'This browser is blocking saved data. Export a copy before you leave.'; return false; }
  }
  const replace = next => { for (const k in data) if (!(k in next)) delete data[k]; Object.assign(data, next); };
  watch(data, () => { if (quiet) return; dirty = true; clearTimeout(timer); timer = setTimeout(save, 150); }, { deep: true, flush: 'sync' });
  if (status.fromLegacy) save();
  const flush = () => dirty && save();
  addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => document.hidden && flush());
  // Another tab saved: show its version here instead of overwriting it later.
  addEventListener('storage', e => { if (e.key !== key || !e.newValue || dirty) return; try { quiet = true; replace(upgrade(JSON.parse(e.newValue))); } catch { } finally { quiet = false; } });
  return {
    data, status, save,
    exportText: () => JSON.stringify(JSON.parse(pack()), null, 2),
    exportFile() { saveFile(`${app}-backup.json`, this.exportText(), 'application/json'); },
    /** Returns '' on success or a message to show. The previous data can be restored with undoImport. */
    importText(text) {
      try {
        if (text.length > 2e7) throw Error('That file is too large.');
        let p; try { p = JSON.parse(text); } catch { throw Error('That file is not a backup from this app.'); }
        if (p?.app !== app || !plain(p.data)) throw Error('That file is not a backup from this app.');
        if (p.version > version) throw Error('That backup is from a newer version. Refresh the page and try again.');
        const next = check(upgrade(p)); write(key + '.before-import', pack()); replace(next); status.canUndoImport = true; save(); return '';
      } catch (e) { return e.message || 'That file could not be read.'; }
    },
    undoImport() { const old = read(key + '.before-import'); if (!old) return; replace(upgrade(JSON.parse(old))); status.canUndoImport = false; save(); },
    reset() { try { write(key + '.before-import', pack()); status.canUndoImport = true; } catch { } replace(structuredClone(defaults)); nextTick(save); },
  };
}

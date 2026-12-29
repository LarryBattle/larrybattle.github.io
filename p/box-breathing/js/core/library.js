// Music people add themselves. Files stay in this browser (IndexedDB) and are never sent anywhere.
import { reactive } from '../../../shared/vue.js';
export const MAX_MB = 150;
/** [{ id, name, size }], oldest first. */
export const uploads = reactive([]);

const wait = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
let opening;
const open = () => opening ??= (() => { const r = indexedDB.open('lb.box-breathing', 1); r.onupgradeneeded = () => { r.result.createObjectStore('info', { keyPath: 'id' }); r.result.createObjectStore('files'); }; return wait(r); })();
async function change(fn) {
  const tx = (await open()).transaction(['info', 'files'], 'readwrite'); fn(tx.objectStore('info'), tx.objectStore('files'));
  await new Promise((ok, no) => { tx.oncomplete = ok; tx.onerror = tx.onabort = () => no(tx.error); });
}
export async function load() { const all = await wait((await open()).transaction('info').objectStore('info').getAll()); uploads.splice(0, uploads.length, ...all.sort((a, b) => a.id < b.id ? -1 : 1)); }
export const getFile = async id => wait((await open()).transaction('files').objectStore('files').get(id));

/** Returns '' or a message to show. */
export async function add(file) {
  if (!/^audio\//.test(file.type) && !/\.(mp3|m4a|aac|ogg|oga|opus|wav|flac|weba)$/i.test(file.name)) return `“${file.name}” is not an audio file.`;
  if (file.size > MAX_MB * 1e6) return `“${file.name}” is over ${MAX_MB} MB.`;
  const info = { id: `u${Date.now()}-${uploads.length}`, name: file.name.replace(/\.\w+$/, '').slice(0, 80), size: file.size };
  try { await change((a, b) => { a.put(info); b.put(file, info.id); }); uploads.push(info); navigator.storage?.persist?.(); return ''; }
  catch (e) { return e?.name === 'QuotaExceededError' ? 'This browser is out of storage space. Remove a track first.' : 'This browser would not save the file. Private windows often block this.'; }
}
export async function rename(id, name) { const u = uploads.find(x => x.id === id); name = name.trim().slice(0, 80); if (!u || !name) return; u.name = name; await change(a => a.put({ ...u })); }
/** Returns a function that puts the track back. */
export async function remove(id) {
  const i = uploads.findIndex(x => x.id === id), info = { ...uploads[i] }, file = await getFile(id);
  await change((a, b) => { a.delete(id); b.delete(id); }); uploads.splice(i, 1);
  return async () => { await change((a, b) => { a.put(info); b.put(file, id); }); uploads.splice(i, 0, info); };
}

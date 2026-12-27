// Vue pieces every app shares. They take their colors and fonts from the variables in base.css.
import { ref, reactive, watch, nextTick, computed } from './vue.js';
import { makeLink, send, copy, canShare } from './share.js';
export const toast = reactive({ text: '', undo: null, id: 0 });
/** say('Removed', () => putBack()) shows a message, with Undo when a function is given. */
export function say(text, undo = null) { const id = ++toast.id; Object.assign(toast, { text, undo }); setTimeout(() => { if (toast.id === id) { toast.text = ''; toast.undo = null; } }, undo ? 8000 : 4000); }
export const ToastBar = { setup: () => ({ toast, undo() { toast.undo?.(); toast.text = ''; toast.undo = null; } }), template: `<div class="lb-toast" role="status" :data-on="toast.text ? '' : null"><span>{{toast.text}}</span><button v-if="toast.undo" type="button" @click="undo">Undo</button></div>` };
/** <modal-box v-model:open="x" title="…">. Escape, focus and the backdrop are handled by <dialog>. */
export const ModalBox = {
  props: { open: Boolean, title: String }, emits: ['update:open'],
  setup(props, { emit }) { const el = ref(null); watch(() => props.open, async on => { await nextTick(); if (on && !el.value.open) el.value.showModal(); if (!on && el.value?.open) el.value.close(); }, { immediate: true }); return { el, shut: () => emit('update:open', false) }; },
  template: `<dialog ref="el" class="lb-dialog" :aria-label="title" @close="shut" @click="$event.target===el&&shut()"><div v-if="open" class="lb-dialog-in"><header><h2>{{title}}</h2><button type="button" class="lb-x" aria-label="Close" @click="shut">×</button></header><slot></slot></div></dialog>`,
};
/**
 * <share-box v-model:open="x" title="Share this list" kind="list" :payload="…" :includes="['12 words']" :leaves-out="['Your progress']" text="…">
 * The person sees what the link holds before it is made. Put optional extras (tick boxes) in the slot.
 */
export const ShareBox = {
  components: { ModalBox }, props: { open: Boolean, title: String, kind: String, payload: null, includes: Array, leavesOut: Array, text: String }, emits: ['update:open', 'shared'],
  setup(props, { emit }) {
    const link = ref(''), error = ref(''), note = ref(''); let n = 0;
    watch(() => [props.open, JSON.stringify(props.payload)], async () => { note.value = ''; if (!props.open) return; const mine = ++n; try { const l = await makeLink(props.kind, props.payload); if (mine === n) { link.value = l; error.value = ''; } } catch (e) { if (mine === n) { link.value = ''; error.value = e.message; } } }, { immediate: true });
    const tell = r => { note.value = { copied: 'Link copied.', shared: 'Shared.', failed: 'Copy the link from the box instead.', cancelled: '' }[r]; if (r === 'copied' || r === 'shared') emit('shared'); };
    return { link, error, note, hasSheet: canShare(), doCopy: async () => tell(await copy(link.value)), doSend: async () => tell(await send({ title: props.title, text: props.text, url: link.value })), shut: v => emit('update:open', v) };
  },
  template: `<modal-box :open="open" :title="title" @update:open="shut"><p class="lb-kv"><b>In the link:</b> {{(includes||[]).join(', ')}}</p><p v-if="leavesOut?.length" class="lb-kv"><b>Left out:</b> {{leavesOut.join(', ')}}</p><slot></slot><p v-if="error" class="lb-bad" role="alert">{{error}}</p><template v-else><label class="lb-link">Link<input readonly :value="link" @focus="$event.target.select()"></label><div class="lb-row"><button type="button" class="lb-main" @click="doCopy">Copy link</button><button v-if="hasSheet" type="button" @click="doSend">Send…</button></div></template><p role="status">{{note}}</p><p class="lb-small">Anyone with the link can open it. The content is in the link itself and is not stored online.</p></modal-box>`,
};
/** <data-box :store="store"> : export, import, undo and erase. */
export const DataBox = {
  props: { store: Object },
  setup(props) {
    const note = ref(''), sure = ref(false);
    return {
      note, sure, s: computed(() => props.store.status),
      async load(e) { const f = e.target.files[0]; e.target.value = ''; if (!f) return; note.value = props.store.importText(await f.text()) || 'Backup loaded.'; },
      undo() { props.store.undoImport(); note.value = 'Your previous data is back.'; }, erase() { props.store.reset(); sure.value = false; note.value = 'Everything here was erased.'; },
    };
  },
  template: `<div class="lb-data"><p>Your data stays in this browser. Export a copy to keep it safe or move it to another device.</p><p v-if="!s.ok||s.message" class="lb-bad" role="alert">{{s.message}}</p><div class="lb-row"><button type="button" @click="store.exportFile()">Export data</button><label class="lb-file"><input type="file" accept=".json,application/json" @change="load"><span>Import data</span></label><button v-if="s.canUndoImport" type="button" @click="undo">Undo</button><button v-if="!sure" type="button" class="lb-quiet" @click="sure=true">Erase data…</button><template v-else><button type="button" class="lb-danger" @click="erase">Erase everything</button><button type="button" @click="sure=false">Keep it</button></template></div><p role="status">{{note}}</p></div>`,
};

// Form pieces shared by the views.
import { ref, nextTick } from '../../shared/vue.js';
import { say } from '../../shared/ui.js';
export const live = ref('');
export const tell = t => { live.value = ''; nextTick(() => live.value = t); };

/**
 * A list whose rows can be dragged by the grip, or moved with the Up and Down buttons.
 * <sort-list :list="r.experience" what="role" :name="e => e.title"><template #default="{item,i}">…</template></sort-list>
 */
export const SortList = {
  props: { list: Array, what: String, name: Function, fixed: Boolean, slim: Boolean }, emits: ['removed'],
  setup(p, { emit }) {
    const box = ref(null), held = ref(null), el = () => box.value.$el, label = (x, i) => p.name?.(x) || `${p.what} ${i + 1}`;
    async function move(i, by, e) {
      const to = i + by; if (to < 0 || to >= p.list.length) return; const [x] = p.list.splice(i, 1); p.list.splice(to, 0, x); const b = e.currentTarget; await nextTick(); b.focus(); tell(`${label(x, to)} is now ${to + 1} of ${p.list.length}`);
    }
    function remove(i, e) {
      const [x] = p.list.splice(i, 1); emit('removed', x); say(`Removed ${label(x, i)}.`, () => p.list.splice(Math.min(i, p.list.length), 0, x));
      const host = e.currentTarget.closest('.sort'); nextTick(() => (host?.children[Math.min(i, p.list.length - 1)]?.querySelector('input,textarea,summary,button') ?? host?.parentElement.querySelector('.add'))?.focus());
    }
    function grab(i, e) {
      if (e.button) return; e.preventDefault(); const x = p.list[i], from = i; held.value = x.id;
      const on = ev => {
        if (ev.clientY < 90) scrollBy(0, -14); else if (ev.clientY > innerHeight - 70) scrollBy(0, 14);
        const rows = [...el().children], y = ev.clientY - el().getBoundingClientRect().top, at = p.list.findIndex(o => o.id === x.id); let to = at;
        while (to > 0 && y < rows[to - 1].offsetTop + rows[to - 1].offsetHeight / 2) to--; while (to < rows.length - 1 && y > rows[to + 1].offsetTop + rows[to + 1].offsetHeight / 2) to++;
        if (to !== at) { p.list.splice(at, 1); p.list.splice(to, 0, x); }
      };
      const off = () => { removeEventListener('pointermove', on); removeEventListener('pointerup', off); removeEventListener('pointercancel', off); held.value = null; const to = p.list.findIndex(o => o.id === x.id); if (to !== from) tell(`${label(x, to)} is now ${to + 1} of ${p.list.length}`); };
      addEventListener('pointermove', on); addEventListener('pointerup', off); addEventListener('pointercancel', off);
    }
    return { box, held, label, move, remove, grab };
  },
  template: `<transition-group ref="box" name="slide" tag="ul" class="sort" :class="{slim}"><li v-for="(x,i) in list" :key="x.id||x.key" :class="{held:held===(x.id)}"><div class="sort-body"><slot :item="x" :i="i"></slot></div>
  <div class="tools"><span v-if="list.length>1" class="grip" aria-hidden="true" title="Drag to move" @pointerdown="grab(i,$event)"><svg viewBox="0 0 12 18" width="12" height="18"><path d="M3 3h0M9 3h0M3 9h0M9 9h0M3 15h0M9 15h0" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg></span>
  <button v-if="list.length>1" type="button" :aria-disabled="!i" :aria-label="'Move '+label(x,i)+' up'" @click="move(i,-1,$event)">↑</button><button v-if="list.length>1" type="button" :aria-disabled="i===list.length-1" :aria-label="'Move '+label(x,i)+' down'" @click="move(i,1,$event)">↓</button>
  <slot name="tools" :item="x" :i="i"></slot><button v-if="!fixed" type="button" class="del" :aria-label="'Remove '+label(x,i)" @click="remove(i,$event)">×</button></div></li></transition-group>`,
};
/** <field-box v-model="x" label="Job title" hint="e.g. …" area> */
export const FieldBox = {
  props: { modelValue: String, label: String, eg: String, area: Boolean, type: String, hide: Boolean, auto: String }, emits: ['update:modelValue'],
  template: `<label class="f"><span :class="{'lb-sr':hide}">{{label}}</span><textarea v-if="area" rows="2" :value="modelValue" :placeholder="eg" @input="$emit('update:modelValue',$event.target.value)"></textarea><input v-else :type="type||'text'" :value="modelValue" :placeholder="eg" :autocomplete="auto||'off'" @input="$emit('update:modelValue',$event.target.value)"></label>`,
};

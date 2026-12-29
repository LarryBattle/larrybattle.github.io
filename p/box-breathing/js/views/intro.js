// What this is, why it helps and how to use it. Opens from "How it works".
import { ref, reactive, onMounted, onUnmounted } from '../../../shared/vue.js';
import { ModalBox } from '../../../shared/ui.js';
import { reduced } from '../../../shared/motion.js';
import { onFrame } from '../core/painter.js';
import { locate } from '../core/breath.js';
import { active } from '../core/session.js';
const BOX = { in: 4, hold: 4, out: 4, rest: 4 };
/** A small square with a dot going round it, one side for each part of the breath. */
export const Demo = {
  props: { pace: { type: Object, default: () => BOX } },
  setup(props) {
    const dot = ref(null), at = reactive({ side: 'in', count: 1 }); let t = 0, stop;
    onMounted(() => { stop = onFrame(dt => {
      t += dt; const b = locate(props.pace, reduced() ? Math.floor(t) : t), i = Math.floor(b.box) & 3, k = b.box % 1; at.side = b.side; at.count = b.count;
      const [x, y] = [[0, 1 - k], [k, 0], [1, k], [1 - k, 1]][i]; dot.value?.setAttribute('transform', `translate(${90 + x * 120} ${35 + y * 120})`);
    }); });
    onUnmounted(() => stop?.());
    return { dot, at };
  },
  template: `<svg class="demo" viewBox="0 0 300 190" role="img" :aria-label="'A square. Up the left side, breathe in. Along the top, hold. Down the right side, breathe out. Back along the bottom, hold. In seconds: '+[pace.in,pace.hold,pace.out,pace.rest].join(', ')">
  <path d="M90 155V35h120v120z" fill="none" stroke="currentColor" stroke-width="2.5"/>
  <g font-size="15"><text x="80" y="100" text-anchor="end" :class="{on:at.side==='in'}">Breathe in</text><text x="150" y="22" text-anchor="middle" :class="{on:at.side==='hold'}">Hold</text><text x="220" y="100" :class="{on:at.side==='out'}">Breathe out</text><text x="150" y="180" text-anchor="middle" :class="{on:at.side==='rest'}">Hold</text></g>
  <text x="150" y="112" text-anchor="middle" font-size="44">{{at.count}}</text><circle ref="dot" r="9" transform="translate(90 155)"/></svg>`,
};
export const IntroPanel = {
  components: { ModalBox, Demo }, props: { open: Boolean }, emits: ['update:open', 'guide'],
  setup: () => ({ active }),
  template: `<modal-box :open="open" title="What is box breathing?" @update:open="v=>$emit('update:open',v)"><div class="intro">
  <p>A simple breathing exercise with four equal parts. Breathe in, hold, breathe out, hold, for 4 seconds each.</p>
  <demo></demo>
  <h3>Why do it?</h3>
  <p>Slow breathing can help you feel calmer. Try it when you are stressed, before sleep, or before something that makes you nervous. The counting gives your mind one simple thing to follow.</p>
  <h3>How to use this app</h3>
  <ol><li><b>Pick a scene.</b> They all guide the same exercise, so choose the one you like.</li><li><b>Press Start</b> and breathe with the words on the screen.</li><li><b>Stop when you want.</b> If you feel dizzy, breathe normally.</li></ol>
  <div class="lb-row"><button v-if="!active()" type="button" class="lb-main" @click="$emit('guide')">Guide me step by step</button><button type="button" @click="$emit('update:open',false)">Close</button></div></div></modal-box>`,
};

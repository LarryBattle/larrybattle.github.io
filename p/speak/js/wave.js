// The live waveform. With reduced motion it is one level bar.
import { ref, watch, onMounted, onBeforeUnmount } from '../../shared/vue.js';
import { reduced } from '../../shared/motion.js';
import { studio } from './studio.js';
export const Wave = {
  setup() {
    const el = ref(null); let hist = [], frame = 0, last = 0;
    const draw = now => {
      const c = el.value; if (!c) return; const w = c.clientWidth, h = c.clientHeight, r = Math.min(2, devicePixelRatio || 1); if (c.width !== w * r) { c.width = w * r; c.height = h * r; }
      const g = c.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); const live = studio.metered, step = 7, n = Math.ceil(w / step);
      if (reduced()) { g.fillStyle = '#34435f'; g.fillRect(0, h / 2 - 6, w, 12); if (live) { g.fillStyle = '#5fe3c9'; g.fillRect(0, h / 2 - 6, w * Math.min(1, studio.level * 1.6), 12); } }
      else { if (now - last > 40) { last = now; hist.push(live ? studio.level : 0); if (hist.length > n) hist = hist.slice(-n); } for (let i = 0; i < n; i++) { const v = hist[hist.length - n + i] ?? 0, tall = Math.max(3, v * h * 0.95); g.fillStyle = v > 0.02 ? '#5fe3c9' : '#41527a'; g.beginPath(); g.roundRect?.(i * step, (h - tall) / 2, 4, tall, 2); g.fill(); } }
      if (live) frame = requestAnimationFrame(draw);
    };
    const go = () => { cancelAnimationFrame(frame); hist = []; frame = requestAnimationFrame(draw); };
    watch(() => studio.metered, go); onMounted(() => { go(); addEventListener('resize', go); }); onBeforeUnmount(() => { cancelAnimationFrame(frame); removeEventListener('resize', go); });
    return { el };
  },
  template: `<canvas ref="el" class="wave" aria-hidden="true"></canvas>`,
};

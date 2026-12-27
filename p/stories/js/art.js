// Small drawings and the picture frame. Everything here is decoration except the picture's own description.
import { computed } from '../../shared/vue.js';
/** A paper lantern on a cord. `lit` fills it with light. */
export const LanternArt = {
  props: { lit: Boolean, big: Boolean },
  template: `<svg class="lantern" :class="{lit,big}" viewBox="0 0 48 64" aria-hidden="true" focusable="false">
    <path class="cord" d="M24 0v11"/><ellipse class="halo" cx="24" cy="34" rx="23" ry="25"/>
    <path class="paper" d="M15 15.5C7 21 5.5 29 6 35.500c.6 7 4 12 9.500 15.500 5.500 1 11.500 1 17.500 0 5.500-3.800 8.600-8.600 9-15.500.4-7-2-14.600-9.500-20-5.500-1-12-1-17.500 0z"/>
    <path class="flame" d="M24 26c4 5 6.500 8.400 6.300 12.300C30 42 27.500 44 24 44s-6-2-6.300-5.700C17.500 34.400 20 31 24 26z"/>
    <path class="rib" d="M8.200 25.500c10 2.700 21.500 2.700 31.700 0M6 35.200c11.500 3 24.500 3 36 0M9 44.600c9.500 2.500 20.500 2.500 30 0"/>
    <path class="cap" d="M15.500 11h17l1.200 5.200c-6.500 1.300-13 1.300-19.400 0zM16 50.500h16.500l-1.400 4.600H17.300z"/><path class="cord" d="M24 55v8M20.500 55l-.8 5M27.600 55l.8 5"/></svg>`,
};
/** A story picture with soft painted edges and a few tiny moving details. */
export const StoryPic = {
  props: { pic: Object, eager: Boolean, still: Boolean, sizes: { type: String, default: '(min-width:1000px) 48vw, 96vw' }, silent: Boolean },
  setup: p => ({ marks: computed(() => p.still ? [] : p.pic.marks ?? []) }),
  template: `<span class="pic"><img :key="pic.src" :src="pic.src" :srcset="pic.srcset" :sizes="sizes" :width="pic.w" :height="pic.h" :alt="silent?'':pic.alt" :loading="eager?'eager':'lazy'" decoding="async"><i v-for="(m,i) in marks" :key="i" class="mark" :class="pic.kind" :style="{left:m[0]+'%',top:m[1]+'%',animationDelay:-i*1.700+'s'}" aria-hidden="true"></i></span>`,
};
export const MoreStories = {
  props: { note: Boolean },
  template: `<section class="more" aria-labelledby="more-h"><h2 id="more-h">Want more stories?</h2><p>There are two stories here for now. If you would like another one, use the contact form on Larry’s site and put “more stories” in your message.</p><p><a class="btn" href="https://larrybattle.me/#write">Want more stories? Write to Larry</a></p></section>`,
};

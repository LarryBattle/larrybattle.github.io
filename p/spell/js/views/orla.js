// Orla, the trainee witch. Drawn by hand as SVG. mood: 'hello', 'cheer' or 'think'.
export const Orla = {
  props: { mood: { type: String, default: 'hello' } },
  template: `<svg class="orla" :data-mood="mood" viewBox="0 -16 260 296" aria-hidden="true" focusable="false">
<g stroke-linejoin="round" stroke-linecap="round">
<!-- hair behind -->
<path d="M68 74c-16 60-14 110 14 122h96c28-12 30-62 14-122z" fill="#c9482f" stroke="#2a1747" stroke-width="4"/>
<path d="M66 132c-14 34-10 66-20 96 12 10 26 8 34-2 6-26 4-48 8-72zM194 132c14 34 10 66 20 96-12 10-26 8-34-2-6-26-4-48-8-72z" fill="#c9482f" stroke="#2a1747" stroke-width="4"/>
<path d="M57 166c9 5 18 5 26 0M52 188c9 6 20 6 29 0M49 209c10 6 20 6 30 0M203 166c-9 5-18 5-26 0M208 188c-9 6-20 6-29 0M211 209c-10 6-20 6-30 0" fill="none" stroke="#8f2c1b" stroke-width="3"/>
<path d="M46 222l-14 10 16 2-4 16 16-10 14 12-2-17 14-6-17-7zM214 222l14 10-16 2 4 16-16-10-14 12 2-17-14-6 17-7z" fill="#f0b833" stroke="#2a1747" stroke-width="3"/>
<!-- cape -->
<path d="M130 182c-40 2-62 26-70 98h140c-8-72-30-96-70-98z" fill="#5b2d9e" stroke="#2a1747" stroke-width="4"/>
<path d="M108 196c-8 24-10 54-10 84h64c0-30-2-60-10-84z" fill="#fff" stroke="#2a1747" stroke-width="3"/>
<path d="M130 184c-34 2-54 22-62 62M130 184c34 2 54 22 62 62" fill="none" stroke="#f0b833" stroke-width="5"/>
<!-- neck and face -->
<path d="M118 170h24v22c-8 6-16 6-24 0z" fill="#f3b893" stroke="#2a1747" stroke-width="3"/>
<path d="M78 118c0-34 22-52 52-52s52 18 52 52c0 34-22 62-52 62s-52-28-52-62z" fill="#ffd3b3" stroke="#2a1747" stroke-width="4"/>
<ellipse cx="94" cy="146" rx="10" ry="6" fill="#f58f7c" opacity=".7"/><ellipse cx="166" cy="146" rx="10" ry="6" fill="#f58f7c" opacity=".7"/>
<!-- eyes -->
<template v-if="mood==='cheer'"><path d="M92 132c5-10 17-10 22 0M146 132c5-10 17-10 22 0" fill="none" stroke="#2a1747" stroke-width="5"/><path d="M116 150c4 16 24 16 28 0-9 3-19 3-28 0z" fill="#9c2740" stroke="#2a1747" stroke-width="3"/><path d="M122 158c5-3 11-3 16 0-4 5-12 5-16 0z" fill="#f58f7c"/></template>
<template v-else><g><ellipse cx="103" cy="130" rx="11" ry="14" fill="#fff" stroke="#2a1747" stroke-width="3"/><ellipse cx="157" cy="130" rx="11" ry="14" fill="#fff" stroke="#2a1747" stroke-width="3"/>
<g :transform="mood==='think'?'translate(4 -5)':'translate(1 1)'"><ellipse cx="103" cy="131" rx="7.5" ry="10" fill="#6a35b5"/><ellipse cx="157" cy="131" rx="7.5" ry="10" fill="#6a35b5"/><ellipse cx="103" cy="132" rx="4" ry="6" fill="#2a1747"/><ellipse cx="157" cy="132" rx="4" ry="6" fill="#2a1747"/><circle cx="106" cy="126" r="3.2" fill="#fff"/><circle cx="160" cy="126" r="3.2" fill="#fff"/></g>
<path d="M90 120c5-7 17-9 25-2M145 118c8-7 20-5 25 2" fill="none" stroke="#2a1747" stroke-width="4.5"/></g>
<path :d="mood==='think'?'M124 158c4-3 9-3 13 0':'M118 153c6 8 18 8 24 0'" fill="none" stroke="#2a1747" stroke-width="4"/></template>
<path d="M129 142l3 4h-4" fill="none" stroke="#c97b56" stroke-width="2.5"/>
<!-- fringe -->
<path d="M76 128c-4-36 16-64 54-64s58 28 54 64c-8-8-12-18-14-28-8 8-18 10-28 8 2-4 3-7 3-11-10 10-26 14-42 12 2-3 4-7 4-11-12 8-18 18-31 30z" fill="#e0573a" stroke="#2a1747" stroke-width="4"/>
<!-- hat -->
<g transform="translate(0 -14)">
<path d="M84 74c4-30 22-50 46-62 16-8 34-6 46 6-14-2-24 4-26 14 14 12 22 26 26 46-28 10-64 8-92-4z" fill="#5b2d9e" stroke="#2a1747" stroke-width="4"/>
<path d="M84 58c30 12 60 13 88 6l5 17c-30 9-68 8-98-6z" fill="#f0b833" stroke="#2a1747" stroke-width="3.5"/>
<path d="M36 84c26-16 56-14 94-10s72 0 96 14c-14 16-52 18-96 14S50 100 36 84z" fill="#6f3cb9" stroke="#2a1747" stroke-width="4"/>
<path d="M52 85c26-6 52-4 78-1s52 2 76 6" fill="none" stroke="#a57be0" stroke-width="3"/>
<path d="M176 18l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z" fill="#ffd968" stroke="#2a1747" stroke-width="2.5"/>
<path d="M160 60l-10-10-2 14-12 6 13 4 3 13 8-11 14 1-8-11 5-12z" fill="#e8568f" stroke="#2a1747" stroke-width="3"/>
</g>
<!-- book, or a raised pencil wand -->
<g v-if="mood!=='cheer'"><path d="M74 222c20-8 40-6 56 4 16-10 36-12 56-4v44c-20-8-40-6-56 4-16-10-36-12-56-4z" fill="#e8568f" stroke="#2a1747" stroke-width="4"/><path d="M130 226v44" stroke="#2a1747" stroke-width="4"/><path d="M101 232l4 8 9 1-7 6 2 9-8-4-8 4 2-9-7-6 9-1z" fill="#ffd968" stroke="#2a1747" stroke-width="2.5"/><path d="M146 240c8-3 16-4 25-2M146 250c8-3 16-4 25-2" fill="none" stroke="#fff" stroke-width="3.5"/>
<path d="M68 244c-2-8 6-14 14-10 6 3 6 14-2 16-6 2-11-1-12-6zM192 244c2-8-6-14-14-10-6 3-6 14 2 16 6 2 11-1 12-6z" fill="#ffd3b3" stroke="#2a1747" stroke-width="3.5"/></g>
<g v-else><path d="M176 222c18-6 30-20 38-40l14 8c-6 26-20 44-42 54z" fill="#5b2d9e" stroke="#2a1747" stroke-width="4"/><path d="M208 184c-2-10 6-18 15-14 8 4 9 15 1 20-7 4-14 1-16-6z" fill="#ffd3b3" stroke="#2a1747" stroke-width="3.5"/><path d="M214 196l16-52 9 3-16 52z" fill="#f0b833" stroke="#2a1747" stroke-width="3"/><path d="M230 144l8-14 1 17z" fill="#ffd3b3" stroke="#2a1747" stroke-width="3"/><path class="orla-star" d="M238 100l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#ffd968" stroke="#2a1747" stroke-width="3"/><path d="M130 214l5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2z" fill="#ffd968" stroke="#2a1747" stroke-width="2.5"/></g>
</g></svg>`,
};

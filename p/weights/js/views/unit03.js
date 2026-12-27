// Unit 03, drawn for this app. Twelve armor plates bolt on over a bare frame. One half is drawn and mirrored.
const half = `<g class="u-line">
<g class="u-frame"><path d="M181 238h26v14h-26z"/><path d="M188 250h24l-3 58h-18z"/><path d="M189 318h22l4 58h-30z"/><circle cx="200" cy="313" r="13"/><path d="M182 376h38l12 20q2 6-5 6h-41q-6 0-6-6z"/><path d="M233 160h18l4 46h-20z"/><circle cx="244" cy="209" r="11"/><path d="M234 214h22l5 42h-28z"/><circle cx="238" cy="146" r="17"/></g>
<path class="u-hand" d="M231 254h33q7 0 7 8v14q0 12-12 12h-22q-11 0-11-11v-15q0-8 5-8z"/><path class="u-thin" d="M242 270v18M253 270v18"/>
<g v-if="n>5" class="u-pl"><path d="M184 256h34q5 0 5 6l-5 42q-1 6-7 6h-18q-6 0-7-6l-5-42q0-6 3-6z"/><path class="u-or" d="M190 268h27l-1 9h-25z"/></g>
<g v-if="n>3" class="u-pl"><path d="M184 320q16-12 32 0l9 50q1 9-7 9h-37q-7 0-6-9z"/><path class="u-or" d="M193 322q7-5 14 0l-2 27h-10z"/><path class="u-thin" d="M181 366h39"/></g>
<g v-if="n>6" class="u-pl"><path d="M179 380h43l15 17q4 9-6 9h-49q-9 0-8-9z"/><path class="u-thin" d="M205 381l8 24"/></g>
<g v-if="n>9" class="u-pl"><path d="M230 170h25l3 26q0 5-5 5h-17q-5 0-6-5z"/></g>
<g v-if="n>4" class="u-pl"><path d="M229 213h33q5 0 6 6l6 31q1 7-7 7h-37q-7 0-7-7v-31q0-6 6-6z"/><path class="u-or" d="M239 214h14l3 20h-18z"/></g>
<g v-if="n>2" class="u-pl"><path d="M216 128q3-16 24-16 29 0 37 25l4 27q1 8-8 7l-26-4q-24-3-30-22z"/><path class="u-or" d="M247 113q23 3 30 25l-15 2q-4-15-19-20z"/><circle class="u-bolt" cx="233" cy="138" r="4"/></g></g>`;
export const Unit03 = {
  props: { level: { type: Number, default: 0 }, scene: { type: Boolean, default: true }, crop: Boolean, label: String }, components: { UnitHalf: { props: { n: Number }, template: half } },
  template: `<svg class="unit" :preserveAspectRatio="scene?'xMidYMax slice':null" :viewBox="crop?'92 44 136 136':'0 0 320 440'" :role="label?'img':null" :aria-label="label||null" :aria-hidden="label?null:'true'" focusable="false">
<g v-if="scene"><path fill="var(--bay)" d="M0 0h320v440H0z"/><path fill="var(--bay-2)" d="M34 440V70L74 28h172l40 42v370z"/><path fill="none" stroke="var(--bay-line)" stroke-width="3" d="M34 440V70L74 28h172l40 42v370M62 440V84l24-28h148l24 28v356M34 150h28m-28 90h28m-28 90h28m196-180h28m-28 90h28m-28 90h28"/><path fill="var(--lamp)" d="M120 28h80l44 380H76z"/><path fill="var(--sun)" d="M116 24h88v8h-88z"/><path fill="var(--floor)" d="M0 404h320v36H0z"/><path fill="var(--sun)" d="M0 402h320v9H0z"/><path fill="var(--ink)" d="M4 402h14l-9 9H-5zm28 0h14l-9 9H23zm28 0h14l-9 9H51zm28 0h14l-9 9H79zm28 0h14l-9 9h-14zm28 0h14l-9 9h-14zm28 0h14l-9 9h-14zm28 0h14l-9 9h-14zm28 0h14l-9 9h-14zm28 0h14l-9 9h-14zm28 0h14l-9 9h-14zm28 0h14l-9 9h-14z"/><ellipse cx="160" cy="406" rx="92" ry="8" opacity=".45"/></g>
<rect v-if="crop" x="92" y="44" width="136" height="136" fill="var(--bay-2)"/>
<g v-if="level>10" class="u-line u-pl"><path d="M92 146V92q0-16 17-16t17 16v54zM194 146V92q0-16 17-16t17 16v54z"/><path class="u-or" d="M92 104h34v13H92zM194 104h34v13h-34z"/></g>
<g class="u-line"><g class="u-frame"><path d="M150 112h20v26h-20z"/><path d="M116 134h88l-10 56h-68z"/><path d="M147 186h26v44h-26z"/><path d="M136 196h48M138 208h44M140 220h40"/><path d="M126 228h68l-8 22h-52z"/></g></g>
<unit-half :n="level"/><g transform="matrix(-1 0 0 1 320 0)"><unit-half :n="level"/></g>
<g v-if="level>8" class="u-line u-pl"><path d="M132 190h56l-5 36q-1 5-6 5h-34q-5 0-6-5z"/><path class="u-thin" d="M136 204h48M138 217h44"/></g>
<g v-if="level>7" class="u-line u-pl"><path d="M120 226h80l8 31q1 6-6 5l-26-4-4 14q-1 4-5 4h-14q-4 0-5-4l-4-14-26 4q-7 1-6-5z"/><path class="u-or" d="M150 226h20l-3 43h-14z"/></g>
<g v-if="level>0" class="u-line u-pl"><path d="M108 138q0-10 10-10h84q10 0 10 10l-7 44q-2 12-13 12h-64q-11 0-13-12z"/><path class="u-or" d="M112 131h32l9 21-37 8-6-20zM208 131h-32l-9 21 37 8 6-20z"/></g>
<g class="u-line"><circle cx="160" cy="171" r="16" fill="var(--sun)"/><text x="160" y="177" text-anchor="middle" class="u-num">03</text></g>
<g class="u-line"><path class="u-frame-f" d="M139 62h42q15 0 15 15v25q0 17-17 17h-38q-17 0-17-17V77q0-15 15-15z"/><path class="u-frame-f" d="M160 62V48"/><circle cx="160" cy="45" r="5" fill="var(--sun)"/>
<g v-if="level>1" class="u-pl"><path d="M160 54q40 0 42 33l1 17q0 5-5 5h-5V88h-66v21h-5q-5 0-5-5l1-17q2-33 42-33z"/><path class="u-or" d="M151 46q9-8 18 0l3 32h-24z"/><path d="M142 112h36l-6 12h-24z"/></g>
<g v-if="level>11"><rect x="110" y="80" width="17" height="34" rx="8" fill="var(--sun)"/><rect x="193" y="80" width="17" height="34" rx="8" fill="var(--sun)"/><circle cx="160" cy="69" r="8" fill="var(--sun)"/></g>
<rect x="128" y="84" width="64" height="25" rx="11" fill="#10201d"/><g class="u-eyes"><rect x="140" y="89" width="11" height="15" rx="5.5"/><rect x="169" y="89" width="11" height="15" rx="5.5"/></g></g></svg>`,
};

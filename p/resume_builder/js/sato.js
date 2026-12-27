// Editor Sato: messy hair, round glasses, red pencil. Seen only where there is nothing to read yet.
const PROPS = {
  hello: `<g transform="rotate(-7 78 190)"><path class="w" d="M34 142h82v104H34z"/><path class="l" d="M44 160h40M44 174h60M44 186h54M44 198h60M44 210h38"/><path class="red" d="M44 224q14-9 28 0t28 0"/></g>
    <path class="w" d="M108 206q-13-7-22 0l-4 9q-3 9 7 10l22 4 9-12z"/><path class="l" d="M84 213l12 3M83 220l13 2"/>`,
  post: `<g transform="rotate(5 78 190)"><path class="w" d="M30 150h92v66H30z"/><path class="l" d="M30 150l46 36 46-36"/><path class="r" d="M98 192h15v16H98z"/></g><g transform="rotate(-6 78 190)"><path class="w" d="M34 170h92v62H34z"/><path class="l" d="M34 170l46 34 46-34"/><circle class="r" cx="80" cy="206" r="8"/></g>
    <path class="w" d="M132 214q-13-8-21-1l-4 9q-2 9 7 9l22 4 9-10z"/><path class="l" d="M109 220l11 3M109 227l12 2"/>`,
  note: `<g transform="rotate(-4 78 200)"><path class="k" d="M38 158h78v84H38z"/><path class="w" d="M46 154h74v82H46z"/><path class="l" d="M58 172h48M58 184h40M58 196h48M58 208h30M46 166h-7M46 180h-7M46 194h-7M46 208h-7M46 222h-7"/><path class="red" d="M58 220l6 6 12-14"/></g>
    <path class="w" d="M124 210q-13-7-21 0l-4 9q-2 9 7 9l22 4 9-11z"/><path class="l" d="M101 217l11 3M101 224l12 2"/>`,
};
export const Sato = {
  props: { mood: String },
  template: `<svg class="satoart" viewBox="0 0 280 260" role="img" aria-label="Editor Sato, with round glasses, a red tie and a pencil behind one ear"><defs><pattern id="tone" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="3" cy="3" r="1.25"/></pattern><clipPath id="frame"><path d="M6 14L274 4v246L6 254z"/></clipPath></defs>
  <g clip-path="url(#frame)"><path class="p" d="M0 0h280v260H0z"/><g class="rays"><path d="M170 100L300-30v34zM170 100L300 40v22zM170 100L300 96v10zM170 100L210-40h26zM170 100L150-40h12zM170 100L70-40h30zM170 100L-20-10v22zM170 100L-20 60v14zM170 100L-20 118v8z"/></g>
  <!-- shoulders and shirt --><path class="w" d="M96 262c2-40 14-62 44-70l24-7h22l24 7c32 9 44 32 48 70z"/><path fill="url(#tone)" d="M222 196c24 10 33 32 36 66h-34c4-24 4-44-2-66z"/><path class="l" d="M222 212c5 16 5 32 2 50M126 214c-5 14-6 30-5 48"/>
  <!-- neck --><path class="w" d="M158 162h34v28l-17 16-17-16z"/><path fill="url(#tone)" d="M158 166h34v10q-17 12-34 2z"/>
  <!-- collar and tie --><path class="w" d="M157 182l18 22-20 16-12-28zM193 182l-18 22 20 16 12-28z"/><path class="r" d="M168 205h14l4 10-6 8 9 40h-28l9-40-6-8z"/>
  <!-- ears --><path class="w" d="M124 116q-13-4-11 11 2 15 15 14zM224 116q13-4 11 11-2 15-15 14z"/>
  <!-- face --><path class="w" d="M124 92q-2 34 7 52 8 16 26 25 17 8 34 0 18-9 26-25 9-18 7-52z"/>
  <!-- hair --><path class="k" d="M120 124q-15-30-3-54-7 0-14 5 4-20 22-28-4-6-12-8 20-8 34 1 6-14 23-17-3 7-1 12 18-9 38 1-7 2-9 7 22 6 28 28-5-3-10-3 13 24 2 56l-7 2q0-22-8-36-3 10-10 15 1-12-3-20-10 14-30 18 5-6 6-12-16 12-34 13-6 8-6 22z"/>
  <path class="hl" d="M140 50q12-9 27-9M197 47q12 4 18 15"/>
  <!-- pencil behind the ear --><g transform="rotate(-24 228 106)"><path class="r" d="M196 101h52v10h-52z"/><path class="w" d="M196 101l-13 5 13 5z"/><path class="k" d="M187 104.500l-4 1.500 4 1.500z"/><path class="w" d="M248 101h6v10h-6z"/></g>
  <!-- brows, glasses, eyes --><path class="b" d="M136 104q11-7 23-2M189 102q12-5 23 2"/><g class="g"><circle cx="150" cy="124" r="18"/><circle cx="198" cy="124" r="18"/><path d="M168 121q6-5 12 0M132 120l-9-3M216 120l9-3"/></g>
  <path class="k" d="M150 115c5 0 7 5 7 10s-2 9-7 9-7-4-7-9 2-10 7-10zM198 115c5 0 7 5 7 10s-2 9-7 9-7-4-7-9 2-10 7-10z"/><path class="eye" d="M153 118a2.600 2.600 0 1 1-.1 0zM201 118a2.600 2.600 0 1 1-.1 0z"/><path class="l" d="M142 116q8-5 16 0M190 116q8-5 16 0"/>
  <!-- nose, smile, chin --><path class="l" d="M175 134l-4 9h5"/><path class="b2" d="M160 153q14 10 29-1"/><path class="l" d="M168 163h11"/><path class="l" d="M133 142l5 3M136 137l6 4M208 145l6-4M205 141l6-4"/>
  <!-- arm --><path class="w" d="M104 262c-3-14-2-26 5-37l24-9c10 14 10 32 6 46z"/><path class="l" d="M109 226q12 5 24-8M107 233q14 5 28-7"/><!-- prop --></g><path class="fr" d="M6 14L274 4v246L6 254z"/></svg>`,
};
// The prop is part of the drawing, so each mood gets its own template.
const make = mood => ({ template: Sato.template.replace('<!-- prop -->', PROPS[mood]) });
Sato.components = Object.fromEntries(Object.keys(PROPS).map(m => ['art-' + m, make(m)]));
Sato.template = `<component :is="'art-'+mood"/>`;

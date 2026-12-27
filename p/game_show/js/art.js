// Original drawings, all inline SVG. Baron Bling hosts; the marks tell teams apart without relying on color.
const face = {
  hi: '<path d="M176 178q24 20 48 0q-6 20-24 20t-24-20z" fill="#7b1512"/><path d="M181 181q19 9 38 0l-3 6q-16 5-32 0z" fill="#fff"/>',
  win: '<path d="M170 176q30 14 60 0q-3 34-30 34t-30-34z" fill="#7b1512"/><path d="M176 181q24 9 48 0l-3 8q-21 5-42 0z" fill="#fff"/><path d="M184 203q16-12 32 0q-7 7-16 7t-16-7z" fill="#f08a7c"/>',
  oops: '<path d="M180 190q10-10 20-2t20-2" fill="none" stroke-width="5"/>',
};
const eyes = {
  hi: '<ellipse cx="176" cy="130" rx="7" ry="10" fill="#14182e" stroke="none"/><ellipse cx="224" cy="130" rx="7" ry="10" fill="#14182e" stroke="none"/><circle cx="179" cy="126" r="2.6" fill="#fff" stroke="none"/><circle cx="227" cy="126" r="2.6" fill="#fff" stroke="none"/><path d="M162 106q13-11 27-4M211 102q14-7 27 4" fill="none" stroke-width="7"/>',
  win: '<path d="M166 133q10-14 20 0M214 133q10-14 20 0" fill="none" stroke-width="5"/><path d="M160 102q14-13 28-5M212 97q14-8 28 5" fill="none" stroke-width="7"/>',
  oops: '<ellipse cx="176" cy="132" rx="6" ry="8" fill="#14182e" stroke="none"/><ellipse cx="224" cy="132" rx="6" ry="8" fill="#14182e" stroke="none"/><path d="M162 112q13-12 27-14M211 98q16 2 27 14" fill="none" stroke-width="7"/><path d="M262 118q12 17 0 22q-12-5 0-22z" fill="#bfe3e0"/>',
};
const arms = {
  hi: ['M166 238Q122 262 92 226', 82, 210, 'M234 238Q288 262 300 214', 303, 196],
  win: ['M166 238Q112 226 86 172', 80, 154, 'M234 238Q290 232 306 186', 310, 168],
  oops: ['M166 238Q124 276 140 304', 148, 314, 'M234 238Q284 270 296 236', 299, 218],
};
export const Baron = {
  props: { mood: { type: String, default: 'hi' } },
  setup: props => ({ parts: () => { const m = face[props.mood] ? props.mood : 'hi', a = arms[m]; return { face: face[m], eyes: eyes[m], a }; } }),
  // The drawing is assembled from the fixed strings above, never from anything a person typed.
  render() {
    const { h } = Baron; const p = this.parts(), a = p.a;
    return h('svg', { class: 'baron', viewBox: '0 0 400 400', 'aria-hidden': 'true', focusable: 'false', 'data-mood': this.mood }, [
      ...Baron.parse(`<defs><pattern id="gsdot" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><circle cx="4.5" cy="4.5" r="2.5" fill="#7b1512"/></pattern><pattern id="gsdot2" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><circle cx="4.5" cy="4.5" r="2.3" fill="#d98c00"/></pattern></defs>
<g stroke="#14182e" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
<path d="M150 214Q62 226 8 372q28-14 50 6q24-22 50 2q24-22 46 0h92q22-22 46 0q26-24 50-2q22-20 50-6Q338 226 250 214z" fill="#d9362b"/>
<path d="M8 372q28-14 50 6q24-22 50 2l14-60Q60 300 60 268Q28 316 8 372zM392 372q-28-14-50 6q-24-22-50 2l-14-60q62-20 62-52q32 48 52 104z" fill="url(#gsdot)" stroke="none"/>
<path d="M172 216Q120 268 108 380q24-22 46 0h92q22-22 46 0Q280 268 228 216z" fill="#ffc629"/>
<path d="M150 260q-24 50-28 112q14-10 32 6l12-110zM250 260q24 50 28 112q-14-10-32 6l-12-110z" fill="url(#gsdot2)" stroke="none"/>
<path d="M150 226Q104 196 104 96q34 34 66 58l30 62zM250 226q46-30 46-130q-34 34-66 58l-30 62z" fill="#d9362b"/>
<path d="M152 214Q122 184 116 126q26 26 52 42zM248 214q30-30 36-88q-26 26-52 42z" fill="#ffc629"/>
<path d="M176 318l-6 50h26l4-34l4 34h26l-6-50z" fill="#2b3157"/>
<path d="M172 366q-34 2-40 20h64v-20zM228 366q34 2 40 20h-64v-20z" fill="#14182e"/>
<path d="M160 222q40-22 80 0l-10 104h-60z" fill="#0b6e78"/>
<path d="M182 216l18 50l18-50z" fill="#fff5df"/>
<path d="M174 300h52" fill="none"/><circle cx="200" cy="284" r="4" fill="#ffc629" stroke-width="3"/><circle cx="200" cy="312" r="4" fill="#ffc629" stroke-width="3"/>
</g>`),
      ...Baron.parse(`<g stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${a[0]}" stroke="#14182e" stroke-width="36"/><path d="${a[0]}" stroke="#0b6e78" stroke-width="24"/><path d="${a[3]}" stroke="#14182e" stroke-width="36"/><path d="${a[3]}" stroke="#0b6e78" stroke-width="24"/></g>
<g stroke="#14182e" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
<g transform="translate(${a[1]} ${a[2]})"><path d="M-14 12q-10-16-2-28q4-6 8 0l2 8l-2-24q1-8 7-7t7 8l2 20l5-16q4-7 9-4t3 10l-4 22q-3 18-16 19t-19-8z" fill="#fff"/></g>
<g transform="translate(${a[4]} ${a[5]}) rotate(14)"><path d="M-7 -8l-4 46h16l4-46z" fill="#5b6284"/><circle cx="1" cy="-24" r="18" fill="#c9cfe4"/><path d="M-14 -30q15 10 30 0M-16 -20q16 10 34 0M1 -42v36" fill="none" stroke-width="3"/><path d="M-16 4q-4 20 12 22t24-8q4-14-6-16t-30 2z" fill="#fff"/><path d="M-6 14h14" fill="none" stroke-width="4"/></g>
<path d="M146 122q-16-4-14 14t18 16zM254 122q16-4 14 14t-18 16z" fill="#e9a877"/>
<path d="M146 108q0-46 54-46t54 46q4 52-10 78q-16 30-44 30t-44-30q-14-26-10-78z" fill="#f4bd8d"/>
<path d="M141 128Q128 60 164 44Q150 26 180 20Q206 -4 250 12Q296 14 290 54Q286 84 256 82Q264 100 259 128Q250 120 250 100Q214 92 178 98Q152 102 150 108Q150 122 141 128z" fill="#14182e"/>
<path d="M170 50Q200 18 246 28Q272 34 266 54Q260 68 244 60Q238 52 248 48" fill="none" stroke="#fff5df" stroke-width="7"/>
${p.eyes}
<circle cx="224" cy="130" r="20" fill="#bfe3e0" fill-opacity=".18" stroke="#d98c00" stroke-width="6"/><path d="M243 138q18 40-8 92" fill="none" stroke="#d98c00" stroke-width="3" stroke-dasharray="1 7"/>
<path d="M190 146q10-16 20 0q10 14-10 16t-10-16z" fill="#e9a877" stroke-width="5"/>
${p.face}
<path d="M200 168q-14-12-32-2q-12 8-24-2q-2 22 20 22q24 0 36-14q12 14 36 14q22 0 20-22q-12 10-24 2q-18-10-32 2z" fill="#14182e" stroke-width="3"/>
<path d="M200 226l-32-18q-10 18 0 36zM200 226l32-18q10 18 0 36z" fill="#ffc629"/><circle cx="200" cy="226" r="9" fill="#d9362b"/>
<path d="M174 246q26 22 52 0" fill="none" stroke="#d9362b" stroke-width="7"/><circle cx="200" cy="270" r="17" fill="#ffc629" stroke-width="5"/><path d="M200 259l3.500 7l8 1l-6 5l2 8l-7.500-4l-7.500 4l2-8l-6-5l8-1z" fill="#d9362b" stroke="none"/>
</g>`)]);
  },
};
// Turns the fixed drawing text into Vue nodes, so no raw HTML is ever injected into the page.
Baron.setVue = h => { Baron.h = h; };
Baron.parse = text => {
  const doc = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${text}</svg>`, 'image/svg+xml');
  const walk = n => Baron.h(n.tagName, Object.fromEntries([...n.attributes].map(a => [a.name, a.value])), [...n.children].map(walk));
  return [...doc.documentElement.children].map(walk);
};
const marks = {
  star: '<path d="M12 1l3.200 7 7.800.900-5.800 5.200 1.600 7.700L12 18l-6.800 3.800 1.600-7.700L1 8.900 8.800 8z"/>',
  bolt: '<path d="M14 1L4 14h6l-2 9 12-14h-7z"/>',
  moon: '<path d="M15 1a11 11 0 1 0 7 15A9 9 0 0 1 15 1z"/>',
  ring: '<path fill-rule="evenodd" d="M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22zm0 6a5 5 0 1 1 0 10 5 5 0 0 1 0-10z"/>',
  flag: '<path d="M4 1h3v2h14l-4 6 4 6H7v8H4z"/>',
  drop: '<path d="M12 1c5 7 8 10 8 14a8 8 0 0 1-16 0c0-4 3-7 8-14z"/>',
  yes: '<path d="M9 21L1 13l3.500-3.500L9 14 19.500 3.500 23 7z"/>',
  no: '<path d="M5 2l7 7 7-7 3 3-7 7 7 7-3 3-7-7-7 7-3-3 7-7-7-7z"/>',
  coin: '<path fill-rule="evenodd" d="M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22zm0 4l2 4.500 5 .500-3.700 3.200 1.100 4.800-4.400-2.600L7.600 18l1.100-4.800L5 10l5-.500z"/>',
};
export const Mark = { props: { name: String }, render() { return Baron.h('svg', { class: 'mark', viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false', fill: 'currentColor' }, Baron.parse(marks[this.name] || marks.star)); } };

// Mika and her booth. Original artwork, drawn as SVG. Her face follows what the studio is doing.
import { computed } from '../../shared/vue.js';
import { studio } from './studio.js';
export const Mika = {
  props: { mood: String },
  setup: props => ({ pose: computed(() => ({ listen: 'hear', record: 'hear', asking: 'hear', voice: 'talk', playback: 'hear' })[studio.phase] ?? (props.mood || 'rest')), air: computed(() => ['listen', 'record'].includes(studio.phase)) }),
  template: `<svg class="mika" :class="['is-'+pose, air?'air':'']" viewBox="0 0 400 460" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
<defs>
  <linearGradient id="mk-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1830"/><stop offset=".7" stop-color="#1d4a62"/><stop offset="1" stop-color="#d9775a"/></linearGradient>
  <radialGradient id="mk-lamp" cx=".5" cy=".1" r=".9"><stop offset="0" stop-color="#ffb84d" stop-opacity=".34"/><stop offset="1" stop-color="#ffb84d" stop-opacity="0"/></radialGradient>
  <linearGradient id="mk-coat" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffc65c"/><stop offset="1" stop-color="#dd8a2b"/></linearGradient>
  <linearGradient id="mk-hair" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f6f78"/><stop offset="1" stop-color="#113c4c"/></linearGradient>
  <clipPath id="mk-win"><rect x="34" y="34" width="332" height="250" rx="16"/></clipPath>
  <clipPath id="mk-eyes"><ellipse cx="177" cy="222" rx="12.5" ry="15.5"/><ellipse cx="229" cy="222" rx="12.5" ry="15.5"/></clipPath>
</defs>
<rect width="400" height="460" fill="#141b2b"/>
<g clip-path="url(#mk-win)"><rect x="34" y="34" width="332" height="250" fill="url(#mk-sky)"/>
  <path fill="#ffe9bd" transform="translate(-16 -8)" d="M300 62a22 22 0 1 1-20 33 19 19 0 0 0 20-33z"/>
  <g fill="#ffe9bd"><circle cx="76" cy="66" r="1.6"/><circle cx="122" cy="96" r="1.2"/><circle cx="162" cy="58" r="1.5"/><circle cx="250" cy="70" r="1.3"/><circle cx="346" cy="128" r="1.4"/><circle cx="60" cy="122" r="1.2"/></g>
  <path fill="#17405a" d="M34 230v-44h26v-22h30v30h22v-52h34v60h30v-34h26v26h30v-60h12v-14h6v14h14v54h26v-30h34v42h32v-22h30v80H34z"/>
  <path fill="#0c2236" d="M34 290v-62h20v-20h34v34h26v-18h30v36h112v-46h28v24h24v-40h32v34h26v62z"/>
  <g fill="#ffcf7a"><path d="M60 216h6v7h-6zM74 216h6v7h-6zM60 232h6v7h-6zM120 232h6v7h-6zM316 210h6v7h-6zM330 210h6v7h-6zM330 226h6v7h-6zM264 224h6v7h-6zM298 232h6v7h-6z"/></g><g fill="#5fe3c9"><path d="M96 172h5v6h-5zM122 156h5v6h-5zM134 170h5v6h-5zM302 180h5v6h-5zM336 172h5v6h-5z"/></g></g>
<rect x="34" y="34" width="332" height="250" rx="16" fill="none" stroke="#34435f" stroke-width="8"/>
<rect width="400" height="460" fill="url(#mk-lamp)"/>
<g class="sign"><rect x="50" y="138" width="78" height="60" rx="10" fill="#1a1216" stroke="#5b3036" stroke-width="3"/><g class="tube" fill="none" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="79" cy="156" rx="7" ry="8"/><path d="M92 164v-16l11 16v-16"/><path d="M61 188l6-15 6 15M63.500 183h7M82 173v15M93 188v-15h6a4.300 4.300 0 0 1 0 8.600h-6m6 0l6 6.400"/></g></g>
<g class="body">
  <path fill="url(#mk-hair)" d="M203 116c-59 0-86 42-85 98 0 40-8 58-15 74 26 14 60 12 74 4h54c18 8 50 8 73-6-9-16-14-34-14-72 1-56-28-98-87-98z"/>
  <path fill="#f3bb98" d="M184 262h38v44q-19 18-38 0z"/><path fill="#d9946f" d="M184 268q18 17 38 2v14q-20 13-38 0z"/>
  <path fill="url(#mk-coat)" d="M66 460c2-78 28-122 92-140l26-16 19 22 19-22 28 16c62 18 86 62 90 140z"/>
  <path fill="#eef3ee" d="M184 302l19 24 19-24 10 10-29 70-29-70z"/><path fill="#1b8a86" d="M178 326l25 14 25-14-25 62z"/>
  <path fill="#ffdb94" d="M184 300l-34 22 20 40 33-32zM222 300l34 22-20 40-33-32z"/><path fill="none" stroke="#b56c1e" stroke-width="2.500" stroke-linecap="round" d="M203 334v126M116 396c6 20 8 40 8 64M292 396c-6 20-8 40-8 64"/>
  <g><circle cx="262" cy="398" r="13" fill="#12313f"/><path d="M255 398h3v-5h3v10h3v-13h3v11h3" fill="none" stroke="#5fe3c9" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>
  <g class="head">
    <path fill="#ffd2b3" d="M146 204c0-42 24-66 57-66s57 24 57 66c0 36-16 62-41 73q-16 7-32 0c-25-11-41-37-41-73z"/>
    <path fill="#f0b08d" opacity=".55" d="M146 204c0-42 24-66 57-66s57 24 57 66l-2 12c-10-24-22-36-32-44-20 18-50 26-78 44z"/>
    <g fill="#ff8d78" opacity=".5"><ellipse cx="163" cy="244" rx="10" ry="5.500"/><ellipse cx="243" cy="244" rx="10" ry="5.500"/></g>
    <g class="eyes"><g fill="#fffaf2"><ellipse cx="177" cy="222" rx="12.500" ry="15.500"/><ellipse cx="229" cy="222" rx="12.500" ry="15.500"/></g>
      <g clip-path="url(#mk-eyes)"><g class="iris"><g fill="#c76a1f"><ellipse cx="179" cy="224" rx="9" ry="12"/><ellipse cx="227" cy="224" rx="9" ry="12"/></g><g fill="#3a1c14"><ellipse cx="179" cy="223" rx="5" ry="7.500"/><ellipse cx="227" cy="223" rx="5" ry="7.500"/></g><g fill="#fff"><circle cx="183" cy="217" r="3.400"/><circle cx="231" cy="217" r="3.400"/><circle cx="175" cy="230" r="1.700"/><circle cx="223" cy="230" r="1.700"/></g></g></g>
      <path fill="none" stroke="#17303d" stroke-width="4" stroke-linecap="round" d="M162 217q4-13 16-12 10 1 13 11M215 216q3-10 13-11 12-1 16 12"/><path fill="none" stroke="#17303d" stroke-width="2.600" stroke-linecap="round" d="M163 215l-5-5M243 215l5-5"/></g>
    <path class="shut" fill="none" stroke="#17303d" stroke-width="4" stroke-linecap="round" d="M164 222q13 11 26 0M216 222q13 11 26 0"/>
    <path fill="none" stroke="#1a4c58" stroke-width="3.600" stroke-linecap="round" d="M166 196q10-6 20-2M220 194q10-4 20 2"/>
    <path fill="none" stroke="#d98a69" stroke-width="2.600" stroke-linecap="round" d="M202 236q3 4 5 1"/>
    <path class="m-rest" fill="none" stroke="#a83f36" stroke-width="3.200" stroke-linecap="round" d="M190 254q13 9 26 0"/>
    <g class="m-open"><path fill="#8c2f2c" d="M189 251q14 5 28 0-2 18-14 18t-14-18z"/><path fill="#ff8f80" d="M195 263q8-6 16 0-3 6-8 6t-8-6z"/></g>
    <path fill="url(#mk-hair)" d="M203 124c-42 0-69 27-68 78l1 26c8-6 12-16 13-28 20-4 40-16 50-31 4 12 24 24 58 30 1 13 6 23 14 30l1-27c1-51-27-78-69-78z"/>
    <path fill="#ff7a68" d="M212 125c-8 12-10 28-6 46 8 9 17 15 27 19-9-20-11-44-3-61q-9-4-18-4z"/>
    <path fill="none" stroke="#3fa1a3" stroke-width="3" stroke-linecap="round" opacity=".7" d="M156 152q14-16 34-18M250 146q12 12 14 30"/>
    <path fill="none" stroke="#0f1626" stroke-width="15" stroke-linecap="round" d="M134 214c-8-68 24-106 69-106s77 38 69 106"/><path fill="none" stroke="#ffb84d" stroke-width="5" stroke-linecap="round" d="M142 170c10-34 33-52 61-52s51 18 61 52"/>
    <g><rect x="117" y="194" width="27" height="56" rx="13" fill="#ffb84d"/><rect x="110" y="202" width="16" height="40" rx="8" fill="#0f1626"/><rect x="262" y="194" width="27" height="56" rx="13" fill="#ffb84d"/><rect x="280" y="202" width="16" height="40" rx="8" fill="#0f1626"/><circle class="led" cx="118" cy="222" r="3.500"/><circle class="led" cx="288" cy="222" r="3.500"/></g>
  </g>
  <g class="hand" transform="translate(-34 -26) rotate(-7 312 312)"><path fill="url(#mk-coat)" d="M300 460c30-40 42-92 30-150l-34 6c4 50-6 92-34 144z"/><path fill="#ffdb94" d="M294 312l38-6 3 18-38 7z"/><path fill="#ffd2b3" d="M297 314c-4-14-8-26-6-40 1-6 6-6 8-1l3 13-2-34c0-7 9-7 10 0l3 28 2-32c0-7 9-7 9 0v34l5-24c2-6 9-4 8 2-1 20-1 36-9 50z"/></g>
</g>
<g><path fill="none" stroke="#54658a" stroke-width="7" stroke-linecap="round" d="M20 420l30-104 68 22"/><circle cx="50" cy="316" r="8" fill="#8d9dbd"/>
  <g transform="rotate(16 142 342)"><rect x="112" y="318" width="60" height="42" rx="20" fill="#2a3752"/><path d="M151 319h2a20 21 0 0 1 0 41h-2z" fill="#a9b7d3"/><path d="M158 321v37M165 325v29" stroke="#5d6d8f" stroke-width="2"/><rect x="122" y="334" width="20" height="9" rx="4.500" class="led"/></g></g>
<path fill="#1d273c" d="M0 424h400v36H0z"/><path fill="#ffb84d" opacity=".5" d="M0 424h400v2H0z"/><g fill="#54658a"><path d="M196 434h4v18h-4zM216 434h4v18h-4zM236 434h4v18h-4zM256 434h4v18h-4z"/></g><g fill="#ff7a68"><path d="M192 446h12v5h-12zM212 437h12v5h-12z"/></g><g fill="#5fe3c9"><path d="M232 442h12v5h-12zM252 436h12v5h-12z"/></g>
</svg>`,
};

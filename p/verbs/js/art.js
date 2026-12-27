// Original drawings for the time line: three eras, and Dot the courier robot. Fixed text, no user content.
const I = '#17203a';
export const SCENES = {
  past: `<svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
<rect width="400" height="260" fill="#f6bd6b"/><path d="M0 0h400v70C300 96 210 52 120 78 70 92 30 84 0 74z" fill="#f29d4b"/>
<circle cx="292" cy="82" r="42" fill="#fff0c2"/><circle cx="292" cy="82" r="57" fill="none" stroke="#fff0c2" stroke-width="5" stroke-dasharray="4 19" stroke-linecap="round"/>
<path d="M0 168c60-34 112-22 170-6 70 18 140-18 230 2v96H0z" fill="#e08a3e"/>
<g stroke="${I}" stroke-width="3.5" stroke-linejoin="round"><path d="M20 210h176v-24h-22v-24h-22v-24h-22v-22H86v22H64v24H42v24H20z" fill="#c45a2a"/><path d="M108 116h22v22h22v24h22v24h22v24h-88z" fill="#9c3f1a" stroke="none"/><path d="M96 210V120h24v90" fill="#f0b067"/><path d="M96 134h24M96 148h24M96 162h24M96 176h24M96 192h24" stroke-width="2.5" fill="none"/><path d="M98 116v-13h20v13" fill="#17203a"/></g>
<g stroke="${I}" stroke-width="3.5" stroke-linejoin="round" fill="#fbe3b4"><path d="M262 210v-66h16v66zM318 210v-66h16v66z"/><path d="M252 144v-14h92v14z"/><path d="M250 130l48-26 48 26z" fill="#f4cf8e"/><path d="M356 210v-34l8 5 8-9v38z"/><path d="M270 150v56M326 150v56" fill="none" stroke-width="2"/></g>
<path d="M218 210c3-28 0-44-6-60" fill="none" stroke="${I}" stroke-width="7" stroke-linecap="round"/><path d="M218 210c3-28 0-44-6-60" fill="none" stroke="#8a4a22" stroke-width="3"/><g fill="#5f7d3a" stroke="${I}" stroke-width="3" stroke-linejoin="round"><path d="M212 152c-18-14-34-10-42 4 16-4 28-2 42-4z"/><path d="M212 152c16-16 34-14 44 0-18-4-30 0-44 0z"/><path d="M212 152c-8-20-2-32 10-38 0 16-4 26-10 38z"/></g>
<path d="M0 210h400v50H0z" fill="#8f3d17"/></svg>`,
  present: `<svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
<rect width="400" height="260" fill="#8ad6cf"/><g fill="#d9f5ee"><path d="M30 62c4-18 30-20 36-6 14-6 28 4 24 18H28c-10-2-8-12 2-12z"/><path d="M286 46c4-16 26-18 32-4 14-6 26 4 22 16h-58c-8-2-6-12 4-12z"/></g>
<path d="M0 176c50-30 90-26 140-8 60 22 160-32 260-2v94H0z" fill="#4fb3a5"/>
<g stroke="${I}" stroke-width="3.5" stroke-linejoin="round"><path d="M34 210v-62l34-28 34 28v62z" fill="#fff6df"/><path d="M26 152l42-36 42 36" fill="none" stroke-width="8" stroke-linecap="round"/><path d="M60 210v-30h18v30z" fill="#d6472b"/><path d="M46 156h14v14H46zM78 156h14v14H78z" fill="#ffd45c"/>
<path d="M122 210V84h40v126z" fill="#f3efe2"/><path d="M116 86l26-36 26 36z" fill="#d6472b"/><circle cx="142" cy="108" r="14" fill="#fff"/><path d="M142 100v8l6 4" fill="none" stroke-linecap="round"/><path d="M134 140h16v20h-16z" fill="#ffd45c"/>
<path d="M262 210v-94h58v94z" fill="#2f8f86"/><path d="M256 116h70v-12h-70z" fill="#fff6df"/><path d="M272 128h14v14h-14zM296 128h14v14h-14zM272 152h14v14h-14zM296 152h14v14h-14z" fill="#d9f5ee"/><path d="M282 210v-28h18v28z" fill="#17203a"/>
<path d="M334 210v-52h44v52z" fill="#ffb43d"/><path d="M328 158h56l-7-17h-42z" fill="#fff"/><path d="M342 141l-3 17M356 141v17M370 141l3 17" fill="none" stroke="#d6472b" stroke-width="5"/><path d="M342 170h28v18h-28z" fill="#d9f5ee"/></g>

<path d="M0 210h400v50H0z" fill="#0b6e67"/></svg>`,
  future: `<svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
<rect width="400" height="260" fill="#25348f"/><path d="M0 0h400v96C320 132 260 74 170 104 100 128 40 110 0 92z" fill="#182262"/>
<g fill="#fff"><circle cx="34" cy="36" r="2.5"/><circle cx="92" cy="70" r="2"/><circle cx="140" cy="28" r="3"/><circle cx="206" cy="58" r="2"/><circle cx="246" cy="22" r="2.5"/><circle cx="372" cy="100" r="2.5"/><circle cx="188" cy="112" r="2"/><circle cx="22" cy="118" r="2"/></g>
<circle cx="312" cy="58" r="28" fill="#ff9166" stroke="${I}" stroke-width="3.5"/><path d="M290 46c14 6 30 6 45-1M287 64c16 7 34 6 51-2" stroke="#d6472b" stroke-width="5" fill="none"/><path d="M284 66c-20 12-24 20-14 21 20 3 78-20 92-36 6-9-2-11-18-6" fill="none" stroke="#ffe08a" stroke-width="6" stroke-linecap="round"/>
<path d="M0 180c70-26 120-8 190-10 70-2 130-26 210-4v94H0z" fill="#3f55c4"/>
<g stroke="${I}" stroke-width="3.5" stroke-linejoin="round"><path d="M18 210c0-74 104-74 104 0z" fill="#9fe6f5"/><path d="M44 210c0-20 6-60 26-56 20-4 26 36 26 56" fill="none" stroke-width="2.5"/><path d="M52 210v-22h14v22zM74 210v-34h16v34z" fill="#fff"/><path d="M34 176c6-12 14-17 22-20" stroke="#fff" fill="none" stroke-linecap="round"/>
<path d="M146 210l8-118c2-16 20-16 22 0l8 118z" fill="#e9edff"/><path d="M130 112c0-14 70-14 70 0s-70 14-70 0z" fill="#ff9166"/><path d="M165 80V52" stroke-linecap="round"/><circle cx="165" cy="50" r="5" fill="#ffe08a"/><path d="M158 140h14M157 158h16M155 176h20" fill="none"/>
<path d="M256 210v-70c0-24 40-24 40 0v70z" fill="#ffd45c"/><path d="M266 150h20M266 166h20M266 182h20" fill="none"/><path d="M314 210v-44h52v44z" fill="#e9edff"/><path d="M308 166c8-26 56-26 64 0z" fill="#46c2b4"/><path d="M332 210v-24h16v24z" fill="#17203a"/></g>
<path d="M296 160c20-26 46-34 104-34" fill="none" stroke="${I}" stroke-width="12"/><path d="M296 160c20-26 46-34 104-34" fill="none" stroke="#9fe6f5" stroke-width="5"/>
<path d="M0 210h400v50H0z" fill="#111a4d"/></svg>`,
};
/** mood: 'ready', 'happy' or 'oops'. The parcel is drawn separately, above the hands. */
export const EYES = {
  ready: '<ellipse cx="57" cy="58" rx="6" ry="8.5" fill="#8ff0e4"/><ellipse cx="85" cy="58" rx="6" ry="8.5" fill="#8ff0e4"/><circle cx="59" cy="55" r="2.2" fill="#fff"/><circle cx="87" cy="55" r="2.2" fill="#fff"/>',
  happy: '<path d="M49 61c3-9 13-9 16 0M77 61c3-9 13-9 16 0" fill="none" stroke="#8ff0e4" stroke-width="5" stroke-linecap="round"/>',
  oops: '<circle cx="57" cy="58" r="6.5" fill="none" stroke="#ffd45c" stroke-width="4"/><circle cx="85" cy="58" r="6.5" fill="none" stroke="#ffd45c" stroke-width="4"/>',
};
export const dot = (mood = 'ready') => `<svg viewBox="0 0 142 172" aria-hidden="true" focusable="false">
<g fill="none" stroke-linecap="round"><path d="M44 104C16 98 10 50 27 6M98 104c28-6 34-54 17-98" stroke="${I}" stroke-width="15"/><path d="M44 104C16 98 10 50 27 6M98 104c28-6 34-54 17-98" stroke="#ffb43d" stroke-width="8"/></g>
<path d="M44 92c-16 2-26 10-42 6 4 6 8 8 13 9-3 3-6 5-10 6 18 5 32-2 44-9z" fill="#e24b2c" stroke="${I}" stroke-width="3.5" stroke-linejoin="round"/>
<path d="M58 128l6 18M84 128l-6 18" stroke="${I}" stroke-width="8" stroke-linecap="round"/><circle cx="71" cy="150" r="19" fill="${I}"/><circle cx="71" cy="150" r="9" fill="#ffd45c"/><path d="M71 143v14M64 150h14" stroke="${I}" stroke-width="2.5"/>
<path d="M44 90h54c5 26 0 44-27 44S39 116 44 90z" fill="#fffaf0" stroke="${I}" stroke-width="4"/><path d="M49 92l40 34" stroke="${I}" stroke-width="12"/><path d="M49 92l40 34" stroke="#2b8f86" stroke-width="6"/><circle cx="58" cy="118" r="5" fill="#e24b2c" stroke="${I}" stroke-width="2.5"/>
<path d="M42 88c18 9 40 9 58 0v10c-18 9-40 9-58 0z" fill="#e24b2c" stroke="${I}" stroke-width="3.5" stroke-linejoin="round"/>
<circle cx="25" cy="60" r="9" fill="#ffb43d" stroke="${I}" stroke-width="4"/><circle cx="117" cy="60" r="9" fill="#ffb43d" stroke="${I}" stroke-width="4"/>
<rect x="27" y="30" width="88" height="58" rx="27" fill="#fffaf0" stroke="${I}" stroke-width="4"/><rect x="38" y="41" width="66" height="35" rx="17" fill="${I}"/>${EYES[mood] ?? EYES.ready}
<path d="M34 37C36 11 104 9 108 34c-24-6-50-5-74 3z" fill="#2b8f86" stroke="${I}" stroke-width="4" stroke-linejoin="round"/><path d="M82 29c16-3 34 0 45 9 3 4-1 7-5 6-14-5-28-6-42-4z" fill="#1c6b64" stroke="${I}" stroke-width="3.5" stroke-linejoin="round"/><circle cx="64" cy="24" r="6" fill="#ffd45c" stroke="${I}" stroke-width="3"/></svg>`;

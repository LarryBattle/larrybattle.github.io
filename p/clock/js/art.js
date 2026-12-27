// Original drawings: Tock the cat, the clocktower, and the train that shows how far along you are.
export const TockCat = {
  props: { mood: { type: String, default: 'calm' } },
  template: `<svg class="tock" viewBox="0 0 220 176" aria-hidden="true">
  <path d="M34 176C36 146 66 132 110 132s74 14 76 44Z" fill="#174a3f"/><path d="M84 134l26 30 26-30 8 6-34 36-34-36Z" fill="#b8321f"/><path d="M96 150l14 14 14-14" fill="none" stroke="#8e2415" stroke-width="3"/>
  <path d="M50 74C44 48 40 30 46 24c6-4 26 12 36 24Z" fill="#66717a"/><path d="M170 74c6-26 10-44 4-50-6-4-26 12-36 24Z" fill="#66717a"/><path d="M54 62c-4-14-5-24-3-28 5 1 13 8 19 15Z" fill="#e6a99a"/><path d="M166 62c4-14 5-24 3-28-5 1-13 8-19 15Z" fill="#e6a99a"/>
  <path d="M110 44c42 0 68 22 68 54 0 30-28 48-68 48S42 128 42 98c0-32 26-54 68-54Z" fill="#7b8790"/>
  <path d="M42 98l18 3M43 110l17-3M178 98l-18 3M177 110l-17-3" stroke="#56616a" stroke-width="5" stroke-linecap="round"/>
  <path d="M110 92c10 0 14 8 24 14 10 7 8 24-6 31-6 3-12 5-18 5s-12-2-18-5c-14-7-16-24-6-31 10-6 14-14 24-14Z" fill="#fbf3e2"/>
  <g v-if="mood==='happy'" fill="none" stroke="#1c2522" stroke-width="5" stroke-linecap="round"><path d="M66 100c4-9 16-9 20 0"/><path d="M134 100c4-9 16-9 20 0"/></g>
  <g v-else><ellipse cx="77" cy="97" rx="12.5" ry="13.5" fill="#f2b632"/><ellipse cx="143" cy="97" rx="12.5" ry="13.5" fill="#f2b632"/><g :transform="mood==='think'?'translate(4 -4)':''"><ellipse cx="77" cy="98" rx="6" ry="9.5" fill="#1c2522"/><ellipse cx="143" cy="98" rx="6" ry="9.5" fill="#1c2522"/><circle cx="80" cy="93" r="3" fill="#fff"/><circle cx="146" cy="93" r="3" fill="#fff"/></g></g>
  <path v-if="mood==='think'" d="M64 80l22 3M156 77l-22 6" stroke="#56616a" stroke-width="5" stroke-linecap="round"/>
  <path d="M103 108c3-2 11-2 14 0 1 4-4 8-7 8s-8-4-7-8Z" fill="#c4665a"/><path v-if="mood==='happy'" d="M96 119c4 5 11 4 14-2 3 6 10 7 14 2-1 12-8 15-14 15s-13-3-14-15Z" fill="#8e2f2a"/><path v-else d="M97 120c4 5 11 4 13-3 2 7 9 8 13 3" fill="none" stroke="#1c2522" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M70 116l-34-5M70 123l-32 5M150 116l34-5M150 123l32 5" stroke="#fbf3e2" stroke-width="2.5" stroke-linecap="round"/>
  <path d="M52 56C50 26 74 8 110 8s60 18 58 48c-20-9-38-12-58-12s-38 3-58 12Z" fill="#174a3f"/><path d="M52 56c0-7 1-13 3-18 16-8 35-12 55-12s39 4 55 12c2 5 3 11 3 18-20-9-38-12-58-12s-38 3-58 12Z" fill="#c8963e"/><path d="M56 60c14-9 34-13 54-13s40 4 54 13c-8 12-30 8-54 8s-46 4-54-8Z" fill="#0e302a"/>
  <circle cx="110" cy="31" r="14" fill="#fbfaf3" stroke="#7d5718" stroke-width="3.5"/><path d="M110 22v9l6 4" fill="none" stroke="#1c2522" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  <g><path d="M22 176c-3-18 6-28 20-28s23 10 20 28Z" fill="#7b8790"/><path d="M35 176v-12M49 176v-12" stroke="#56616a" stroke-width="3.5" stroke-linecap="round"/><path d="M158 176c-3-18 6-28 20-28s23 10 20 28Z" fill="#7b8790"/><path d="M171 176v-12M185 176v-12" stroke="#56616a" stroke-width="3.5" stroke-linecap="round"/></g></svg>`,
};
const bricks = []; for (let r = 0; r < 24; r++) for (let c = 0; c < 6; c++) if ((r * 7 + c * 5) % 6 < 2) bricks.push([80 + c * 56 + (r % 2 ? 26 : 0), 128 + r * 22]);
export const TowerArt = {
  setup: () => ({ bricks }),
  template: `<svg class="tower-art" viewBox="0 0 480 660" aria-hidden="true" preserveAspectRatio="xMidYMin meet">
  <path d="M240 0v34" stroke="#7d5718" stroke-width="5"/><circle cx="240" cy="12" r="7" fill="#c8963e"/><path d="M240 20h34l-8 8 8 8h-34Z" fill="#b8321f"/>
  <path d="M240 34C262 70 330 98 430 112H50C150 98 218 70 240 34Z" fill="#3f8574"/><path d="M240 34c-8 34-40 62-80 78M240 34c8 34 40 62 80 78M240 34v78" stroke="#2c6456" stroke-width="3" fill="none"/>
  <rect x="34" y="110" width="412" height="16" rx="3" fill="#c8963e"/><rect x="34" y="122" width="412" height="5" fill="#7d5718"/>
  <rect x="52" y="127" width="376" height="533" fill="#d8c9a8"/><rect x="52" y="127" width="22" height="533" fill="#c3b18a"/><rect x="406" y="127" width="22" height="533" fill="#c3b18a"/>
  <rect v-for="(b,i) in bricks" :key="i" :x="b[0]" :y="b[1]" width="34" height="12" rx="2" fill="#c9b78f"/>
  <rect x="40" y="520" width="400" height="12" rx="3" fill="#174a3f"/><rect x="40" y="532" width="400" height="5" fill="#c8963e"/>
  <g v-for="x in [104,204,304]" :key="x"><path :d="'M'+x+' 660v-62a36 36 0 0 1 72 0v62Z'" fill="#174a3f"/><path :d="'M'+(x+8)+' 660v-61a28 28 0 0 1 56 0v61Z'" fill="#f6cf7a"/><path :d="'M'+(x+36)+' 571v89M'+(x+8)+' 610h56'" stroke="#174a3f" stroke-width="5"/></g></svg>`,
};
export const TrainTrack = {
  props: { at: Number, stops: { type: Number, default: 8 }, results: { type: Array, default: () => [] } },
  template: `<div class="track" role="img" :aria-label="Math.min(at,stops)+' of '+stops+' departures done'"><div class="rail"><i v-for="n in stops" :key="n" :style="{left:n/stops*100+'%'}" :class="results[n-1]===1?'good':results[n-1]===0?'again':''"><svg v-if="results[n-1]!==undefined" viewBox="0 0 20 20"><path v-if="results[n-1]" d="M4 10l4 5 8-10"/><path v-else d="M15 7a6 6 0 1 0 1 5M15 3v5h-5"/></svg></i>
  <svg class="loco" :style="{left:Math.min(at,stops)/stops*100+'%'}" viewBox="0 0 132 70"><circle cx="104" cy="8" r="5" fill="#fff" opacity=".9"/><circle cx="92" cy="6" r="6" fill="#fff" opacity=".75"/><circle cx="78" cy="7" r="5" fill="#fff" opacity=".5"/>
  <rect x="8" y="16" width="38" height="8" rx="3" fill="#7d5718"/><path d="M12 24h32v28H12Z" fill="#174a3f"/><rect x="18" y="28" width="16" height="12" rx="2" fill="#f6cf7a"/><path d="M44 30h62a11 11 0 0 1 11 11v11H44Z" fill="#1f6152"/><path d="M58 30v22M96 30v22" stroke="#c8963e" stroke-width="3"/><path d="M68 30v-4a7 7 0 0 1 14 0v4Z" fill="#c8963e"/><path d="M98 30l-2-14h16l-2 14Z" fill="#1c2522"/><rect x="94" y="13" width="20" height="5" rx="2" fill="#c8963e"/><path d="M6 50h118l4 8H6Z" fill="#b8321f"/><circle cx="121" cy="42" r="4" fill="#f6cf7a"/>
  <g fill="#1c2522" stroke="#c8963e" stroke-width="2.5"><circle cx="24" cy="59" r="9"/><circle cx="52" cy="59" r="9"/><circle cx="80" cy="59" r="9"/><circle cx="106" cy="61" r="7"/></g><path d="M24 59h56" stroke="#e8c77a" stroke-width="3.5"/></svg></div></div>`,
};

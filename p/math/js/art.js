// Kazu the fox apprentice and Perry the ant. Drawn for this app as plain SVG.
import { h } from '../../shared/vue.js';
const INK = '#221a16', FUR = '#e2752a', CREAM = '#fff6e2', DARK = '#4a2a1c', RED = '#b8281c', GI = '#fffdf6', BLUE = '#2b4a63';
const brush = `<g><path d="M-5 0h10v150h-10z" fill="#d6a04e"/><path d="M-5 30h10M-5 84h10M-5 138h10" stroke-width="3"/><path d="M-9 -10h18v14h-18z" fill="${RED}"/><path d="M0 -62C15 -44 16 -26 10 -10H-10C-16 -26 -15 -44 0 -62Z" fill="${CREAM}"/><path d="M0 -62C10 -50 14 -38 13 -29C5 -35 -5 -23 -13 -30C-13 -40 -9 -51 0 -62Z" fill="${INK}"/></g>`;
const ARMS = {
  ready: [`<g transform="translate(6 92)">${brush}</g><path d="M98 170C66 172 36 184 12 192L18 220C50 218 80 216 98 206Z" fill="${GI}"/><circle cx="8" cy="206" r="15" fill="${DARK}"/>`, `<path d="M162 170C190 176 208 192 210 208L190 226C182 212 174 206 160 204Z" fill="${GI}"/><circle cx="194" cy="222" r="13" fill="${DARK}"/>`, ''],
  teach: [`<g transform="translate(-6 128) rotate(-34)">${brush}</g><path d="M98 170C74 170 48 176 28 178L30 206C56 208 80 208 98 204Z" fill="${GI}"/><circle cx="26" cy="192" r="15" fill="${DARK}"/>`, `<path d="M162 170C190 176 208 192 210 208L190 226C182 212 174 206 160 204Z" fill="${GI}"/><circle cx="194" cy="222" r="13" fill="${DARK}"/>`, ''],
  cheer: [`<g transform="translate(14 74) rotate(-10)">${brush}</g><path d="M100 172C66 168 32 138 18 112L42 96C58 118 82 140 104 148Z" fill="${GI}"/><circle cx="26" cy="96" r="15" fill="${DARK}"/>`, `<path d="M160 172C194 168 228 138 242 112L218 96C202 118 178 140 156 148Z" fill="${GI}"/><circle cx="234" cy="96" r="15" fill="${DARK}"/>`, ''],
  think: [`<path d="M98 170C70 176 52 192 50 208L70 226C78 212 86 206 100 204Z" fill="${GI}"/><circle cx="66" cy="222" r="13" fill="${DARK}"/>`, '', `<path d="M168 172C200 178 206 206 182 208C166 208 152 196 142 186L156 170Z" fill="${GI}"/><circle cx="148" cy="172" r="14" fill="${DARK}"/>`],
};
const EYES = {
  open: `<ellipse cx="99" cy="106" rx="9" ry="13" fill="${INK}" stroke="none"/><ellipse cx="161" cy="106" rx="9" ry="13" fill="${INK}" stroke="none"/><circle cx="102" cy="101" r="3.6" fill="#fff" stroke="none"/><circle cx="164" cy="101" r="3.6" fill="#fff" stroke="none"/>`,
  happy: `<path d="M87 109Q99 93 111 109M149 109Q161 93 173 109" fill="none" stroke-width="6"/>`,
  up: `<ellipse cx="99" cy="106" rx="9" ry="13" fill="${INK}" stroke="none"/><ellipse cx="161" cy="106" rx="9" ry="13" fill="${INK}" stroke="none"/><circle cx="103" cy="98" r="4.6" fill="#fff" stroke="none"/><circle cx="165" cy="98" r="4.6" fill="#fff" stroke="none"/>`,
};
export function kazuInner(pose = 'ready') {
  const [left, right, front] = ARMS[pose] ?? ARMS.ready, eyes = EYES[pose === 'cheer' ? 'happy' : pose === 'think' ? 'up' : 'open'];
  return `<g stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
<path d="M172 240C226 262 274 222 262 166C258 146 248 134 236 126C238 154 222 184 176 200Z" fill="${FUR}"/><path d="M262 166C258 146 248 134 236 126C237 142 233 155 226 166L238 163L242 176L252 166L258 176Z" fill="${CREAM}"/>
<path d="M74 238L66 276L122 276L130 252L138 276L194 276L186 238Z" fill="${BLUE}"/><path d="M62 290C62 276 118 274 120 290ZM140 290C142 274 198 276 198 290Z" fill="${DARK}"/>
${left}${right}
<path d="M94 156C78 178 70 208 72 244L188 244C190 208 182 178 166 156Z" fill="${GI}"/><path d="M106 156L130 196L154 156Z" fill="${CREAM}"/><path d="M104 156L142 222M156 156L118 222" fill="none"/>
<path d="M71 214H189V232H71Z" fill="${RED}"/><path d="M124 230L112 258L126 256L132 232L146 260L156 250L140 230Z" fill="${RED}"/><path d="M118 211H144V235H118Z" fill="${RED}"/>
<path d="M200 74C226 62 246 82 268 66C264 92 230 98 202 90Z" fill="${RED}"/><path d="M200 84C222 88 232 110 254 108C238 126 208 112 196 94Z" fill="#8f1c13"/>
<path d="M62 84C48 56 44 28 50 6C78 14 102 32 112 50Z" fill="${FUR}"/><path d="M68 66C60 48 58 34 60 24C74 30 86 40 92 50Z" fill="${DARK}" stroke-width="0"/>
<path d="M198 84C212 56 216 28 210 6C182 14 158 32 148 50Z" fill="${FUR}"/><path d="M192 66C200 48 202 34 200 24C186 30 174 40 168 50Z" fill="${DARK}" stroke-width="0"/>
<path d="M130 42C172 42 198 64 204 94L226 108L206 116L214 134L192 134C178 154 154 164 130 164C106 164 82 154 68 134L46 134L54 116L34 108L56 94C62 64 88 42 130 42Z" fill="${FUR}"/>
<path d="M130 98C146 116 176 108 200 117L208 131L190 131C176 150 153 161 130 161C107 161 84 150 70 131L52 131L60 117C84 108 114 116 130 98Z" fill="${CREAM}" stroke="none"/>
<path d="M59 88C84 58 176 58 201 88C202 80 199 71 194 64C172 38 88 38 66 64C61 71 58 80 59 88Z" fill="${RED}"/><circle cx="130" cy="55" r="9" fill="${CREAM}" stroke-width="4"/>
<path d="M92 86L108 82M168 86L152 82" stroke-width="6" fill="none"/>${eyes}
<path d="M121 124H139C139 131 133 134 130 134C127 134 121 131 121 124Z" fill="${INK}" stroke-width="2"/>${pose === 'cheer' ? `<path d="M114 139C122 143 138 143 146 139C144 154 116 154 114 139Z" fill="${RED}" stroke-width="4"/>` : `<path d="M130 134V139M114 139C120 147 128 146 130 139C132 146 140 147 146 139" fill="none" stroke-width="4"/>`}
${front}</g>`;
}
export const perryInner = `<g stroke="${INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M28 32L20 47M36 34L34 48M42 32L50 46M30 26L22 18M40 24L44 14" fill="none"/><path d="M62 12Q66 2 73 4M58 11Q58 1 64 0" fill="none"/><ellipse cx="17" cy="27" rx="15" ry="11" fill="#9a3a22"/><path d="M10 18Q15 27 11 36M19 16Q24 27 20 37" fill="none" stroke-width="2"/><ellipse cx="37" cy="28" rx="8" ry="7" fill="#9a3a22"/><circle cx="56" cy="23" r="12" fill="#9a3a22"/><path d="M44 18C46 8 64 6 68 16L72 20L44 20Z" fill="${BLUE}"/><circle cx="57" cy="14" r="2.6" fill="#f0c14b" stroke-width="1.4"/><circle cx="60" cy="25" r="2.2" fill="#fff" stroke-width="2.4"/><path d="M58 31Q62 33 65 29" fill="none" stroke-width="2"/></g>`;
const paint = (tag, inner, id, props) => h(tag, { ...props, ref: el => { if (el && el.dataset.art !== id) { el.dataset.art = id; el.replaceChildren(...new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${inner}</svg>`, 'image/svg+xml').documentElement.childNodes); } } });
export const KazuFox = { props: { pose: { type: String, default: 'ready' } }, render() { return paint('svg', kazuInner(this.pose), this.pose, { viewBox: '-24 0 300 296', class: 'kazu', 'aria-hidden': 'true', focusable: 'false' }); } };
export const PerryAnt = { render: () => paint('g', perryInner, 'perry', {}) };
/** Speed lines around a point, as one path. */
export const rays = (n = 40, r0 = 150, r1 = 700) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + (i * 7 % 5) * .02, w = .012 + (i * 13 % 7) * .005, s = r0 + (i * 37 % 60); return `M${(Math.cos(a) * s).toFixed(0)} ${(Math.sin(a) * s).toFixed(0)}L${(Math.cos(a - w) * r1).toFixed(0)} ${(Math.sin(a - w) * r1).toFixed(0)}L${(Math.cos(a + w) * r1).toFixed(0)} ${(Math.sin(a + w) * r1).toFixed(0)}Z`; }).join('');
export const SpeedLines = { render: () => h('svg', { class: 'rays', viewBox: '-400 -250 800 500', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' }, [h('path', { d: rays() })]) };

// Movement that answers a tap: a star flies to the counter, confetti when a part of the day is finished.
// Nothing here changes data. Everything is skipped when the device asks for reduced motion.
import { icon } from './icons.js';
let x = innerWidth / 2, y = innerHeight / 2;
addEventListener('pointerdown', e => { x = e.clientX; y = e.clientY; }, true);
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const buzz = ms => { try { navigator.vibrate?.(ms); } catch {} };
function piece(html, size, css = '') {
  const el = document.createElement('div');
  el.className = 'fx'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = html;
  el.style.cssText = `width:${size}px;height:${size}px;${css}`;
  document.body.append(el); return el;
}
const run = (el, frames, options) => { const a = el.animate(frames, { fill: 'both', ...options }); a.onfinish = a.oncancel = () => el.remove(); setTimeout(() => el.remove(), 4000); };

export function flyStar(count = 1) {
  buzz(18); if (still()) return;
  requestAnimationFrame(() => {
    const goal = document.querySelector('.stars')?.getBoundingClientRect(); if (!goal) return;
    for (let i = 0; i < Math.min(count, 6); i++) {
      const s = 44, tx = goal.left + goal.width / 2 - s / 2, ty = goal.top + goal.height / 2 - s / 2, fx = x - s / 2, fy = y - s / 2;
      run(piece(icon('star'), s), [
        { transform: `translate(${fx}px,${fy}px) scale(.2)` },
        { transform: `translate(${fx}px,${fy - 70}px) scale(1.5) rotate(-20deg)`, offset: .35, easing: 'ease-in' },
        { transform: `translate(${tx}px,${ty}px) scale(.5) rotate(200deg)` }], { duration: 800, delay: i * 90, easing: 'ease-out' });
    }
    document.querySelector('.stars')?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 350, delay: 780 });
  });
}
export function confetti() {
  buzz([30, 60, 30]); if (still()) return;
  const colors = ['#ffc21a', '#f0533f', '#3f8cf0', '#5dbb63', '#9b6be0'];
  for (let i = 0; i < 36; i++) {
    const left = Math.random() * innerWidth, drift = (Math.random() - .5) * 160;
    run(piece('', 8 + Math.random() * 9, `background:${colors[i % 5]};border-radius:${i % 3 ? 2 : 99}px`), [
      { transform: `translate(${left}px,-30px) rotate(0)` }, { transform: `translate(${left + drift}px,${innerHeight + 30}px) rotate(${400 + Math.random() * 500}deg)` }],
      { duration: 1500 + Math.random() * 1300, delay: Math.random() * 350, easing: 'cubic-bezier(.3,.2,.7,1)' });
  }
}

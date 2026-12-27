const query = matchMedia('(prefers-reduced-motion: reduce)');
export const reduced = () => query.matches;
/** element.animate that skips straight to the end under reduced motion. Resolves when finished. */
export function animate(el, frames, options = 300) { if (!el || reduced()) return Promise.resolve(); return el.animate(frames, typeof options === 'number' ? { duration: options, easing: 'cubic-bezier(.2,.8,.2,1)' } : options).finished.catch(() => { }); }
/** A small burst from an element, for real milestones only. Does nothing under reduced motion. */
export function burst(el, { colors = ['#f5b72e', '#e2574c', '#3a9d8f'], count = 14, shape = 'circle' } = {}) {
  if (!el || reduced()) return; const r = el.getBoundingClientRect(), box = document.createElement('div'); box.setAttribute('aria-hidden', 'true');
  box.style.cssText = `position:fixed;left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;pointer-events:none;z-index:99`; document.body.append(box);
  for (let i = 0; i < count; i++) { const p = document.createElement('i'), a = i / count * 6.283 + Math.random() * .4, d = 50 + Math.random() * 60, s = 6 + Math.random() * 6; p.style.cssText = `position:absolute;width:${s}px;height:${s}px;background:${colors[i % colors.length]};border-radius:${shape === 'circle' ? '50%' : '1px'}`; box.append(p); p.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) rotate(200deg) scale(.3)`, opacity: 0 }], { duration: 650, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'forwards' }); }
  setTimeout(() => box.remove(), 750);
}
/** scrollIntoView that respects reduced motion. */
export const reveal = (el, block = 'center') => el?.scrollIntoView({ block, behavior: reduced() ? 'auto' : 'smooth' });

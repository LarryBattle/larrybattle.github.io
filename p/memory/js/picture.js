// The result picture: one lantern for each turn, lit when it was a match. Card places are never shown.
export const drawResult = ({ log, turns, pairs, time, what }) => (c, w, h) => {
  const sky = c.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#0f1633'); sky.addColorStop(1, '#28406f'); c.fillStyle = sky; c.fillRect(0, 0, w, h);
  c.fillStyle = '#0a1027'; c.beginPath(); c.moveTo(0, h); c.lineTo(0, 560); c.quadraticCurveTo(300, 500, 620, 565); c.quadraticCurveTo(900, 610, w, 540); c.lineTo(w, h); c.fill();
  c.textAlign = 'center'; c.fillStyle = '#ffe9bd'; c.font = '64px "Yusei Magic", sans-serif'; c.fillText('Lantern Pairs', w / 2, 96);
  c.font = '700 34px "Zen Maru Gothic", sans-serif'; c.fillText(what, w / 2, 148, w - 120); c.fillText(`${pairs} pairs in ${turns} turns, ${time}`, w / 2, 500, w - 120);
  c.font = '26px "Zen Maru Gothic", sans-serif'; c.fillText('larrybattle.me/p/memory', w / 2, 604);
  const n = Math.min(log.length, 60), per = Math.min(n, n > 30 ? 20 : n > 20 ? 15 : 10), rows = Math.ceil(n / per), step = Math.min(96, 1040 / per), tall = Math.min(110, 290 / rows), r = Math.min(step * .36, tall * .34);
  for (let row = 0; row < rows; row++) { const m = Math.min(per, n - row * per), x0 = w / 2 - (m - 1) * step / 2, y0 = 185 + (290 - rows * tall) / 2 + row * tall; c.strokeStyle = '#8f98c4'; c.lineWidth = 2; c.beginPath(); c.moveTo(x0 - step / 2, y0); c.lineTo(x0 + (m - .5) * step, y0); c.stroke();
    for (let i = 0; i < m; i++) { const hit = log[row * per + i] === '1', x = x0 + i * step, y = y0 + r + 10; if (hit) { const g = c.createRadialGradient(x, y, 2, x, y, r * 2); g.addColorStop(0, '#ffb63daa'); g.addColorStop(1, '#ffb63d00'); c.fillStyle = g; c.fillRect(x - r * 2, y - r * 2, r * 4, r * 4); } c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y - r); c.stroke(); c.beginPath(); c.ellipse(x, y, r * 1.08, r, 0, 0, 7); c.fillStyle = hit ? '#ffb63d' : '#1c2750'; c.fill(); c.strokeStyle = hit ? '#fff0c8' : '#8f98c4'; c.stroke(); } }
};

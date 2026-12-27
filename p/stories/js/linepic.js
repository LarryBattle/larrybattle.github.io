// A square picture of one line, drawn on this device.
import { picture, wrap } from '../../shared/share-image.js';
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
export async function linePicture(story, n) {
  const scene = story.scenes.findLast(s => s.first <= n) ?? story.scenes[0], img = await load(scene.pic.src), line = story.lines[n].text;
  await Promise.race([document.fonts?.load('600 60px Vollkorn').catch(() => { }), new Promise(r => setTimeout(r, 2000))]);
  return picture((c, w, h) => {
    c.fillStyle = '#eaf1f0'; c.fillRect(0, 0, w, h); const top = Math.round(w * img.height / img.width), z = 26;
    c.drawImage(img, z, z, img.width - z * 2, img.height - z * 2, 0, 0, w, top);
    // A wavy painted edge where the picture meets the paper.
    c.beginPath(); c.moveTo(0, top + 4); for (let x = 0; x <= w; x += 20) c.lineTo(x, top - 16 - 7 * Math.sin(x / 47) - 5 * Math.sin(x / 19)); c.lineTo(w, top + 4); c.fill();
    c.fillStyle = '#23264f'; c.textBaseline = 'alphabetic'; let size = 64, rows;
    do { size -= 4; c.font = `600 ${size}px Vollkorn, Georgia, serif`; rows = wrap({ measureText: t => c.measureText(t), fillText() { } }, line, 0, 0, w - 160, 1, 99); } while (rows * size * 1.3 > 350 && size > 24);
    const lead = size * 1.3; wrap(c, line, 80, top + 40 + (350 - rows * lead) / 2 + size, w - 160, lead, 99);
    c.font = '600 32px Andika, Verdana, sans-serif'; c.fillStyle = '#3b3f8f'; c.fillText(story.title, 80, h - 96); c.font = '28px Andika, Verdana, sans-serif'; c.fillStyle = '#4f5479'; c.fillText(`${story.by}  ·  larrybattle.me/p/stories`, 80, h - 50);
  }, { w: 1200, h: 1200 });
}

// The two stories live once, as plain HTML in index.html. This reads them from the page.
import { buildText } from './text.js';
const EXTRA = {
  manystars: {
    blurb: 'Pria is afraid of the dark. Her class trip is to an observatory, at night.',
    talk: ['Pria told nobody that she was afraid of the dark. What might have been different if she had told Marco?', 'When the chair crashed, Doctor Ruiz did not scold Pria. What did she do, and how do you think it helped?', 'The stars were there all along, but Pria needed the dark to see them. Have you ever been afraid of something and then liked it?'],
    pages: ['twinkle', [[60, 14], [72, 30], [88, 10]], [[12, 16], [36, 24], [92, 38]], [[86, 72], [78, 78]], [[30, 20], [70, 30], [86, 24]], [[57, 60], [66, 63], [63, 73]], [[17, 21], [86, 60], [50, 45]]],
  },
  matterville: {
    blurb: 'Marco likes everything to stay the same. Then a wave of heat melts his neighbor.',
    talk: ['Bree says, “I didn’t disappear. I just shifted.” What changed about her, and what stayed the same?', 'Marco thought the freeze machine would help. When did he see that it was a mistake, and what did he do next?', 'Ice, water and steam are all the same stuff. Where have you seen water change at home?'],
    pages: ['drift', [[20, 12], [34, 9]], [[14, 30], [44, 18], [92, 74]], [[50, 24], [84, 40]], [[34, 40], [28, 60], [92, 20]], [[42, 30], [58, 52], [14, 24]], [[36, 24], [62, 14], [12, 60]]],
  },
};
function paragraph(p) {
  let text = ''; const em = [];
  for (const n of p.childNodes) { const at = text.length; text += n.textContent; if (n.nodeName === 'EM') em.push([at, text.length]); }
  return { text, em };
}
export const STORIES = [...document.querySelectorAll('article[data-story]')].map(a => {
  const id = a.dataset.story, paras = []; let pic = null, k = 0; const { blurb, talk, pages } = EXTRA[id];
  for (const el of a.children) {
    if (el.tagName === 'FIGURE') { const i = el.firstElementChild; pic = { src: i.getAttribute('src'), srcset: i.getAttribute('srcset'), alt: i.alt, w: +i.getAttribute('width'), h: +i.getAttribute('height'), kind: pages[0], marks: pages[++k], no: k }; }
    else if (el.tagName === 'P' && !el.className) { paras.push({ ...paragraph(el), pic }); pic = null; }
  }
  return { id, own: false, lang: 'en-US', title: a.querySelector('h2').textContent, by: a.querySelector('.by').textContent, blurb, talk, ...buildText({ paras }) };
});
export const story = id => STORIES.find(s => s.id === id) ?? null;

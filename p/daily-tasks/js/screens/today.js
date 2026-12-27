// Home. The chosen style draws the top; the same few choices always sit underneath.
export default {
  template: `<div class="today"><component :is="'home-'+D.style[D.aud]" :key="D.style[D.aud]+D.aud+S.part"></component></div>`,
};

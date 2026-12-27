// Counts visits without cookies, using GoatCounter. For the apps children use: no Google, so no banner.
// The other pages use js/ads/consent.js instead. privacy.html explains both.
(() => {
  if (!/(^|\.)larrybattle\.me$/.test(location.hostname)) return; // local copies are not counted
  // Fixed values, because some apps put what a person made into the page title.
  window.goatcounter = {
    path: location.pathname.replace(/index\.html$/, ''),
    title: document.querySelector('meta[property="og:title"]')?.content || 'larrybattle.me',
    referrer: () => document.referrer.split(/[?#]/)[0],
  };
  const s = Object.assign(document.createElement('script'), { async: true, src: 'https://gc.zgo.at/count.js' });
  s.dataset.goatcounter = 'https://larrybattleme.goatcounter.com/count';
  document.head.append(s);
})();

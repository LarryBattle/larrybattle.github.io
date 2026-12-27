// Asks before loading Google Analytics (through Google Tag Manager). Nothing from Google Tag Manager
// loads until the visitor says yes. Every page includes this one file. privacy.html explains it.
(() => {
  const CONTAINER = 'GTM-WQ3NJ9ST', PROPERTY = 'G-BLP4ZBB10G', KEY = 'lb-analytics', YEAR = 365 * 864e5;
  const PRIVACY = new URL('../../privacy.html', document.currentScript.src).href;
  const live = /(^|\.)larrybattle\.me$/.test(location.hostname); // local copies never send visits

  const read = () => { try { const c = JSON.parse(localStorage.getItem(KEY)); return c && Date.now() - c.at < YEAR ? c.choice : null; } catch { return null; } };
  const save = choice => { try { localStorage.setItem(KEY, JSON.stringify({ choice, at: Date.now() })); } catch { /* Storage is blocked: the answer lasts for this page only. */ } };

  function start() {
    if (!live || window.lbAnalyticsOn) return;
    window.lbAnalyticsOn = true;
    window.dataLayer = window.dataLayer || [];
    function gtag() { dataLayer.push(arguments); }
    // Visits are counted. Advertising stays off, whatever the settings in Google say.
    gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
    // Shared links carry people's own content after the #, and some titles repeat it. Neither is sent.
    const clean = href => { try { const u = new URL(href), q = new URLSearchParams([...u.searchParams].filter(([k]) => k.startsWith('utm_'))).toString(); return u.origin + u.pathname + (q ? '?' + q : ''); } catch { return ''; } };
    gtag('set', { page_location: clean(location.href), page_referrer: clean(document.referrer), page_title: document.querySelector('meta[property="og:title"]')?.content || 'larrybattle.me', allow_google_signals: false, allow_ad_personalization_signals: false });
    gtag('js', new Date());
    dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    document.head.append(Object.assign(document.createElement('script'), { async: true, src: 'https://www.googletagmanager.com/gtm.js?id=' + CONTAINER }));
  }

  function stop() {
    window['ga-disable-' + PROPERTY] = true;
    for (const name of document.cookie.split('; ').map(c => c.split('=')[0]).filter(n => /^_(ga|gid|gcl)/.test(n)))
      for (const domain of ['', '; domain=' + location.hostname, '; domain=.larrybattle.me']) document.cookie = name + '=; path=/; max-age=0' + domain;
    if (window.lbAnalyticsOn) location.reload(); // the only sure way to unload Google's script
  }

  const choose = choice => { save(choice); choice === 'yes' ? start() : stop(); };

  function banner() {
    const host = document.createElement('div'); host.id = 'lb-consent'; host.style.flex = 'none';
    // A shadow root keeps each app's styles out of the banner, and the banner's out of the app.
    host.attachShadow({ mode: 'open' }).innerHTML = `<style>
      section { display:flex; flex-wrap:wrap; align-items:center; gap:8px 16px; padding:8px 14px; background:#f3f5f9; color:#172335; border-bottom:1px solid #b9c1ce; font:15px/1.4 system-ui,sans-serif; text-align:left }
      p { margin:0; flex:1 1 260px } a { color:inherit } div { display:flex; gap:8px }
      button { min-height:40px; padding:6px 16px; border:1px solid #172335; border-radius:8px; background:#fff; color:#172335; font:600 15px system-ui,sans-serif; cursor:pointer }
      button:hover { background:#e2e7ef } :focus-visible { outline:3px solid #3347b8; outline-offset:2px }
      @media print { section { display:none } }
    </style><section aria-label="Cookie choice"><p>OK to count your visit with Google Analytics cookies? The site works the same either way. Kids, ask a grown-up. <a href="${PRIVACY}">Privacy</a></p><div><button type="button" value="no">No thanks</button><button type="button" value="yes">Allow</button></div></section>`;
    host.shadowRoot.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { host.remove(); choose(b.value); } });
    const bar = document.querySelector('.lb-projects'); bar ? bar.after(host) : document.body.prepend(host);
  }

  // The switch on the privacy page.
  function settings(box) {
    const show = () => { box.querySelector('[role=status]').textContent = read() === 'yes' ? 'Analytics is on in this browser.' : 'Analytics is off in this browser.'; };
    box.hidden = false; show();
    box.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { choose(b.value); show(); } });
  }

  const choice = read(), box = document.getElementById('analytics-choice');
  if (choice === 'yes') start();
  if (box) settings(box);
  // A Global Privacy Control signal already means no, so those visitors are not asked. Nor is a projector screen.
  else if (!choice && !navigator.globalPrivacyControl && !location.hash.startsWith('#screen')) banner();
})();

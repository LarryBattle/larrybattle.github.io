// Keep the portfolio and recovery controls independent of the game libraries.
(() => {
  const panel = document.getElementById('boot');
  const game = document.getElementById('game');
  const message = document.getElementById('boot-message');
  const stripes = panel.querySelector('.loading-stripes');
  const retry = panel.querySelector('button');
  retry.onclick = () => location.reload();
  const timer = setTimeout(
    () => boot.fail(null, 'The game took too long to load. Check your connection and try again.'),
    20000,
  );
  const boot = {
    failed: false,
    status(text) {
      if (!this.failed) message.textContent = text;
    },
    guard(fn) {
      return (...args) => {
        if (this.failed) return;
        try {
          return fn(...args);
        } catch (error) {
          this.fail(error);
        }
      };
    },
    ready() {
      if (this.failed) return;
      clearTimeout(timer);
      const focused = panel.contains(document.activeElement);
      panel.classList.add('ready');
      panel.inert = true;
      game.inert = false;
      if (focused) game.querySelector('.game').focus({ preventScroll: true });
    },
    fail(error, text = 'The 3D game couldn’t render. Try reloading or continue to Larry’s portfolio.') {
      if (this.failed) return;
      this.failed = true;
      clearTimeout(timer);
      const focused = game.contains(document.activeElement);
      game.inert = true;
      panel.inert = false;
      panel.classList.remove('ready');
      panel.querySelector('h2').hidden = false;
      stripes.hidden = true;
      message.textContent = text;
      retry.hidden = false;
      if (focused) retry.focus({ preventScroll: true });
      if (error) console.error('Monolith', error);
      this.onStop?.();
    },
  };
  stripes.hidden = false;
  boot.status('Loading Monolith…');
  const vue = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/vue@3.5.13/dist/vue.global.prod.js';
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  });
  Promise.all([vue, import('./app.js')])
    .then(
      ([, app]) => {
        if (!boot.failed) app.mount(boot);
      },
      (error) => boot.fail(error, 'The game files couldn’t load. Check your connection and try again.'),
    )
    .catch((error) => boot.fail(error));
})();

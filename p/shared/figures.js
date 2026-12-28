// Pause and play for the moving pictures in the guides. #still shows the finished drawing without its animation.
// Browsers do not pass the reduced-motion setting on to a picture, so it is applied here as well.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
for (const figure of document.querySelectorAll('.lb-fig[data-moves]')) {
  const img = figure.querySelector('img'), src = img.getAttribute('src'), button = document.createElement('button');
  const set = still => { figure.classList.toggle('is-still', still); const next = src + (still ? '#still' : ''); if (img.getAttribute('src') !== next) img.src = next; button.setAttribute('aria-label', still ? 'Play this picture' : 'Pause this picture'); };
  const follow = () => { button.hidden = calm.matches; set(calm.matches); };
  button.type = 'button'; button.className = 'lb-pause';
  button.addEventListener('click', () => set(!figure.classList.contains('is-still')));
  follow(); calm.addEventListener?.('change', follow); figure.append(button);
}

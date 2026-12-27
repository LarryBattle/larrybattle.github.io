// Search, and a shortcut to apps already used in this browser. The page is complete without this.
{
  const cards = [...document.querySelectorAll('[data-app]')], find = document.getElementById('find'), count = document.getElementById('count');
  const tidy = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const words = new Map(cards.map(c => [c, tidy(`${c.textContent} ${c.dataset.k} ${c.dataset.app}`)]));
  function filter() {
    const terms = tidy(find.value).split(/\s+/).filter(Boolean); let n = 0;
    for (const c of cards) { c.hidden = !terms.every(t => words.get(c).includes(t)); n += !c.hidden; }
    for (const g of document.querySelectorAll('section:has(.grid)')) g.hidden = !g.querySelector('li:not([hidden])');
    count.textContent = !terms.length ? '' : n ? `${n} ${n === 1 ? 'app' : 'apps'} found` : 'Nothing found. Try another word, such as “math” or “calendar”.';
  }
  find.addEventListener('input', filter); find.closest('label').hidden = false;
  // Only reads which apps have saved something here. Nothing leaves the browser.
  try {
    const used = cards.map(c => {
      const raw = localStorage.getItem(c.dataset.app === 'daily-tasks' ? 'daily-tasks-v2' : 'lb.' + c.dataset.app); let at = '';
      try { at = JSON.parse(raw)?.savedAt ?? ''; } catch { }
      return raw && { c, at };
    }).filter(Boolean).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5);
    for (const { c } of used) { const li = document.createElement('li'), a = document.createElement('a'); a.href = c.querySelector('a').getAttribute('href'); a.textContent = c.querySelector('h3').textContent; li.append(a); document.querySelector('#yours ul').append(li); }
    document.getElementById('yours').hidden = !used.length;
  } catch { }
}

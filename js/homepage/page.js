// Small helpers for the plain HTML part of the page.
{
  // Pick a skill, see where it was used. Only skills named in a job become buttons.
  const lines = [...document.querySelectorAll('.jobs [data-s]')],
    jobs = document.querySelector('.jobs'),
    found = document.querySelector('.found'),
    chips = [];
  const usedIn = (s) => lines.filter((l) => l.dataset.s.split(',').includes(s));
  const choose = (s) => {
    const hits = s ? usedIn(s) : [];
    jobs.classList.toggle('on', !!s);
    lines.forEach((l) => l.classList.toggle('hit', hits.includes(l)));
    chips.forEach((c) => c.setAttribute('aria-pressed', c.textContent === s));
    found.hidden = !s;
    if (!s) return;
    const places = [...new Set(hits.map((l) => l.closest('article').querySelector('h3').textContent))];
    found.firstElementChild.textContent = s + ': ' + places.join(', ');
    const r = hits[0].getBoundingClientRect();
    if (r.top < 130 || r.bottom > innerHeight) hits[0].scrollIntoView({ block: 'center' });
  };
  document.querySelectorAll('.skills li').forEach((li) => {
    const s = li.textContent;
    if (!usedIn(s).length) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = s;
    b.setAttribute('aria-pressed', 'false');
    b.onclick = () => choose(b.getAttribute('aria-pressed') === 'true' ? null : s);
    li.replaceChildren(b);
    chips.push(b);
  });
  document.getElementById('hint').textContent = 'Pick an outlined skill to see where I used it.';
  found.lastElementChild.onclick = () => choose(null);

  // Play the heading accent once, without gating any content on scrolling.
  if ('IntersectionObserver' in window && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        target.classList.add('serve');
      }
    });
    document.querySelectorAll('main h1, main h2').forEach((heading) => observer.observe(heading));
  }

  // Contact form. Without this script it still works as a plain form post.
  const form = document.getElementById('write'),
    status = document.getElementById('w-status'),
    send = form.querySelector('button');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (send.disabled) return;
    send.disabled = true;
    status.className = '';
    status.textContent = 'Sending...';
    try {
      const r = await fetch(form.action, {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body: new FormData(form),
        }),
        j = await r.json();
      if (!r.ok || !j.success) throw new Error(j.message);
      form.reset();
      status.textContent = 'Sent. Thanks, I’ll reply by email.';
    } catch {
      status.className = 'bad';
      status.textContent =
        'That didn’t send. Your message is still here, so try again, or use LinkedIn.';
    }
    send.disabled = false;
  });
}

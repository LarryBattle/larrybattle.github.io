// The pictures that explain the guides under the apps.
import { APPS } from './apps.js';
import { test, expect } from './fixtures.js';

const PAGES = Object.keys(APPS).map(a => a === 'daily-tasks' ? 'daily-tasks/guide.html' : `${a}/`);
for (const page of PAGES) test(`p/${page} pictures load, fit and can be paused`, async ({ page: tab, problems }) => {
  await tab.goto(`/p/${page}`);
  await expect(tab.locator('.lb-fig').first()).toBeAttached();
  const bad = await tab.evaluate(async () => {
    const out = [];
    for (const f of document.querySelectorAll('.lb-fig')) {
      const img = f.querySelector('img'), name = img.getAttribute('src'); img.loading = 'eager'; await img.decode().catch(() => { });
      if (!img.naturalWidth) out.push(`${name} did not load`);
      if (img.alt.length < 20) out.push(`${name} needs alt text`);
      if (f.offsetWidth && f.getBoundingClientRect().right > innerWidth + 1) out.push(`${name} is too wide`);
      if (f.hasAttribute('data-moves') !== !!f.querySelector('.lb-pause')) out.push(`${name} has the wrong controls`);
    }
    return out;
  });
  expect(bad).toEqual([]);
  const moving = tab.locator('.lb-fig[data-moves]').first(), img = moving.locator('img');
  await moving.locator('button').evaluate(b => b.click()); await expect(img).toHaveAttribute('src', /#still$/);
  await moving.locator('button').evaluate(b => b.click()); await expect(img).not.toHaveAttribute('src', /#still$/);
  await tab.emulateMedia({ reducedMotion: 'reduce' }); await expect(img).toHaveAttribute('src', /#still$/); await expect(moving.locator('button')).toBeHidden();
  expect(problems).toEqual([]);
});

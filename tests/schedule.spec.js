import { test, expect, open } from './fixtures.js';

test('p/schedule saves a phrase when Enter comes right after typing', async ({ page, problems }) => {
  await open(page, '/p/schedule/');
  for (const [phrase, name] of [['Soccer every Tuesday at 4pm until June', 'Soccer'], ['Work 4 on 4 off starting Jan 3', 'Work']]) {
    await page.locator('#quick').fill(phrase); await page.locator('#quick').press('Enter');
    await expect(page.locator('.sets li b', { hasText: name })).toBeVisible();
  }
  expect(problems).toEqual([]);
});

for (const place of ['markdown', 'tasks']) test(`p/schedule #${place} keeps both month arrows on one line`, async ({ page }) => {
  await open(page, `/p/schedule/#${place}`);
  // September is the longest month name.
  await page.getByRole('button', { name: 'Next month' }).first().click({ clickCount: 1 });
  for (let i = 0; i < 12 && !/September/.test(await page.locator('.page .bar h2').innerText()); i++) await page.getByRole('button', { name: 'Next month' }).first().click();
  const top = async name => (await page.getByRole('button', { name }).first().boundingBox()).y;
  expect(Math.abs(await top('Previous month') - await top('Next month'))).toBeLessThan(4);
});

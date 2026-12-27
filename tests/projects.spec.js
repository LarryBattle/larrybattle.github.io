import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { APPS, MOVED } from './apps.js';
import { test, expect, open, pressEverything } from './fixtures.js';

const P = fileURLToPath(new URL('../p/', import.meta.url));

for (const [app, places] of Object.entries(APPS)) test.describe(`p/${app}`, () => {
  for (const place of places) test(`#${place} opens and every control works`, async ({ page, problems }) => {
    await open(page, `/p/${app}/${place && '#' + place}`);
    await pressEverything(page, problems);
    expect(problems).toEqual([]);
  });

  test('moving between places, and back after a reload', async ({ page, problems }) => {
    await open(page, `/p/${app}/`);
    for (const place of places) { await page.evaluate(h => { location.hash = h; }, place); await page.waitForTimeout(120); await expect(page.locator('#app')).not.toBeEmpty(); }
    await page.goBack(); await page.reload(); await expect(page.locator('#app')).not.toBeEmpty();
    expect(problems).toEqual([]);
  });

  test('a damaged shared link still opens the app', async ({ page, problems }) => {
    await open(page, `/p/${app}/#s=list.zAAAA`);
    expect(problems).toEqual([]);
  });
});

test.describe('other pages', () => {
  for (const address of ['', 'daily-tasks/guide.html', 'meals/recipes.html']) test(`p/${address} opens`, async ({ page, problems }) => {
    await page.goto(`/p/${address}`); await expect(page.locator('h1').first()).toBeVisible(); await page.waitForTimeout(300);
    expect(problems).toEqual([]);
  });
  for (const [from, to] of Object.entries(MOVED)) test(`p/${from} moves to p/${to}`, async ({ page, problems }) => {
    await page.goto(`/p/${from}`); await page.waitForURL(`**/p/${to}/**`); await expect(page.locator('#app')).not.toBeEmpty();
    expect(problems).toEqual([]);
  });
  test('every folder in p/ is tested', () => {
    const folders = readdirSync(P).filter(f => existsSync(`${P}${f}/index.html`)), known = [...Object.keys(APPS), ...Object.keys(MOVED).map(m => m.split('/')[0])];
    expect(folders.filter(f => !known.includes(f))).toEqual([]);
  });
});

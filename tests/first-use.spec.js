import { test, expect, open } from './fixtures.js';

test.use({ viewport: { width: 375, height: 667 } });

for (const [app, selector] of [['cash', '.answers button'], ['verbs', '.choices button']]) {
  test(app + ' shows all four choices above the fold', async ({ page, problems }) => {
    await open(page, '/p/' + app + '/');
    const buttons = page.locator(selector);
    await expect(buttons).toHaveCount(4);
    for (const button of await buttons.all()) {
      await expect(button).toBeInViewport({ ratio: 1 });
      expect(await button.evaluate(el => {
        const r = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.left + r.width/2, r.bottom - 2));
      })).toBe(true);
    }
    expect(problems).toEqual([]);
  });
}

test('guided verb example leaves the current question alone', async ({ page, problems }) => {
  await open(page, '/p/verbs/');
  const prompt = page.locator('.ticket > .big');
  const initial = await prompt.innerText();
  await page.locator('.lake summary').click();
  await page.locator('.lake').getByText('gone', { exact: true }).click();
  await expect(page.locator('.lake .trace')).toHaveText('Yesterday we went');
  await page.getByText('Try another sentence with go').click();
  await expect(page.locator('.lake .big')).toContainText('park');
  await expect(prompt).toHaveText(initial);
  expect(problems).toEqual([]);
});

test('spell demo preserves draft and skipped item opens its source', async ({ page, problems }) => {
  await open(page, '/p/spell/');
  const source = page.locator('#app textarea').first();
  const text = 'sun\n\nbad42\nmoon';
  await source.fill(text);
  await page.locator('.preview input').first().uncheck();
  await page.getByText('Try one word', { exact: true }).click();
  await page.getByLabel('Spell the word').fill('kit');
  await page.getByText('Check spelling', { exact: true }).click();
  await expect(page.locator('.letters .inserted')).toHaveText('e');
  await expect(source).toHaveValue(text);
  await page.getByRole('button', {name:'bad42'}).click();
  await expect(source).toBeFocused();
  expect(await source.evaluate(e => e.value.slice(e.selectionStart,e.selectionEnd))).toBe('bad42');
  await page.keyboard.insertText('star');
  await expect(page.locator('.preview input').first()).not.toBeChecked();
  expect(problems).toEqual([]);
});

test('mobile résumé preview preserves the bullet and selection', async ({ page, problems }) => {
  await open(page, '/p/resume_builder/');
  await page.getByText('Start blank', { exact:true }).click();
  await expect(page.locator('.personal input').first()).toBeFocused();
  const field = page.locator('.sec-experience [id^="b-"] textarea').first();
  await field.fill('Handled orders');
  await field.evaluate(el => el.setSelectionRange(2,5));
  await page.locator('.dock a').click();
  await expect(page.locator('.side .r-experience')).toContainText('Handled orders');
  await page.locator('.dock a').click();
  await expect(field).toBeFocused();
  expect(await field.evaluate(el => [el.selectionStart,el.selectionEnd])).toEqual([2,5]);
  expect(problems).toEqual([]);
});

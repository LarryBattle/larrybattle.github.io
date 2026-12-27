import { test as base, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { PHONES } from './phones.js';

const vue = name => readFileSync(new URL(`./node_modules/vue/dist/${name}`, import.meta.url), 'utf8');
const VUE = { 'vue.esm-browser.prod.js': vue('vue.esm-browser.prod.js'), 'vue.global.prod.js': vue('vue.global.prod.js') };

export const test = base.extend({
  phone: ['android', { option: true }],
  /** Everything that went wrong on the page so far. */
  problems: [async ({ page, phone, baseURL }, use) => {
    const problems = [], add = text => { if (!problems.includes(text)) problems.push(text); };
    for (const limit of PHONES[phone]) await page.addInitScript(limit);
    // No test needs the internet. Vue is the same version the pages load from the CDN.
    await page.route(url => !url.href.startsWith(baseURL) && /^https?:$/.test(url.protocol), route => {
      const url = new URL(route.request().url()), file = url.pathname.split('/').pop();
      if (url.pathname.startsWith('/npm/vue@3.5.13/') && VUE[file]) return route.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: VUE[file] });
      return route.fulfill({ contentType: route.request().resourceType() === 'stylesheet' ? 'text/css' : 'text/plain', body: '' });
    });
    page.on('pageerror', e => add(`${e.message}\n${e.stack ?? ''}`));
    page.on('console', m => { if (m.type() === 'error' && !/^Viewport argument key/.test(m.text())) add(`console: ${m.text()} (${m.location().url}:${m.location().lineNumber})`); });
    page.on('response', r => { if (r.status() >= 400) add(`${r.status()} ${r.url()}`); });
    page.on('dialog', d => d.accept().catch(() => { }));
    await use(problems);
  }, { auto: true }], // also for tests that do not ask for it, so none uses the internet
});
export { expect };

/** Opens a page and waits until the app has drawn something. */
export async function open(page, address) {
  await page.goto(address); await expect(page.locator('#app')).not.toBeEmpty();
  await expect(page.locator('#app :is(button, input, select, a, summary):visible').first()).toBeVisible();
  await page.waitForTimeout(300);
}

/**
 * Presses every button and changes every field on the page, in order, including those that appear
 * on the way. Problems are labelled with the control that caused them. Returns how many it used.
 */
export async function pressEverything(page, problems, limit = 60) {
  const here = new URL(page.url()).pathname, start = page.url(), used = [];
  const label = step => problems.forEach((p, i) => { if (!p.startsWith('[')) problems[i] = `[${step}] ${p}`; });
  label('on load');
  while (used.length < limit) {
    const next = await page.evaluate(used => {
      document.querySelectorAll('[data-test-target]').forEach(e => e.removeAttribute('data-test-target'));
      const dialogs = document.querySelectorAll('dialog[open]'), top = dialogs[dialogs.length - 1] ?? document, count = {};
      for (const e of top.querySelectorAll('button, summary, select, textarea, input, [role=button], [role=radio], [role=tab], [role=slider]')) {
        const box = e.getBoundingClientRect(), type = e.getAttribute('type') ?? '';
        if (!box.width || !box.height || e.disabled || e.readOnly || type === 'file' || getComputedStyle(e).visibility === 'hidden') continue;
        const words = (e.getAttribute('aria-label') || e.innerText || e.closest('label')?.innerText || e.placeholder || '').trim().replace(/\s+/g, ' ').slice(0, 40);
        const name = `${e.tagName.toLowerCase()} "${words}"`, key = `${name} ${count[name] = (count[name] ?? 0) + 1}`;
        if (used.includes(key)) continue;
        e.setAttribute('data-test-target', ''); return { key, tag: e.tagName, type };
      }
      return null;
    }, used);
    if (!next) {
      if (!await page.locator('dialog[open]').count()) break;
      await page.evaluate(() => [...document.querySelectorAll('dialog[open]')].pop().close()); await page.waitForTimeout(60); continue;
    }
    used.push(next.key);
    const it = page.locator('[data-test-target]').first(), soon = { timeout: 1000 };
    // WebKit on a computer shows date fields as plain text, so they get a value a phone's picker could give.
    const value = { date: '2027-03-14', time: '15:45', month: '2027-03', number: '7', range: '3', tel: '7', color: '#336699', email: 'a@example.com', url: 'https://example.com' }[next.type] ?? 'seven cats';
    try {
      if (next.tag === 'SELECT') await it.selectOption({ index: 1 }, soon);
      else if (next.tag === 'TEXTAREA' || next.tag === 'INPUT' && !/^(checkbox|radio|button|submit)$/.test(next.type)) await it.fill(value, soon);
      else await it.evaluate(e => e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })), null, soon);
    } catch (e) { if (page.isClosed() || /crashed/.test(e.message)) throw e; /* Otherwise it moved away first. Only the page's own errors count. */ }
    await page.waitForTimeout(40); label(next.key);
    if (new URL(page.url()).pathname !== here) await open(page, start);
  }
  return used.length;
}

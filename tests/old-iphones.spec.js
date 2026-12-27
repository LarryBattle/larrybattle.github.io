import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test, expect } from './fixtures.js';

// Each of these stops a whole app from starting on iPhones before iOS 16.4. Newer browsers hide the
// fault, so the source is checked instead.
const FAULTS = [
  [/^\s*(?:import|export)\s*[\w*{][^'"=;()]*\sfrom\s*['"](?![./]|https?:)|\bimport\s*\(?\s*['"](?![./]|https?:)[\w@]/, "import by path, such as '../../shared/vue.js'"],
  [/type="importmap"/, 'import maps are not supported'],
  [/\(\?<[=!]/, 'lookbehind in a regular expression is not supported'],
];

test('no app uses what iPhones before iOS 16.4 cannot read', () => {
  const root = fileURLToPath(new URL('../p/', import.meta.url));
  const files = readdirSync(root, { recursive: true }).map(f => f.replaceAll('\\', '/')).filter(f => /\/js\/.*\.js$|^shared\/[^/]+\.js$|^[^/]+\.js$|\.html$/.test(f));
  expect(files.length).toBeGreaterThan(200);
  const found = files.flatMap(f => readFileSync(root + f, 'utf8').split('\n').flatMap((line, i) => FAULTS.filter(([re]) => (f.endsWith('.html') && re === FAULTS[0][0] ? false : re.test(line) && !/^\s*(\/\/|\*)/.test(line))).map(([, why]) => `p/${f}:${i + 1} ${why}`)));
  expect(found).toEqual([]);
});

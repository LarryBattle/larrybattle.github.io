import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
export default defineConfig({
  testDir: '.',
  testMatch: '*.spec.js',
  fullyParallel: true,
  timeout: 90_000,
  reporter: [['list']],
  use: { baseURL: `http://127.0.0.1:${PORT}`, trace: 'retain-on-failure' },
  webServer: { command: 'node server.js', env: { PORT: String(PORT) }, url: `http://127.0.0.1:${PORT}/p/`, reuseExistingServer: !process.env.CI },
  // Android runs in the installed Google Chrome, the same release phones have. The newer Chromium that
  // Playwright 1.66 downloads (161) crashes on p/clock and p/speak. To check it: CHANNEL=chromium-headless-shell
  // `phone` picks which browser features are taken away. See phones.js.
  projects: [
    { name: 'iphone', use: { ...devices['iPhone 14'], phone: 'iphone' } },
    { name: 'android', use: { ...devices['Pixel 7'], channel: process.env.CHANNEL || 'chrome', phone: 'android' } },
    { name: 'in-app-browser', use: { ...devices['Pixel 7'], channel: process.env.CHANNEL || 'chrome', phone: 'inApp' } },
    { name: 'storage-blocked', use: { ...devices['iPhone 14'], phone: 'blocked' } },
  ],
});

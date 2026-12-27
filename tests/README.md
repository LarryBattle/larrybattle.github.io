# Phone tests for the apps in `p/`

Opens each app on emulated phones, presses every button (up to 60 per page), fills every field, and fails on any JavaScript error, console error or missing file.

```
cd tests
npm install
npm run setup    # downloads WebKit, once. Google Chrome must be installed too.
npm test
npx playwright test -g "p/clock"            # one app
npx playwright test --project iphone        # one phone
```

| Phone | What it stands for |
| --- | --- |
| `iphone` | WebKit without what Safari 16.4 or iPhones lack |
| `android` | Google Chrome |
| `in-app-browser` | A browser inside another app: no voices, microphone, clipboard or sharing |
| `storage-blocked` | Site data turned off, so `localStorage` throws |

For a new app, add its pages to `apps.js`. A test fails until you do.

These are desktop builds of the browsers in phone form. They cannot show a fault that only a real device has.

Playwright no longer runs browsers as old as iOS 16.3, so `old-iphones.spec.js` checks the source for the import maps and lookbehind regular expressions that stopped every app from starting there.

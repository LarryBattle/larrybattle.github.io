// Replaces an old offline worker: clears this site's caches made by it, removes itself, reloads open pages.
// Each old app's worker file loads this with importScripts and sets self.OLD_CACHES (names or prefixes).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  const old = self.OLD_CACHES ?? [];
  await Promise.all((await caches.keys()).filter(k => old.some(o => k.startsWith(o))).map(k => caches.delete(k)));
  const pages = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  const mine = pages.filter(p => p.url.startsWith(self.registration.scope));
  await self.registration.unregister(); await Promise.all(mine.map(p => p.navigate(p.url).catch(() => { })));
})()));

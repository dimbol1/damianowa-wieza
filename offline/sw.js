/* Keeps the whole game in the phone. The build fills in the version and the list of files (offline/plugin.mjs). */
const VERSION = '__VERSION__';
/** [path, SHA-256 of its contents] */
const FILES = __FILES__;
const PREFIX = 'wieza-app-', CACHE = PREFIX + VERSION, ANY = { ignoreVary: true };

const hex = (buffer) => [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
/** Never half of an old and half of a new version: every file must be exactly the one this version was built with. */
async function checked(response, sum) {
  if (!response || !response.ok) return null;
  const body = await response.clone().arrayBuffer();
  return hex(await crypto.subtle.digest('SHA-256', body)) === sum ? response : null;
}
async function fill() {
  const cache = await caches.open(CACHE);
  await Promise.all(FILES.map(async ([path, sum]) => {
    // What did not change since the last version is not downloaded again.
    const response = await checked(await caches.match(path, ANY), sum) || await checked(await fetch(path, { cache: 'no-cache' }), sum);
    if (!response) throw new Error('Not the file of this version: ' + path);
    await cache.put(path, response);
  }));
}

self.addEventListener('install', (e) => e.waitUntil(fill().catch(async (error) => { await caches.delete(CACHE); throw error; })));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const key of await caches.keys()) if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
  await self.clients.claim();
})()));
/** The page says when: only in the menu. */
self.addEventListener('message', (e) => { if (e.data === 'take-over') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const { request } = e, url = new URL(request.url), scope = new URL(self.registration.scope);
  if (request.method !== 'GET' || url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  const path = url.pathname.slice(scope.pathname.length);
  if (path !== '' && !FILES.some(([name]) => name === path)) return;
  e.respondWith((async () => (await (await caches.open(CACHE)).match(path || 'index.html', ANY)) || fetch(request))());
});

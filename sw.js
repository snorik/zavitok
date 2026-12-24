// Change VERSION when deploying a new release. Cache names are local to the Pages project.
const VERSION = '4';
const base = self.registration.scope;
const prefix = 'zavitok:' + base + ':';
const cacheName = prefix + VERSION;
const assets = ['index.html','manifest.webmanifest','icons/icon-32.png',
  'icons/icon-180.png','icons/icon-192.png','icons/icon-512.png'].map(path => new URL(path,base).href);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    Promise.all(assets.map(async url => {
      const response = await fetch(url+'?release='+VERSION, {cache:'no-store'});
      if (!response.ok) throw Error('Download failed');
      if (url === assets[0] && !(await response.clone().text()).includes('Версия '+VERSION+'</span>'))
        throw Error('Release mismatch');
      await cache.put(url,response);
    }))));
});
self.addEventListener('message', event => {
  if (event.data?.type === 'ACTIVATE') event.waitUntil(self.skipWaiting());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith(prefix) && k !== cacheName).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  url.search = ''; url.hash = '';
  const key = url.href === base ? assets[0] : url.href;
  if (!assets.includes(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(key);
    if (cached) return cached;
    const response = await fetch(key);
    if (response.ok) await cache.put(key,response.clone());
    return response;
  })());
});

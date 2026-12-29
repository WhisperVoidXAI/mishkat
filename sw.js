// Offline copy of the app. tools/build_web.dart fills in the version and files.
const VERSION = 'c047814ec1ee7909', FILES = ["assets/AssetManifest.bin","assets/AssetManifest.bin.json","assets/FontManifest.json","assets/NOTICES","assets/assets/data/official-quran.json","assets/assets/data/places.json","assets/assets/data/tafsir-data.json","assets/assets/data/tajweed-source.json","assets/assets/data/translations.json","assets/assets/fonts/NOTO-LICENSE.txt","assets/assets/fonts/hafs-v30.ttf","assets/assets/fonts/tajweed.ttf","assets/assets/fonts/ui.ttf","assets/assets/images/arches.webp","assets/assets/images/hero_dark.webp","assets/assets/images/hero_light.webp","assets/assets/images/kaaba.webp","assets/assets/images/ornaments.webp","assets/assets/images/ornate.webp","assets/assets/images/sanctuary.webp","assets/fonts/MaterialIcons-Regular.otf","assets/fonts/fallback/Roboto-Regular.ttf","assets/shaders/ink_sparkle.frag","assets/shaders/stretch_effect.frag","canvaskit/canvaskit.js","canvaskit/canvaskit.wasm","canvaskit/chromium/canvaskit.js","canvaskit/chromium/canvaskit.wasm","canvaskit/webparagraph/canvaskit.js","canvaskit/webparagraph/canvaskit.wasm","device.js","favicon.png","flutter_bootstrap.js","icons/Icon-192.png","icons/Icon-512.png","icons/Icon-maskable-192.png","icons/Icon-maskable-512.png","index.html","main.dart.js","manifest.json","pwa.js","session.js","studio.js"]
const CACHE = 'mishkat-' + VERSION

self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE)
  // Four at a time, so the first launch is not starved of bandwidth.
  const queue = [...FILES]
  await Promise.all([1, 2, 3, 4].map(async () => {
    while (queue.length) {
      const file = queue.shift()
      const r = await fetch(new Request(file, {cache: 'no-cache'}))
      if (!r.ok) throw new Error(file + ' ' + r.status)
      await cache.put(file, r)
    }
  }))
})()))

// A new version takes over only once every window of the old one is closed, so
// one window never mixes files from two versions.
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const key of await caches.keys())
    if (key.startsWith('mishkat-') && key !== CACHE) await caches.delete(key)
  await clients.claim()
})()))

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || !url.href.startsWith(registration.scope)) return
  const page = e.request.mode === 'navigate'
  e.respondWith((async () => {
    const cache = await caches.open(CACHE)
    return await cache.match(page ? 'index.html' : url.origin + url.pathname) || fetch(e.request)
  })())
})

self.addEventListener('notificationclick', e => {
  e.notification.close()
  e.waitUntil(clients.matchAll({type: 'window', includeUncontrolled: true})
    .then(a => a.length ? a[0].focus() : clients.openWindow('./')))
})

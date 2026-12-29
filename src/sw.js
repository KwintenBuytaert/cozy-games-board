// Template: vite.config.js fills in the two placeholders during the build.
const VERSION = '__VERSION__'
const FILES = '__FILES__'

// Other projects on the same github.io address share cache storage,
// so only ever touch caches that start with this prefix.
const PREFIX = 'cozy-games-board-'
const CACHE = PREFIX + VERSION

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key.startsWith(PREFIX) && key !== CACHE).map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return

  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      // Some servers, such as `vite preview`, send `Vary: Origin`. The files were stored without an
      // Origin header and scripts are requested with one, so they would never match.
      const cached = await cache.match(request.mode === 'navigate' ? './' : request, {
        ignoreVary: true,
      })
      return cached ?? fetch(request)
    }),
  )
})

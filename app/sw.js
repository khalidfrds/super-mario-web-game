// Keeps all games on the phone, so that they start without the internet.
// build.mjs puts the list of files here: path -> version.
const FILES = /* FILES */ {}
const CACHE = 'our-games'
const address = (path) => new URL(path, self.registration.scope).href
const key = (path) => `${address(path)}?v=${FILES[path]}`

self.addEventListener('install', (event) => { event.waitUntil(download()) })

async function download() {
  const cache = await caches.open(CACHE)
  const queue = Object.keys(FILES)
  const next = async () => {
    for (let path = queue.pop(); path !== undefined; path = queue.pop()) {
      if (await cache.match(key(path))) { continue }
      const response = await fetch(address(path), { cache: 'no-cache' })
      if (!response.ok) { throw new Error(`${path}: ${response.status}`) }
      // A page that came through a redirect may not be shown again as it is
      await cache.put(key(path), response.redirected ? new Response(response.body, { headers: response.headers }) : response)
    }
  }
  await Promise.all([next(), next(), next(), next()])
}

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE)
    const current = new Set(Object.keys(FILES).map(key))
    for (const request of await cache.keys()) { if (!current.has(request.url)) { await cache.delete(request) } }
    await self.clients.claim()
  })())
})

// The menu asks for this when a new version is ready, so a game is never changed in the middle
self.addEventListener('message', (event) => { if (event.data === 'update') { self.skipWaiting() } })

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) { return }
  let path = decodeURI(request.url.slice(self.registration.scope.length).replace(/[?#].*$/, ''))
  if (path === '' || path.endsWith('/')) { path += 'index.html' }
  if (!FILES[path]) { return }
  event.respondWith(caches.open(CACHE).then((cache) => cache.match(key(path))).then((kept) => kept ?? fetch(request)))
})

/* GadgetsHub offline service worker.
 * The build fills in the version and the file list (see vite.config.ts).
 * - Game files are cached on install, so the installed app plays offline.
 * - Pages load network-first, so a new version arrives whenever you are online.
 * - Fonts are cached the first time they load.
 * Your progress lives in LocalStorage and is never touched by this file. */
const VERSION = '30afc8858be2';
const CACHE = `gadgetshub-${VERSION}`;
const RUNTIME = 'gadgetshub-runtime';
const ASSETS = [
  "./",
  "./assets/Arena3D-DxdRaTI0.js",
  "./assets/GLTFLoader-D3JBMFlF.js",
  "./assets/PlayerHubModule-DJaoKFkk.js",
  "./assets/PlayerHubModule-a2Iqf2Bz.css",
  "./assets/PuzzleScreen-BC_VWlgC.js",
  "./assets/SkeletonUtils-CG5akqME.js",
  "./assets/TrainingSession-C7vHUpva.js",
  "./assets/index-Cd1aueC0.js",
  "./assets/index-Da8fummu.css",
  "./assets/lilita-one-latin-400-normal-87r-Z-Re.woff2",
  "./assets/lilita-one-latin-400-normal-DXkechA3.woff",
  "./assets/modelProvider-DyCB7f38.js",
  "./favicon.svg",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./index.html",
  "./manifest.webmanifest"
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('gadgetshub-') && k !== CACHE && k !== RUNTIME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (req.mode === 'navigate') {
    event.respondWith(
      // Skip the browser's HTTP cache (GitHub Pages keeps pages ~10 minutes) so updates show at once.
      fetch(req, { cache: 'no-store' })
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put('./index.html', copy));
          return res;
        })
        .catch(() => caches.match('./index.html', { ignoreSearch: true })),
    );
    return;
  }

  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req, { ignoreSearch: true }).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
    return;
  }

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.open(RUNTIME).then((cache) =>
        cache.match(req).then((hit) => {
          const net = fetch(req)
            .then((res) => {
              if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
              return res;
            })
            .catch(() => hit);
          return hit || net;
        }),
      ),
    );
  }
});

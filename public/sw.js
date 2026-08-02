// خطوة - Service Worker للتخزين المؤقت
// استراتيجية: network-first للصفحات (مع مهلة زمنية)، cache-first للأصول الثابتة
const CACHE_NAME = "khotwa-v2";

const PRECACHE_URLS = ["/", "/manifest.webmanifest", "/favicon.svg"];

// مهلة زمنية للشبكة: لو النت بطيء نرجع من الكاش بعد 3 ثوانٍ
function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("network timeout")), ms)
    ),
  ]);
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

// طلبات التصفح: network-first مع مهلة، fallback للكاش
self.addEventListener("fetch", (event) => {
  const request = event.request;

  // لا نتعامل إلا مع طلبات GET من نفس الأصل
  if (request.method !== "GET" || !request.url.startsWith(self.location.origin)) {
    return;
  }

  // HTML / navigations → network-first مع مهلة
  if (request.mode === "navigate" || request.destination === "document") {
    event.respondWith(
      withTimeout(fetch(request), 3000)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put("/", copy));
          return response;
        })
        .catch(() => caches.match("/"))
    );
    return;
  }

  // الأصول الثابتة → cache-first مع تحديث في الخلفية
  if (
    request.destination === "script" ||
    request.destination === "style" ||
    request.destination === "image" ||
    request.destination === "font"
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const network = fetch(request)
          .then((response) => {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            return response;
          })
          .catch(() => cached);
        return cached || network;
      })
    );
  }
});

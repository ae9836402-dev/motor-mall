// الشبكة أولًا، والكاش للطوارئ بس. طلبات /api لا تتخزن.
const CACHE = 'motor-v1';
self.addEventListener('install', (event) => event.waitUntil(caches.open(CACHE).then((c) => c.add('/offline.html'))));
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  event.respondWith(fetch(event.request).then((res) => {
    if (res.ok) { const copy = res.clone(); event.waitUntil(caches.open(CACHE).then((c) => c.put(event.request, copy))); }
    return res;
  }).catch(async () => (await caches.match(event.request)) ?? (event.request.mode === 'navigate' ? caches.match('/offline.html') : Response.error())));
});

self.addEventListener('push', (event) => event.waitUntil(self.registration.showNotification('Motor Mall · موتور مول', { body: 'عندك إشعار جديد', icon: '/icon-192.png' })));
self.addEventListener('notificationclick', (event) => { event.notification.close(); event.waitUntil(clients.openWindow('/#/notifications')); });

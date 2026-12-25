self.addEventListener('fetch', () => {});
self.addEventListener('push', (event) => event.waitUntil(self.registration.showNotification('عندك إشعار جديد',
  { body: 'افتح التطبيق علشان تشوف التفاصيل', icon: '/icon-192.png', dir: 'rtl' })));
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(clients.openWindow('/#/notifications'));
});

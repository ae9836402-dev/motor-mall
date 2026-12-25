// نقطة البداية: تربط كل رابط بصفحته. لإضافة صفحة: سطر جديد في routes.
import { site } from './config/site.js';
import { setupInstall } from './features/pwa/pwa.js';
import { startRouter } from './shared/router.js';
import { homePage } from './features/home/home.page.js';
import { loginPage } from './features/auth/login.page.js';
import { adminPage } from './features/admin/admin.page.js';
import { storePage } from './features/store/store.page.js';

import { partPage } from './features/part/part.page.js';
import { cartPage } from './features/cart/cart.page.js';
import { ordersPage } from './features/orders/orders.page.js';
import { shopPage } from './features/shop/shop.page.js';
import { requestsPage } from './features/requests/requests.page.js';
import { duesPage } from './features/dues/dues.page.js';
import { blogPage } from './features/content/content.js';
import { notificationsPage } from './features/notifications/notifications.js';

const routes = { '/dues': duesPage, '/blog': blogPage, '/notifications': notificationsPage, '/shop': shopPage, '/requests': requestsPage, '/part': partPage, '/cart': cartPage, '/orders': ordersPage, '/': homePage, '/login': loginPage, '/store': storePage, '/admin': adminPage };

setupInstall(document.getElementById('install'));
document.title = `${site.name} | قطع غيار السيارات`;
document.getElementById('brand').textContent = site.name;
startRouter(routes, document.getElementById('view'));

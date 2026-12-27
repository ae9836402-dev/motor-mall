import { words } from '../../core/i18n.js';
import { users, stores, parts, reviews } from './lists.js';
import { archive } from './archive.js';
import { reports } from './reports.js';

export default {
  id: 'admin-manage',
  requires: ['admin'],
  slots: { 'admin:tabs': [{ order: 30, label: 'admin-manage.users', render: users }, { order: 31, label: 'admin-manage.stores', render: stores }, { order: 32, label: 'admin-manage.parts', render: parts }, { order: 33, label: 'admin-manage.reviews', render: reviews }, { order: 34, label: 'admin-manage.archive', render: archive }, { order: 2, label: 'admin-manage.reports', render: reports }] },
  strings: words({ users: ['المستخدمين', 'Users'], stores: ['المتاجر', 'Stores'], parts: ['القطع', 'Parts'], reviews: ['التقييمات', 'Reviews'], orders: ['الطلبات', 'Orders'], archive: ['أرشيف الأدلة', 'Evidence archive'], reports: ['التقارير', 'Reports'], none: ['مفيش بيانات.', 'Nothing here.'], search: ['بحث', 'Search'], show: ['اعرض', 'Show'], sure: ['اضغط تاني للتأكيد', 'Press again'], remove: ['حذف', 'Delete'], hide: ['إخفاء', 'Hide'], unhide: ['إظهار', 'Unhide'], hidden: ['مخفية', 'Hidden'], orderId: ['رقم الطلب', 'Order ID'], archiveOrder: ['احذف الطلب واحفظ نسخة', 'Delete and archive'], restore: ['استرجاع', 'Restore'], sales: ['مبيعات مكتملة (ج.م)', 'Completed sales'], openDues: ['مستحقات غير مسددة (ج.م)', 'Unpaid dues'] }),
};

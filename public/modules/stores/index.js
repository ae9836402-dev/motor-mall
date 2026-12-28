import { words } from '../../core/i18n.js';
import { list, show, manage, policy } from './views.js';

export default {
  id: 'stores',
  requires: ['sellers'],
  slots: {
    'stores:source': [{ mine: async (fb, uid) => (await import('./data.js')).mine(fb, uid) }], 'part:sections': [{ order: 1, render: policy }] },
  routes: { '/stores': list, '/store': show, '/my-store': manage },
  nav: [{ path: '/stores', label: 'stores.title', order: 30 }, { path: '/my-store', label: 'stores.mine', order: 60 }],
  strings: words({ title: ['المتاجر', 'Stores'], intro: ['تجار موثقين.', 'Verified sellers.'], perPart: ['مدة المرتجع مكتوبة على كل منتج.', 'Return window is set per product.'], none: ['لسه مفيش متاجر.', 'No stores yet.'], mine: ['متجري', 'My store'], mineIntro: ['متاجرك وقطعك.', 'Your stores and parts.'], returnDays: ['مدة طلب الإرجاع بعد الاستلام (يوم):', 'Return window (days):'], theme: ['شكل المتجر', 'Theme'], showroom: ['المعرض', 'Showroom'], garage: ['الورشة', 'Garage'], racing: ['السباق', 'Racing'], blueprint: ['الكتالوج الفني', 'Blueprint'], road: ['الطريق', 'Road'], steel: ['الحديد', 'Steel'], share: ['شارك المتجر', 'Share store'], copied: ['اتنسخ الرابط', 'Link copied'], logo: ['الشعار', 'Logo'], cover: ['الغلاف', 'Cover'], name: ['اسم المتجر', 'Store name'], about: ['نبذة', 'About'], policy: ['سياسة الشحن والإرجاع', 'Shipping and returns'], create: ['متجر جديد', 'New store'], save: ['حفظ', 'Save'], saved: ['تم الحفظ. حدّث الصفحة.', 'Saved. Refresh.'], denied: ['الحفظ مرفوض أو فشل.', 'Save failed.'], needVerify: ['لازم توثّق حسابك الأول.', 'Verify your account first.'], go: ['كمّل', 'Continue'] }),
};

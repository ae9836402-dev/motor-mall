// الإعلانات: التاجر يروّج لقطعة، والأدمن يحدد الباقات والأماكن ويوافق.
import { words } from '../../core/i18n.js';
import { show } from './api.js';
import { sellerTab, adminTab } from './manage.js';

export default {
  id: 'ads',
  requires: ['parts'],
  slots: {
    'home:sections': [{ order: 6, render: (ctx) => show('home')(ctx) }],
    'parts:top': [{ render: (ctx) => show('parts')(ctx) }],
    'part:sections': [{ order: 9, render: show('part') }],
    'store:manage': [{ order: 76, label: 'ads.mine', render: sellerTab }],
    'admin:tabs': [{ order: 17, label: 'ads.title', render: adminTab }],
  },
  strings: words({ title: ['الإعلانات', 'Ads'], mine: ['إعلاناتي', 'My ads'], label: ['إعلان', 'Sponsored'], egp: ['ج.م', 'EGP'], home: ['الرئيسية', 'Home'], parts: ['صفحة القطع', 'Parts page'], part: ['صفحة القطعة', 'Part page'], days: ['يوم', 'days'], package: ['الباقة', 'Package'], proof: ['إثبات الدفع', 'Payment proof'], ask: ['اطلب الإعلان', 'Request ad'], sent: ['اتبعت للمراجعة.', 'Sent for review.'], noParts: ['ضيف قطعة ظاهرة الأول.', 'Add a visible part first.'], noPackages: ['لسه مفيش باقات إعلان.', 'No ad packages yet.'], pending: ['تحت المراجعة', 'Pending'], approved: ['مقبول', 'Approved'], rejected: ['مرفوض', 'Rejected'], packages: ['سطر لكل باقة: الاسم|الأيام|السعر|المكان (home أو parts أو part)', 'One per line: name|days|price|place (home, parts or part)'], pay: ['تعليمات الدفع', 'Payment instructions'], save: ['حفظ', 'Save'], saved: ['تم الحفظ.', 'Saved.'], approve: ['موافقة', 'Approve'], reject: ['رفض', 'Reject'], stop: ['إيقاف', 'Stop'], requests: ['طلبات جديدة', 'New requests'], live: ['إعلانات سارية', 'Running ads'], none: ['مفيش.', 'Nothing.'] }),
};

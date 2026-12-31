import { isSeller } from '../../core/seller.js';
import { request } from './request.js';
import { badge } from './badge.js';
import { review } from './review.js';

export default {
  id: 'sellers',
  requires: ['auth'],
  routes: { '/sell': request },
  slots: { 'store:sections': [{ order: 0, render: (ctx, id, store) => badge(ctx, store?.ownerId) }], 'part:sections': [{ order: 0, render: (ctx, id, part) => badge(ctx, part?.ownerId) }], 'account:menu': [{ order: 25, path: '/sell', label: 'sellers.title', visible: async (fb, user) => !(await isSeller(fb, user.uid)) }], 'admin:tabs': [{ order: 10, label: 'sellers.reviewTitle', render: review }] },
  strings: {
    ar: { openStore: 'افتح متجرك', resubmitted: 'بياناتك تحت المراجعة. البيع هيتفتح بعد موافقة الإدارة.', badgeOk: '✔ تم التحقق من بيانات التاجر', badgeWait: '⚠ البائع لسه ما اتحققش من بياناته', title: 'بيع معنا', intro: 'وثّق حسابك عشان تفتح متجرك.', off: 'التسجيل لسه متفعلش.', login: 'ادخل لحسابك الأول', duplicate: 'الرقم القومي مستخدم في حساب تاني.', nid: 'الرقم القومي (14 رقم)', showId: 'اعرض الرقم القومي', name: 'الاسم كما في البطاقة', front: 'وش البطاقة', back: 'ظهر البطاقة', privacy: 'صور البطاقة بتشوفها الإدارة فقط. الحجم الأقصى 3 ميجا.', send: 'ابعت الطلب', pending: 'متجرك اتفتح. بياناتك لسه تحت المراجعة.', approved: 'حسابك موثّق.', rejected: 'الطلب اترفض. السبب:', error: 'الإرسال فشل. تأكد من الصور وحاول تاني.', reviewTitle: 'توثيق التجار', none: 'مفيش طلبات جديدة.', reason: 'سبب الرفض', show: 'اعرض البطاقة', approvedAction: 'قبول', rejectedAction: 'رفض' },
    en: { openStore: 'Open your store', resubmitted: 'Under review. Selling opens after approval.', badgeOk: '✔ Seller details verified', badgeWait: '⚠ Seller not verified yet', title: 'Sell with us', intro: 'Verify your account to open a store.', off: 'Not enabled yet.', login: 'Log in first', duplicate: 'This national ID is used by another account.', nid: 'National ID (14 digits)', showId: 'Show national ID', name: 'Name as on ID', front: 'ID front', back: 'ID back', privacy: 'Only admins see the ID images. Max 3 MB.', send: 'Send request', pending: 'Your store is open. Verification is pending.', approved: 'Verified.', rejected: 'Rejected. Reason:', error: 'Sending failed. Check the images and retry.', reviewTitle: 'Seller verification', none: 'No new requests.', reason: 'Rejection reason', show: 'Show ID', approvedAction: 'Approve', rejectedAction: 'Reject' },
  },
};

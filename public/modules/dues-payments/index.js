import { words } from '../../core/i18n.js';
import { seller } from './seller.js';
import { admin } from './admin.js';

export default {
  id: 'dues-payments',
  requires: ['dues'],
  slots: { 'store:manage': [{ order: 61, label: 'dues-payments.pay', render: seller }], 'admin:tabs': [{ order: 14, label: 'dues-payments.title', render: admin }] },
  strings: words({ title: ['إثباتات الدفع', 'Payment proofs'], pay: ['ادفع للمنصة', 'Pay the platform'], fawry: ['فوري', 'Fawry'], vodafone: ['فودافون كاش', 'Vodafone Cash'], instapay: ['إنستا باي', 'InstaPay'], bank: ['تحويل بنكي', 'Bank transfer'], noMethods: ['طرق الدفع لسه متضافتش.', 'No payment methods yet.'], method: ['طريقة الدفع', 'Method'], amount: ['المبلغ (ج.م)', 'Amount'], proof: ['صورة التحويل', 'Transfer image'], send: ['ابعت الإثبات', 'Send proof'], sent: ['اتبعت للمراجعة.', 'Sent for review.'], pending: ['تحت المراجعة', 'Pending'], approved: ['مقبول', 'Approved'], rejected: ['مرفوض', 'Rejected'], save: ['حفظ طرق الدفع', 'Save methods'], saved: ['تم.', 'Saved.'], reason: ['سبب الرفض', 'Reason'], show: ['اعرض الصورة', 'Show image'], approve: ['قبول', 'Approve'], reject: ['رفض', 'Reject'], none: ['مفيش إثباتات جديدة.', 'No new proofs.'] }),
};

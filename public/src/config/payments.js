// طرق الدفع. التاجر يختار لمتجره من المفعّل فقط.
export const paymentMethods = [
  { id: 'direct', name: 'الدفع للتاجر', enabled: true },
  { id: 'escrow', name: 'حجز المبلغ لحد الاستلام', enabled: false }, // يحتاج بوابة دفع
];
// لو فعّلت escrow هنا، فعّله كمان في rules/firestore.rules
export const commissionPercent = null; // لسه متحددتش

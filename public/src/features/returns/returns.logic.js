// أسباب المرتجع. evidence = الصورة إجبارية
export const reasons = [
  { id: 'not_arrived', name: 'المنتج ماوصلش', evidence: false },
  { id: 'damaged', name: 'وصل تالف أو مكسور', evidence: true },
  { id: 'wrong_item', name: 'منتج مختلف', evidence: true },
  { id: 'not_as_described', name: 'غير مطابق للوصف', evidence: true },
  { id: 'not_fitting', name: 'مش مناسب لعربيتي', evidence: true },
  { id: 'changed_mind', name: 'وصل ومعجبنيش', evidence: true },
];
export const canComplain = (openedAt, days, now = Date.now()) => now >= openedAt + days * 86400000;

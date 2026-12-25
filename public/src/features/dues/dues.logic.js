// العمولة والخصم (لازم يطابق rules/firestore.rules)
export const defaults = { commissionMode: 'percent', commissionValue: 5, limit: 100, payMethods: '', returnWindowDays: 14 };
export function commissionFor(settings, total, store = {}, now = Date.now()) {
  if (now <= (settings.freeUntilMs ?? 0)) return 0;
  const mode = store.commissionMode ?? settings.commissionMode;
  const value = store.commissionValue ?? settings.commissionValue;
  return Math.min(total, mode === 'fixed' ? value : Math.round(total * value) / 100);
}
export const discountFor = (amount, percent) => Math.floor(amount * percent / 100);

// متى تتحجز طلبات التاجر الجديدة.
export function isHeld(settings, dues, sub, now = Date.now()) {
  if ((settings.freeUntil ?? 0) > now) return false; // عرض الإطلاق
  // يتحجز فقط لو له معاد وعدّى من غير دفع.
  if (settings.subscriptionMode) return sub?.until !== undefined && sub.until <= now;
  return (settings.commissionOn ?? true) && (settings.duesLimitOn ?? true) && (dues?.balance ?? 0) >= (settings.duesLimit ?? 100) * 100;
}

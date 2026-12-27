// المبالغ بالقروش. نفس الحساب في firestore.rules.
export function percentFor(total, s, rate) {
  if (rate !== undefined) return rate;
  if (s.tier2From > 0 && total >= s.tier2From) return s.tier2Percent ?? 0;
  if (s.tier1From > 0 && total >= s.tier1From) return s.tier1Percent ?? 0;
  return s.commissionPercent ?? 5;
}
export function feeOf(total, s, rate) {
  let fee = Math.round(total * percentFor(total, s, rate) + (s.commissionFixed ?? 0) * 100);
  if (s.commissionMin > 0) fee = Math.max(fee, Math.round(s.commissionMin * 100));
  if (s.commissionMax > 0) fee = Math.min(fee, Math.round(s.commissionMax * 100));
  return fee;
}
export const isFree = (s, now = Date.now()) => (s.freeUntil ?? 0) > now;

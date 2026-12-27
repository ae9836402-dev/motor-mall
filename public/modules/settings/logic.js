// القيم الافتراضية وتنظيفها. قيمة غلط ترجع للافتراضي.
export const defaults = {
  subscriptionMode: false, subscriptionPrice: 0, subscriptionDays: 30, subscriptionTrialDays: 30, freeUntil: 0, commissionFixed: 0, commissionMin: 0, commissionMax: 0, tier1From: 0, tier1Percent: 0, tier2From: 0, tier2Percent: 0, commissionOn: true, commissionPercent: 5, commissionOnOrder: true, refundCancelsCommission: true,
  duesLimitOn: true, duesLimit: 100,
  returnsOn: true, returnDays: 14, followupDays: 3,
  onlinePaymentOn: false, maintenanceOn: false,
};
const max = { commissionPercent: 100, duesLimit: 1000000, returnDays: 365, followupDays: 60, subscriptionPrice: 1000000, subscriptionDays: 365, subscriptionTrialDays: 365, freeUntil: 1e14, commissionFixed: 100000, commissionMin: 100000, commissionMax: 1000000, tier1From: 1e7, tier1Percent: 100, tier2From: 1e7, tier2Percent: 100 };

export function clean(data) {
  return Object.fromEntries(Object.entries(defaults).map(([key, fallback]) => {
    const value = data?.[key];
    if (typeof fallback === 'boolean') return [key, typeof value === 'boolean' ? value : fallback];
    const ok = typeof value === 'number' && value >= 0 && value <= max[key];
    return [key, ok ? value : fallback];
  }));
}

import { el } from '../../core/dom.js';
import { clean, defaults } from './logic.js';

async function render({ t }, fb) {
  const ref = fb.store.doc(fb.db, 'settings', 'app');
  const current = clean((await fb.store.getDoc(ref)).data());
  const inputs = Object.keys(defaults).map((key) => typeof defaults[key] === 'boolean'
    ? el('input', { name: key, type: 'checkbox', checked: current[key] })
    : key === 'freeUntil' ? el('input', { name: key, type: 'date', value: current[key] ? new Date(current[key]).toISOString().slice(0, 10) : '' })
    : el('input', { name: key, type: 'number', min: '0', step: 'any', value: current[key], required: true }));
  const note = el('p', { role: 'status' });
  const form = el('form', { className: 'card stack' },
    ...inputs.map((i) => el('label', {}, t(`settings.${i.name}`), i)),
    el('button', { type: 'submit', className: 'btn', textContent: t('settings.save') }), note);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const data = Object.fromEntries(inputs.map((i) => [i.name, i.type === 'checkbox' ? i.checked : i.type === 'date' ? (i.value ? Date.parse(`${i.value}T23:59:59`) : 0) : Number(i.value)]));
    try { await fb.store.setDoc(ref, clean(data)); note.textContent = t('settings.saved'); }
    catch (error) { console.error(error); note.textContent = t('failed'); }
  });
  return form;
}

export default {
  id: 'settings',
  requires: ['admin'],
  slots: { 'admin:tabs': [{ order: 90, label: 'settings.title', render }] },
  strings: {
    ar: { title: 'الإعدادات', subscriptionMode: 'نظام الربح: اشتراك (لو مقفول: عمولة)', subscriptionPrice: 'سعر الاشتراك (ج.م)', subscriptionDays: 'مدة الاشتراك (يوم)', subscriptionTrialDays: 'الفترة المجانية قبل أول دفع (يوم)', freeUntil: 'عرض إطلاق مجاني حتى تاريخ', commissionFixed: 'عمولة ثابتة لكل طلب (ج.م)', commissionMin: 'أقل عمولة (0 = بدون)', commissionMax: 'أقصى عمولة (0 = بدون)', tier1From: 'شريحة 1 من مبلغ (0 = بدون)', tier1Percent: 'نسبة شريحة 1 %', tier2From: 'شريحة 2 من مبلغ (أكبر من 1)', tier2Percent: 'نسبة شريحة 2 %', commissionOn: 'تفعيل العمولة', commissionPercent: 'نسبة العمولة %', commissionOnOrder: 'العمولة وقت الطلب (لو مقفول: وقت الشحن)', refundCancelsCommission: 'إلغاء العمولة عند رد المبلغ للعميل', duesLimitOn: 'تفعيل حد المستحقات', duesLimit: 'حد المستحقات (ج.م)', returnsOn: 'تفعيل المرتجع', returnDays: 'مدة المرتجع (يوم)', followupDays: 'سؤال «وصلك؟» بعد (يوم)', onlinePaymentOn: 'تفعيل الدفع أونلاين', maintenanceOn: 'وضع الصيانة', save: 'حفظ', saved: 'تم الحفظ.' },
    en: { title: 'Settings', subscriptionMode: 'Subscription (off: commission)', subscriptionPrice: 'Subscription price', subscriptionDays: 'Subscription days', subscriptionTrialDays: 'Free days before first payment', freeUntil: 'Free launch until', commissionFixed: 'Fixed fee per order', commissionMin: 'Minimum fee (0 = none)', commissionMax: 'Maximum fee (0 = none)', tier1From: 'Tier 1 from', tier1Percent: 'Tier 1 %', tier2From: 'Tier 2 from', tier2Percent: 'Tier 2 %', commissionOn: 'Commission on', commissionPercent: 'Commission %', commissionOnOrder: 'Charge at order (off: at shipping)', refundCancelsCommission: 'Cancel commission on refund', duesLimitOn: 'Dues limit on', duesLimit: 'Dues limit (EGP)', returnsOn: 'Returns on', returnDays: 'Return days', followupDays: 'Delivery follow-up after (days)', onlinePaymentOn: 'Online payment on', maintenanceOn: 'Maintenance mode', save: 'Save', saved: 'Saved.' },
  },
};

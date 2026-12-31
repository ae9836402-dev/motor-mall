// الدفع بالضمان: مخفي تمامًا عن العملاء والتجار لحد ما الأدمن يفعّله.
import { el, page } from '../../core/dom.js';
import { getFirebase } from '../../core/firebase.js';
import { currentUser } from '../../core/session.js';
import { words } from '../../core/i18n.js';
import { config, balance, startPay, wallet } from './api.js';
import { adminTab } from './admin.js';

async function methods({ t }, fb) {
  const cfg = await config(fb);
  if (!cfg.online) return null;
  const pick = el('select', { 'aria-label': t('escrow.how') }, ...(cfg.cod ? [el('option', { value: 'cod', textContent: t('escrow.codOption') })] : []), el('option', { value: 'online', textContent: t('escrow.onlineOption') }));
  return { node: el('label', {}, t('escrow.how'), pick), value: () => pick.value, start: (ids) => startPay(fb, ids) };
}

async function onOrder({ t }, fb, id, order, role) {
  if (order.payment !== 'online') return null;
  if (order.status === 'awaiting_payment') return role === 'buyer' ? el('button', { type: 'button', className: 'btn', textContent: t('escrow.payNow'), onclick: () => startPay(fb, [id]).catch((error) => console.error(error)) }) : null;
  const saved = (await fb.store.getDoc(fb.store.doc(fb.db, 'escrow', id))).data();
  return saved ? el('p', { className: 'card', textContent: `${t('escrow.paidByBuyer')} ${saved.amount / 100} · ${t(`escrow.${saved.status}`)}` }) : null;
}

const visible = async (fb, uid) => (await config(fb)).online || (await balance(fb, uid)) > 0;
const notice = async (ctx, fb, uid) => ((await balance(fb, uid)) > 0 ? wallet(ctx, fb, uid) : null);

export default {
  id: 'escrow',
  requires: ['orders'],
  routes: { '/wallet': async (ctx) => {
    const fb = await getFirebase();
    const user = fb && await currentUser(fb);
    return page(ctx.t('escrow.wallet'), '', user ? await wallet(ctx, fb, user.uid) : el('a', { className: 'btn', href: '#/login', textContent: ctx.t('escrow.login') }));
  } },
  slots: {
    'account:menu': [{ order: 30, path: '/wallet', label: 'escrow.wallet', visible: (fb, user) => visible(fb, user.uid) }],
    'checkout:payment': [{ render: methods }],
    'order:sections': [{ render: onOrder }],
    'store:manage': [{ order: 55, label: 'escrow.wallet', visible, render: wallet }],
    'orders:notice': [{ render: notice }],
    'admin:tabs': [{ order: 14, label: 'escrow.title', render: adminTab }],
  },
  strings: words({ title: ['الدفع بالضمان', 'Escrow'], wallet: ['المحفظة', 'Wallet'], needVerify: ['السحب بيتفتح بعد التحقق من بياناتك.', 'Withdrawals open after verification.'], login: ['ادخل لحسابك', 'Log in'], how: ['طريقة الدفع', 'Payment method'], codOption: ['الدفع عند الاستلام', 'Cash on delivery'], onlineOption: ['ادفع أونلاين: فلوسك محجوزة لحد ما تستلم. المرتجع متاح خلال مدة المنتج.', 'Pay online, held until you confirm. Returns within the product window.'], payNow: ['ادفع الآن', 'Pay now'], paidByBuyer: ['العميل دفع للمنصة:', 'Buyer paid:'], waiting: ['معلق لحد ما مدة المرتجع تخلص', 'On hold during return window'], waitingSum: ['رصيد معلق (مدة المرتجع):', 'On hold:'], held: ['المبلغ محجوز', 'Held'], frozen: ['متجمد، الإدارة هتقرر', 'Frozen'], released: ['اتحول لمحفظة التاجر', 'Released'], refunded: ['رجع للعميل', 'Refunded'], balance: ['رصيد المحفظة (ج.م):', 'Balance (EGP):'], amount: ['المبلغ', 'Amount'], method: ['طريقة الاستلام', 'Payout method'], account: ['رقم المحفظة أو الحساب', 'Account'], min: ['أقل سحب:', 'Minimum:'], fee: ['رسوم السحب:', 'Fee:'], withdraw: ['اطلب سحب', 'Withdraw'], vodafone: ['فودافون كاش', 'Vodafone Cash'], instapay: ['إنستا باي', 'InstaPay'], bank: ['تحويل بنكي', 'Bank'], fawry: ['فوري', 'Fawry'], pending: ['قيد المراجعة', 'Pending'], paid: ['اتدفع', 'Paid'], rejected: ['مرفوض', 'Rejected'], online: ['تفعيل الدفع أونلاين بالضمان', 'Enable online escrow'], cod: ['تفعيل الدفع عند الاستلام', 'Enable cash on delivery'], minWithdrawal: ['أقل مبلغ للسحب', 'Min withdrawal'], feePercent: ['رسوم السحب %', 'Fee %'], autoDays: ['أيام السكوت قبل التجميد', 'Days before freeze'], save: ['حفظ', 'Save'], saved: ['تم الحفظ.', 'Saved.'], one: ['لازم طريقة دفع واحدة على الأقل.', 'Enable at least one method.'], heldTitle: ['فلوس محجوزة', 'Held funds'], withdrawals: ['طلبات السحب', 'Withdrawals'], paySeller: ['حوّل للتاجر', 'Pay seller'], refund: ['استرداد كامل', 'Full refund'], refundLessShipping: ['استرداد ناقص الشحن', 'Refund minus shipping'], none: ['مفيش.', 'Nothing.'] }),
};

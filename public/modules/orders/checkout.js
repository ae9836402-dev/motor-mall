import { myCar } from '../../core/mycar.js';
import { el, field, card } from '../../core/dom.js';
import { getFirebase } from '../../core/firebase.js';
import { currentUser } from '../../core/session.js';
import { governorates, governoratesEn, checkShipping } from './logic.js';
import { price } from './price.js';
import * as data from './data.js';

export async function checkout(ctx, lines, clear) {
  const { t } = ctx;
  const coupons = ctx.slot('checkout:coupon')[0];
  const fb = await getFirebase();
  const user = fb && await currentUser(fb);
  if (!user) return el('a', { className: 'btn', href: '#/login', textContent: t('orders.login') });
  if (lines.some((l) => l.part.ownerId === user.uid)) return card(t('orders.own'));
  const inputs = {
    name: el('input', { required: true, maxLength: 60 }),
    governorate: el('select', {}, ...governorates.map((g, i) => el('option', { value: g, textContent: ctx.lang === 'en' ? governoratesEn[i] : g }))),
    city: el('input', { required: true, maxLength: 60 }),
    address: el('input', { required: true, maxLength: 200 }),
    landmark: el('input', { maxLength: 100 }),
    phone: el('input', { type: 'tel', required: true }),
    altPhone: el('input', { type: 'tel' }),
    time: el('input', { maxLength: 100 }),
    car: el('input', { maxLength: 100, value: [myCar().make, myCar().model, myCar().year].filter(Boolean).join(' ') }),
    chassis: el('input', { maxLength: 30 }),
    notes: el('input', { maxLength: 200 }),
  };
  const code = coupons && el('input', { maxLength: 20 });
  const book = fb.store.doc(fb.db, 'addresses', user.uid);
  const saved = (await fb.store.getDoc(book)).data()?.list ?? [];
  const pick = saved.length ? el('select', { onchange: () => Object.entries(saved[pick.value] ?? {}).forEach(([k, v]) => { if (inputs[k]) inputs[k].value = v; }) },
    el('option', { value: '', textContent: t('orders.newAddress') }), ...saved.map((a, i) => el('option', { value: i, textContent: `${a.city} · ${a.address}` }))) : null;
  const summary = el('p', {});
  const preview = async () => {
    const coupon = code?.value.trim() ? await coupons.find(fb, code.value) : null;
    let total = 0, discount = 0;
    for (const l of lines) {
      const p = price(l.part, l.qty, coupon);
      total += p.total;
      discount += p.discount ?? 0;
    }
    summary.textContent = `${t('orders.discount')} ${discount} · ${t('orders.shippingFee')} ${fees} · ${t('orders.total')} ${total + fees}`;
  };
  const agree = el('input', { type: 'checkbox', required: true });
  const fees = lines.reduce((s, l) => s + (Number(l.part.shippingFee) || 0), 0);
  const methods = await ctx.slot('checkout:payment')[0]?.render(ctx, fb);
  const note = el('p', { role: 'status' });
  const button = el('button', { type: 'submit', className: 'btn', textContent: t('orders.confirm') });
  const form = el('form', { className: 'card stack' }, pick && field(t('orders.savedAddress'), pick), ...Object.entries(inputs).map(([k, i]) => field(t(`orders.${k}`), i)), code && field(t('orders.coupon'), code), summary, methods?.node ?? el('p', { textContent: t('orders.cod') }), el('label', {}, agree, ` ${t('orders.agree')}`), button, note);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const shipping = Object.fromEntries(Object.entries(inputs).map(([k, i]) => [k, i.value.trim()]));
    const problem = checkShipping(shipping);
    if (problem || !lines.length) return void (note.textContent = problem ? t(`orders.${problem}`) : '');
    button.disabled = true;
    try {
      let coupon;
      if (code?.value.trim()) {
        coupon = await coupons.find(fb, code.value);
        if (!coupon || !lines.some((l) => l.part.ownerId === coupon.ownerId)) { note.textContent = t('orders.badCoupon'); button.disabled = false; return; }
      }
      const payment = methods?.value() ?? 'cod';
      await fb.authInstance.currentUser.reload?.();
      await fb.authInstance.currentUser.getIdToken(true);
      if (fb.authInstance.currentUser.emailVerified === false) throw new Error('unverified');
      const made = await data.create(fb, lines, shipping, coupon, payment); clear();
      const list = [shipping, ...saved.filter((a) => a.address !== shipping.address)].slice(0, 5);
      await fb.store.setDoc(book, { list }).catch((error) => console.error(error)); if (payment === 'online') await methods.start(made.orderIds).catch((error) => console.error(error));
      location.hash = '/orders'; }
    catch (error) { console.error(error); note.textContent = t(error.message === 'unverified' ? 'orders.errUnverified' : 'orders.failedOrder'); button.disabled = false; }
  });
  if (code) code.onchange = () => preview().catch((error) => console.error(error));
  await preview();
  return form;
}

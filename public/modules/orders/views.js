import { el, page, card, param } from '../../core/dom.js';
import { getFirebase } from '../../core/firebase.js';
import { currentUser } from '../../core/session.js';
import { nextStatuses } from './logic.js';
import { chat } from './chat.js';
import { safely } from '../../core/safe.js';
import * as data from './data.js';

const row = (t, o) => el('a', { className: 'card', href: `#/order?id=${o.id}` }, el('strong', { textContent: o.title }), el('p', { textContent: `${o.total} · ${t(`orders.${o.status}`)}` }));
const rows = (t, items) => (items.length ? el('div', { className: 'grid' }, ...items.map((o) => row(t, o))) : card(t('orders.none')));

export async function mine(ctx) {
  const { t } = ctx;
  const fb = await getFirebase();
  const user = fb && await currentUser(fb);
  if (!user) return page(t('orders.title'), t('orders.intro'), el('a', { className: 'btn', href: '#/login', textContent: t('orders.login') }));
  const [bought, sold] = await Promise.all(['buyerId', 'sellerId'].map((key) => data.list(fb, fb.store.where(key, '==', user.uid))));
  const notices = await Promise.all(ctx.slot('orders:notice').map((x) => safely(() => x.render(ctx, fb, user.uid), null)));
  return page(t('orders.title'), t('orders.intro'), ...notices.filter(Boolean), rows(t, bought), sold.length ? el('section', {}, el('h2', { textContent: t('orders.incoming') }), rows(t, sold)) : null);
}

export async function show(ctx) {
  const { t } = ctx;
  const fb = await getFirebase();
  const user = fb && await currentUser(fb);
  const id = param('id');
  const order = user && id ? await data.one(fb, id) : null;
  if (!order) return page(t('notFound'), t('notFoundHint'));
  const role = order.sellerId === user.uid ? 'seller' : order.buyerId === user.uid ? 'buyer' : null;
  const s = order.shipping;
  const carrier = el('input', { placeholder: t('orders.carrier'), maxLength: 60 });
  const tracking = el('input', { placeholder: t('orders.tracking'), maxLength: 60 });
  const note = el('p', { role: 'status' });
  const actions = nextStatuses(order.status, role).map((status) => el('button', { type: 'button', className: 'btn', textContent: t(`orders.do_${status}`), onclick: async (event) => {
    const extra = status === 'delivered' ? { carrier: carrier.value.trim(), tracking: tracking.value.trim() } : {};
    if (status === 'delivered' && (!extra.carrier || !extra.tracking)) return void (note.textContent = t('orders.needTracking'));
    event.target.disabled = true;
    try { await data.move(fb, id, status, extra, ctx.slot('order:shipping'));
      for (const hook of ctx.slot('order:moved')) await safely(() => hook.run(fb, id), null);
      dispatchEvent(new HashChangeEvent('hashchange')); }
    catch (error) { console.error(error); note.textContent = t('failed'); event.target.disabled = false; }
  } }));
  const more = await Promise.all(ctx.slot('order:sections').map((x) => safely(() => x.render(ctx, fb, id, order, role), null)));
  return page(`${order.title} × ${order.qty}`, `${t(`orders.${order.status}`)} · ${order.total}`,
    order.status === 'cancelled' ? null : el('ol', { className: 'timeline' }, ...['pending', 'accepted', 'preparing', 'delivered', 'completed'].map((step, i, all) =>
      el('li', { className: i <= all.indexOf(order.status === 'accepted' && order.stage === 'preparing' ? 'preparing' : order.status) ? 'done' : '', textContent: t(`orders.${step}`) }))),
    card(`${s.name ?? ''} · ${s.governorate}، ${s.city}، ${s.address} ${s.landmark} · ${s.phone} ${s.altPhone} ${s.time}`),
    card(`${t('orders.shippingFee')} ${order.shippingFee ?? 0} · ${s.car ?? ''} ${s.chassis ?? ''} ${s.notes ?? ''}`),
    order.tracking ? card(`${order.carrier} · ${order.tracking}`) : null,
    role === 'seller' && order.status === 'accepted' ? el('div', { className: 'filters' }, carrier, tracking) : null,
    role === 'seller' && order.status === 'accepted' && order.stage !== 'preparing' ? el('button', { type: 'button', textContent: t('orders.do_preparing'), onclick: async () => {
      try { await fb.store.updateDoc(fb.store.doc(fb.db, 'orders', id), { stage: 'preparing' }); dispatchEvent(new HashChangeEvent('hashchange')); }
      catch (error) { console.error(error); note.textContent = t('failed'); }
    } }) : null,
    el('div', { className: 'filters' }, ...actions, el('button', { type: 'button', textContent: t('orders.print'), onclick: () => print() })), note,
    role ? chat(t, fb, id, user.uid, () => ctx.slot('order:message').forEach((h) => safely(() => h.run(fb, id), null))) : null, ...more.filter(Boolean));
}

export async function adminTab({ t }, fb) {
  return rows(t, await data.list(fb, fb.store.limit(100)));
}

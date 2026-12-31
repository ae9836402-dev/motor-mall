// إنشاء وإلغاء الطلب: السعر والمخزون والعمولة يحددها السيرفر.
import { userId } from './kyc-image.js';
import { feeOf, isFree } from '../../public/modules/dues/logic.js';
import { notify } from '../_shared/notify.js';
import { isHeld } from '../_shared/holding.js';
import { patch } from '../_shared/catalog.js';
import { credit, rid } from '../_shared/money.js';
import { connect } from '../_shared/db.js';
import { price } from '../../public/modules/orders/price.js';
import { checkShipping } from '../../public/modules/orders/logic.js';

const fail = (error, status = 400) => Response.json({ error }, { status });
const SHIP = ['name', 'governorate', 'city', 'address', 'landmark', 'phone', 'altPhone', 'time', 'car', 'chassis', 'notes'];

async function create(db, uid, body, env) {
  const shipping = Object.fromEntries(SHIP.map((k) => [k, String(body.shipping?.[k] ?? '').slice(0, 200)]));
  const lines = Array.isArray(body.lines) ? body.lines.slice(0, 20) : [];
  if (!lines.length || checkShipping(shipping)) return fail('input');
  if (new Set(lines.map((l) => l.id)).size !== lines.length) return fail('input');
  const settings = (await db.get('settings/app')) ?? {};
  if (settings.maintenanceOn) return fail('maintenance', 503);
  const pay = (await db.get('settings/escrow')) ?? {};
  const online = body.payment === 'online';
  if (online ? !pay.online : pay.cod === false) return fail('payment', 403);
  const ids = [];
  const onOrder = !settings.subscriptionMode && (settings.commissionOn ?? true) && (settings.commissionOnOrder ?? true);
  const code = String(body.coupon ?? '').trim().toUpperCase();
  const coupon = /^[A-Z0-9]{3,20}$/.test(code) ? await db.get(`coupons/${code}`) : null;
  if (code && !coupon?.active) return fail('coupon');
  const events = [], writes = [], fees = new Map(), held = new Map(), blocked = new Map();
  for (const { id, qty } of lines) {
    if (!/^[A-Za-z0-9]{1,128}$/.test(id) || !Number.isInteger(qty) || qty < 1 || qty > 99) return fail('input');
    const part = await db.get(`parts/${id}`);
    if (!part?.active || part.ownerId === uid) return fail('unavailable', 409);
    if (part.stock < qty) return fail('stock', 409);
    if (((await db.get(`strikes/${part.ownerId}`))?.count ?? 0) >= 3) return fail('unavailable', 409);
    const seller = part.ownerId;
    if (['rejected', 'resubmitted'].includes((await db.get(`kyc/${seller}`))?.status)) return fail('unavailable', 409);
    if (part?.storeId && (await db.get(`stores/${part.storeId}`))?.paused) return fail('paused', 409);
    if (!blocked.has(seller)) {
      let subscription = await db.get(`subscriptions/${seller}`);
      // أول طلب لتاجر ملوش معاد: تبدأ الفترة المجانية.
      if (settings.subscriptionMode && !subscription) {
        subscription = { until: Date.now() + (settings.subscriptionTrialDays ?? 30) * 864e5 };
        writes.push(db.write(`subscriptions/${seller}`, subscription, { create: true }));
      }
      blocked.set(seller, isHeld(settings, await db.get(`dues/${seller}`), subscription));
    }
    const hold = !online && blocked.get(seller);
    if (hold) held.set(seller, (held.get(seller) ?? 0) + 1);
    const amounts = price(part, qty, coupon && { ...coupon, code });
    const rate = (await db.get(`rates/${seller}`))?.percent;
    const commission = online && !settings.subscriptionMode && (settings.commissionOn ?? true) && !isFree(settings) ? Math.min(feeOf(amounts.total, settings, rate), Math.round(amounts.total * 100)) : 0;
    const fee = online ? 0 : onOrder ? (isFree(settings) ? 0 : feeOf(amounts.total, settings, rate)) : null;
    if (fee !== null) fees.set(part.ownerId, (fees.get(part.ownerId) ?? 0) + fee);
    writes.push(db.write(`parts/${id}`, { stock: part.stock - qty }, { guard: part.updateTime }));
    const orderId = rid();
    ids.push(orderId);
    if (!online) events.push([seller, hold ? 'held' : 'pending', orderId]);
    writes.push(db.write(`orders/${orderId}`, {
      buyerId: uid, sellerId: hold ? '' : seller, heldSellerId: hold ? seller : '', storeId: part.storeId, partId: id, title: part.title, storeId: part.storeId ?? '', returnDays: part.returnDays ?? settings.returnDays ?? 14, price: part.price, qty, ...amounts, shippingFee: Math.max(0, Number(part.shippingFee) || 0),
      shipping, payment: online ? 'online' : 'cod', ...(online ? { commission, paid: false } : {}), status: online ? 'awaiting_payment' : 'pending', carrier: '', tracking: '', ...(fee === null ? {} : { fee }),
    }, { create: true, stamp: 'createdAt' }));
  }
  for (const [seller, fee] of fees) {
    const dues = await db.get(`dues/${seller}`);
    writes.push(db.write(`dues/${seller}`, { balance: (dues?.balance ?? 0) + fee }, { guard: dues?.updateTime }));
  }
  for (const [seller, count] of held) {
    const box = await db.get(`held/${seller}`);
    writes.push(db.write(`held/${seller}`, { count: (box?.count ?? 0) + count }, { guard: box?.updateTime }));
  }
  await db.commit(writes);
  for (const event of events) await notify(db, env, ...event);
  return Response.json({ ok: true, orderIds: ids }, { status: 201 });
}

export async function cancel(db, uid, id) {
  if (!/^[A-Za-z0-9]{1,128}$/.test(id ?? '')) return fail('input');
  const order = await db.get(`orders/${id}`);
  if (!order || (order.buyerId !== uid && order.sellerId !== uid)) return fail('forbidden', 403);
  const seller = order.sellerId || order.heldSellerId;
  if (!['pending', 'awaiting_payment'].includes(order.status)) return fail('state', 409);
  const writes = [db.write(`orders/${id}`, { status: 'cancelled' }, { guard: order.updateTime })];
  const part = await db.get(`parts/${order.partId}`);
  if (part) writes.push(db.write(`parts/${order.partId}`, { stock: part.stock + order.qty }, { guard: part.updateTime }));
  // طلب مدفوع أونلاين: المبلغ يرجع لمحفظة العميل.
  const escrow = order.payment === 'online' ? await db.get(`escrow/${id}`) : null;
  if (escrow && escrow.status !== 'held') return fail('state', 409);
  if (escrow) writes.push(db.write(`escrow/${id}`, { status: 'refunded' }, { guard: escrow.updateTime }), await credit(db, escrow.buyerId, escrow.amount));
  // الطلب الملغي لا عمولة عليه.
  const dues = order.fee ? await db.get(`dues/${seller}`) : null;
  if (dues) writes.push(db.write(`dues/${seller}`, { balance: dues.balance - order.fee }, { guard: dues.updateTime }));
  if (!order.sellerId) {
    const box = await db.get(`held/${seller}`);
    if (box) writes.push(db.write(`held/${seller}`, { count: Math.max(0, box.count - 1) }, { guard: box.updateTime }));
  }
  await db.commit(writes);
  return Response.json({ ok: true });
}

// فك الحجز: التاجر نفسه أو الأدمن، وفقط لو التاجر مبقاش محجوز.
async function release(db, uid, seller) {
  if (!/^[A-Za-z0-9]{1,128}$/.test(seller ?? '') || (seller !== uid && !(await db.get(`admins/${uid}`)))) return fail('forbidden', 403);
  if (isHeld((await db.get('settings/app')) ?? {}, await db.get(`dues/${seller}`), await db.get(`subscriptions/${seller}`))) return fail('held', 409);
  const orders = await db.find('orders', 'heldSellerId', seller);
  const box = await db.get(`held/${seller}`);
  const writes = orders.map((x) => db.write(`orders/${x.id}`, { sellerId: seller, heldSellerId: '' }, { guard: x.updateTime }));
  if (box) writes.push(db.write(`held/${seller}`, { count: 0 }, { guard: box.updateTime }));
  if (writes.length) await db.commit(writes);
  return Response.json({ released: orders.length });
}

// الشراء يحتاج بريد متأكد (حسابات جوجل متأكدة تلقائيًا).
async function verified(token, env) {
  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${env.FIREBASE_API_KEY}`, { method: 'POST', body: JSON.stringify({ idToken: token }) });
  return res.ok && (await res.json()).users?.[0]?.emailVerified !== false;
}

export async function onRequestPost({ request, env }) {
  const token = request.headers.get('Authorization')?.replace('Bearer ', '');
  const uid = token && await userId(token, env);
  if (!uid) return fail('login', 401);
  const body = await request.json().catch(() => ({}));
  try {
    const base = await connect(env);
    // بعد أي تغيير في المخزون نحدّث النسخة المحفوظة، ومن غير ما فشلها يأثر على الطلب.
    const db = { ...base, commit: async (writes) => {
      await base.commit(writes);
      for (const w of writes) {
        const id = w.update?.name.match(/\/parts\/([^/]+)$/)?.[1];
        if (id && env.KYC) await patch(env, base, id).catch((error) => console.error(error.message));
      }
    } };
    if (!['release', 'cancel'].includes(body.action) && !(await verified(token, env))) return fail('unverified', 403);
    if (body.action === 'release') return await release(db, uid, body.seller);
    return body.action === 'cancel' ? await cancel(db, uid, body.id) : await create(db, uid, body, env);
  } catch (error) {
    console.error(error.message);
    return fail(error.message === 'conflict' ? 'conflict' : 'server', error.message === 'conflict' ? 409 : 500);
  }
}

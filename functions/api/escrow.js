// الدفع أونلاين بالضمان: دفع، تحرير، قرار الأدمن، سحب، وتجميد تلقائي.
import { cancel } from './order.js';
import { pushBatch } from '../_shared/request-push.js';
import { userId } from './kyc-image.js';
import { connect } from '../_shared/db.js';
import { notify } from '../_shared/notify.js';
import { settle, credit, rid } from '../_shared/money.js';

const fail = (error, status = 400) => Response.json({ error }, { status });
const ok = (data = {}) => Response.json({ ok: true, ...data });
const ID = /^[A-Za-z0-9]{1,128}$/;
const METHODS = ['vodafone', 'instapay', 'bank', 'fawry'];

async function pay(db, uid, body, env, origin) {
  if (!(await db.get('settings/escrow'))?.online) return fail('off', 403);
  if (!env.FAWATERAK_API_KEY) return fail('gateway', 503);
  const ids = [...new Set(Array.isArray(body.orderIds) ? body.orderIds : [])].slice(0, 20);
  if (!ids.length || !ids.every((id) => ID.test(id))) return fail('input');
  let amount = 0, shipping;
  for (const id of ids) {
    const o = await db.get(`orders/${id}`);
    if (!o || o.buyerId !== uid || o.status !== 'awaiting_payment') return fail('state', 409);
    amount += Math.round((o.total + (o.shippingFee ?? 0)) * 100);
    shipping = o.shipping;
  }
  const [first, ...rest] = String(shipping?.name ?? 'عميل').split(' ');
  const site = env.SITE_URL || origin;
  const res = await fetch(`${env.FAWATERAK_BASE_URL || 'https://app.fawaterk.com'}/api/v2/createInvoiceLink`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.FAWATERAK_API_KEY}` },
    body: JSON.stringify({ cartTotal: amount / 100, currency: 'EGP',
      customer: { first_name: first, last_name: rest.join(' ') || 'N/A', email: String(body.email ?? '').slice(0, 200), phone: shipping?.phone ?? '' },
      cartItems: [{ name: 'Motor Mall', price: amount / 100, quantity: 1 }], payLoad: { buyer: uid },
      redirectionUrls: { successUrl: `${site}/#/orders`, failUrl: `${site}/#/orders`, pendingUrl: `${site}/#/orders`, webhookUrl: `${site}/api/fawaterak-webhook` },
      sendEmail: false, sendSMS: false }),
  });
  const data = await res.json().catch(() => ({}));
  const key = String(data.data?.invoiceKey ?? '');
  if (data.status !== 'success' || !data.data?.url || !/^[A-Za-z0-9_-]{4,100}$/.test(key)) return fail('gateway', 502);
  // ربط الفاتورة بالطلبات: التأكيد بيعتمد على الربط ده مش على اللي جاي من بره.
  await db.commit([db.write(`payments/${key}`, { buyerId: uid, orders: ids.join(','), amount, done: false }, { create: true })]);
  return ok({ url: data.data.url });
}

async function release(db, uid, id, env) {
  const [order, escrow, dispute] = await Promise.all([db.get(`orders/${id}`), db.get(`escrow/${id}`), db.get(`disputes/${id}`)]);
  const complaint = await db.get(`complaints/${id}_${uid}`);
  if (!order || order.buyerId !== uid) return fail('forbidden', 403);
  if (order.status !== 'delivered' || escrow?.status !== 'held' || (dispute && !dispute.verdict) || ['open', 'in_review'].includes(complaint?.status)) return fail('state', 409);
  const days = order.returnDays ?? 14;
  await db.commit(days > 0
    ? [db.write(`escrow/${id}`, { status: 'waiting', availableAt: Date.now() + days * 864e5 }, { guard: escrow.updateTime }),
      db.write(`orders/${id}`, { status: 'completed' }, { guard: order.updateTime, stamp: 'completedAt' })]
    : await settle(db, id, order, escrow, 'paySeller'));
  await notify(db, env, escrow.sellerId, 'completed', id);
  return ok();
}

async function resolve(db, id, verdict) {
  if (!['paySeller', 'refund', 'refundLessShipping'].includes(verdict)) return fail('input');
  const [order, escrow] = await Promise.all([db.get(`orders/${id}`), db.get(`escrow/${id}`)]);
  if (!order || !['held', 'frozen', 'waiting'].includes(escrow?.status)) return fail('state', 409);
  await db.commit(await settle(db, id, order, escrow, verdict));
  return ok();
}

// مرتجع على طلب مدفوع أونلاين: عيب التاجر = استرداد كامل، غير كده ناقص الشحن.
async function returnDone(db, id) {
  const [order, escrow, back] = await Promise.all([db.get(`orders/${id}`), db.get(`escrow/${id}`), db.get(`returns/${id}`)]);
  if (back?.status !== 'approved' || escrow?.status !== 'waiting') return fail('state', 409);
  const verdict = ['damaged', 'different', 'mismatch'].includes(back.type) ? 'refund' : 'refundLessShipping';
  await db.commit([...await settle(db, id, order, escrow, verdict), db.write(`returns/${id}`, { status: 'refunded' }, { guard: back.updateTime })]);
  return ok();
}

async function withdraw(db, uid, body) {
  const cfg = (await db.get('settings/escrow')) ?? {};
  const amount = Math.round(Number(body.amount) * 100);
  const account = String(body.account ?? '').trim().slice(0, 100);
  const kyc = await db.get(`kyc/${uid}`);
  if (kyc && kyc.status !== 'approved') return fail('unverified', 403);
  const wallet = await db.get(`wallets/${uid}`);
  if (!(amount > 0) || !account || !METHODS.includes(body.method)) return fail('input');
  if (amount < (cfg.minWithdrawal ?? 0) * 100) return fail('min');
  if (amount > (wallet?.balance ?? 0)) return fail('balance', 409);
  const fee = Math.round(amount * (cfg.feePercent ?? 0) / 100);
  await db.commit([db.write(`wallets/${uid}`, { balance: wallet.balance - amount }, { guard: wallet.updateTime }),
    db.write(`withdrawals/${rid()}`, { uid, amount, fee, net: amount - fee, method: body.method, account, status: 'pending' }, { create: true, stamp: 'createdAt' })]);
  return ok();
}

async function decide(db, id, status) {
  const w = await db.get(`withdrawals/${id}`);
  if (w?.status !== 'pending' || !['paid', 'rejected'].includes(status)) return fail('state', 409);
  const writes = [db.write(`withdrawals/${id}`, { status }, { guard: w.updateTime })];
  if (status === 'rejected') writes.push(await credit(db, w.uid, w.amount));
  await db.commit(writes);
  return ok();
}

// سكوت العميل بعد الشحن: المبلغ يتجمد والأدمن يقرر، ومش بيتحول تلقائي.
async function sweep(db, env) {
  const days = (await db.get('settings/escrow'))?.autoDays ?? 7;
  const old = (await db.find('orders', 'status', 'delivered')).filter((o) => o.payment === 'online' && Date.parse(o.shippedAt) < Date.now() - days * 864e5);
  let frozen = 0;
  for (const o of old) {
    if (frozen >= 10) break;
    const escrow = await db.get(`escrow/${o.id}`);
    if (escrow?.status !== 'held') continue;
    await db.commit([db.write(`escrow/${o.id}`, { status: 'frozen' }, { guard: escrow.updateTime })]);
    frozen++;
  }
  // انتهت مدة المرتجع ومفيش مرتجع أو شكوى مفتوحة: المبلغ يتحول للتاجر.
  let released = 0;
  for (const w of await db.find('escrow', 'status', 'waiting')) {
    if (w.availableAt > Date.now() || released >= 10) continue;
    const [order, back, complaint] = await Promise.all([db.get(`orders/${w.id}`), db.get(`returns/${w.id}`), db.get(`complaints/${w.id}_${w.buyerId}`)]);
    if (!order || ['requested', 'approved'].includes(back?.status) || ['open', 'in_review'].includes(complaint?.status)) continue;
    await db.commit(await settle(db, w.id, order, w, 'paySeller'));
    released++;
  }
  let cancelled = 0;
  for (const o of (await db.find('orders', 'status', 'awaiting_payment')).filter((x) => Date.parse(x.createdAt) < Date.now() - 864e5).slice(0, 5)) {
    if ((await cancel(db, o.buyerId, o.id)).ok) cancelled++;
  }
  // إكمال تنبيهات طلبات القطع اللي ما خلصتش.
  const [waiting] = await db.find('requestNotices', 'done', false);
  if (waiting && (await db.get('settings/limits'))?.pushAll !== false) {
    const sellers = [...await db.find('kyc', 'status', 'approved'), ...await db.find('kyc', 'status', 'pending')].map((x) => x.id);
    await pushBatch(env, db, waiting.id, waiting, sellers);
  }
  return ok({ frozen, released, cancelled });
}

export async function onRequestPost({ request, env }) {
  const token = request.headers.get('Authorization')?.replace('Bearer ', '');
  const body = await request.json().catch(() => ({}));
  try {
    if (body.action === 'sweep') return env.CRON_SECRET && token === env.CRON_SECRET ? await sweep(await connect(env), env) : fail('forbidden', 403);
    const uid = token && await userId(token, env);
    if (!uid) return fail('login', 401);
    const db = await connect(env);
    if (body.action === 'pay') return await pay(db, uid, body, env, new URL(request.url).origin);
    if (body.action === 'withdraw') return await withdraw(db, uid, body);
    if (!ID.test(body.id ?? '')) return fail('input');
    if (body.action === 'release') return await release(db, uid, body.id, env);
    if (!(await db.get(`admins/${uid}`))) return fail('forbidden', 403);
    if (body.action === 'returnDone') return await returnDone(db, body.id);
    if (body.action === 'resolve') return await resolve(db, body.id, body.verdict);
    if (body.action === 'withdrawal') return await decide(db, body.id, body.status);
    return fail('input');
  } catch (error) {
    console.error(error.message);
    return fail(error.message === 'conflict' ? 'conflict' : 'server', error.message === 'conflict' ? 409 : 500);
  }
}

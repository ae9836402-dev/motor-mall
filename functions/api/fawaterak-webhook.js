// تأكيد الدفع من فواتيرك. التوقيع إجباري، والطلبات بتتحدد من ربط الفاتورة المحفوظ عندنا.
import { connect } from '../_shared/db.js';
import { notify } from '../_shared/notify.js';
import { credit } from '../_shared/money.js';

export async function onRequestPost({ request, env }) {
  const data = await request.json().catch(() => null);
  if (!data || !env.FAWATERAK_API_KEY) return new Response(null, { status: 400 });
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.FAWATERAK_API_KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  const signed = `InvoiceId=${data.invoice_id}&InvoiceKey=${data.invoice_key}&PaymentMethod=${data.payment_method}`;
  const hex = String(data.hashKey || data.hashkey || '');
  const sig = Uint8Array.from(hex.match(/../g) ?? [], (h) => parseInt(h, 16));
  if (!(await crypto.subtle.verify('HMAC', key, sig, new TextEncoder().encode(signed)))) return new Response(null, { status: 400 });
  if (data.invoice_status && String(data.invoice_status).toLowerCase() !== 'paid') return new Response('OK');
  if (!/^[A-Za-z0-9_-]{4,100}$/.test(String(data.invoice_key))) return new Response(null, { status: 400 });
  try {
    const db = await connect(env);
    const payment = await db.get(`payments/${data.invoice_key}`);
    if (!payment || payment.done) return new Response('OK');
    const writes = [db.write(`payments/${data.invoice_key}`, { done: true }, { guard: payment.updateTime })];
    const sellers = [];
    let late = 0;
    for (const id of payment.orders.split(',')) {
      const o = await db.get(`orders/${id}`);
      const amount = o ? Math.round((o.total + (o.shippingFee ?? 0)) * 100) : 0;
      // الطلب اتلغى أو اتدفع قبل كده: المبلغ يرجع لمحفظة العميل.
      if (o?.status !== 'awaiting_payment') { late += amount; continue; }
      writes.push(db.write(`orders/${id}`, { status: 'pending', paid: true }, { guard: o.updateTime }),
        db.write(`escrow/${id}`, { buyerId: o.buyerId, sellerId: o.sellerId, title: o.title, amount, commission: o.commission ?? 0, shipping: Math.round((o.shippingFee ?? 0) * 100), status: 'held' }, { create: true, stamp: 'createdAt' }));
      sellers.push([o.sellerId, id]);
    }
    if (late) writes.push(await credit(db, payment.buyerId, late));
    await db.commit(writes);
    for (const [seller, id] of sellers) await notify(db, env, seller, 'paid', id);
    return new Response('OK');
  } catch (error) {
    console.error(error.message);
    return new Response(null, { status: 500 });
  }
}

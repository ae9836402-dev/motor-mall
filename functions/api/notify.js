// إشعار الطرف الآخر في الطلب، أو إشعار جماعي من الأدمن.
import { userId } from './kyc-image.js';
import { connect } from '../_shared/db.js';
import { notify, push } from '../_shared/notify.js';

const reply = (status) => new Response(null, { status });

export async function onRequestPost({ request, env }) {
  const token = request.headers.get('Authorization')?.replace('Bearer ', '');
  const uid = token && await userId(token, env);
  if (!uid) return reply(401);
  const body = await request.json().catch(() => ({}));
  const db = await connect(env);
  if (body.broadcast) {
    if (!(await db.get(`admins/${uid}`))) return reply(403);
    await db.commit([db.write(`announcements/${crypto.randomUUID().replaceAll('-', '')}`, { text: String(body.broadcast).slice(0, 500) }, { create: true, stamp: 'createdAt' })]);
    // حد Cloudflare للطلبات الفرعية: أول 40 جهاز للتنبيه، والإشعار داخل الموقع للجميع.
    for (const sub of (await db.find('pushSubs', 'active', true)).slice(0, 40)) await push(env, sub.endpoint).catch(() => {});
    return reply(201);
  }
  if (body.partId) {
    if (!(await db.get(`admins/${uid}`)) || !/^[A-Za-z0-9]{1,128}$/.test(body.partId)) return reply(403);
    const part = await db.get(`parts/${body.partId}`);
    if (part) await notify(db, env, part.ownerId, part.hidden ? 'hidden' : 'restored', '');
    return reply(201);
  }
  if (!/^[A-Za-z0-9]{1,128}$/.test(body.orderId ?? '')) return reply(400);
  const order = await db.get(`orders/${body.orderId}`);
  if (!order || (order.buyerId !== uid && order.sellerId !== uid)) return reply(403);
  const to = order.buyerId === uid ? order.sellerId : order.buyerId;
  if (to) await notify(db, env, to, body.chat ? 'message' : order.status, body.orderId);
  return reply(201);
}

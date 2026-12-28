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
  if (body.complaintId) {
    if (!/^[A-Za-z0-9_]{1,260}$/.test(body.complaintId)) return reply(400);
    const c = await db.get(`complaints/${body.complaintId}`);
    if (!c) return reply(404);
    if (uid !== c.uid && uid !== c.againstId && !(await db.get(`admins/${uid}`))) return reply(403);
    for (const to of [c.uid, c.againstId].filter((x) => x && x !== uid)) await notify(db, env, to, 'complaint', '');
    return reply(201);
  }
  if (body.requestId) {
    if (!/^[A-Za-z0-9]{1,128}$/.test(body.requestId)) return reply(400);
    const request_ = await db.get(`partRequests/${body.requestId}`);
    if (!request_ || request_.uid !== uid) return reply(403);
    const cfg = (await db.get('settings/limits')) ?? {};
    if (cfg.requestNotify === false) return reply(201);
    const sellers = (await db.find('kyc', 'status', 'approved')).map((x) => x.id).filter((id) => id !== uid);
    // المؤشر المحفوظ بيمنع التكرار: الإشعار جوه الموقع مرة، والتنبيه على دفعات.
    let notice = await db.get(`requestNotices/${body.requestId}`);
    if (!notice) {
      const id = () => crypto.randomUUID().replaceAll('-', '');
      await db.commit([db.write(`requestNotices/${body.requestId}`, { pushed: 0 }, { create: true })]);
      for (let i = 0; i < sellers.length; i += 400) {
        await db.commit(sellers.slice(i, i + 400).map((to) => db.write(`notifications/${id()}`, { to, type: 'request', orderId: '', read: false }, { create: true, stamp: 'createdAt' })));
      }
      notice = await db.get(`requestNotices/${body.requestId}`);
    }
    if (cfg.pushAll === false || notice.pushed >= sellers.length) return Response.json({ more: false }, { status: 201 });
    const end = notice.pushed + 18;
    await db.commit([db.write(`requestNotices/${body.requestId}`, { pushed: end }, { guard: notice.updateTime })]);
    for (const to of sellers.slice(notice.pushed, end)) {
      const sub = await db.get(`pushSubs/${to}`);
      if (sub) await push(env, sub.endpoint).catch(() => {});
    }
    return Response.json({ more: end < sellers.length }, { status: 201 });
  }
  if (body.returnId) {
    if (!/^[A-Za-z0-9]{1,128}$/.test(body.returnId)) return reply(400);
    const back = await db.get(`returns/${body.returnId}`);
    if (!back || back.buyerId !== uid) return reply(403);
    if ((await db.get('settings/limits'))?.returnNotify === false || await db.get(`returnNotices/${body.returnId}`)) return reply(201);
    await db.commit([db.write(`returnNotices/${body.returnId}`, { sent: true }, { create: true })]);
    await notify(db, env, back.sellerId, 'return', body.returnId);
    return reply(201);
  }
  if (body.offerId) {
    if (!/^[A-Za-z0-9_]{1,260}$/.test(body.offerId)) return reply(400);
    const offer = await db.get(`partOffers/${body.offerId}`);
    if (!offer || offer.sellerId !== uid) return reply(403);
    await notify(db, env, offer.buyerId, 'offer', '');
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

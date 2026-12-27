// متابعة التوصيل: سؤال بعد مدة التوصيل وتذكير واحد بعد يوم. لا يحرك فلوس.
import { connect } from '../_shared/db.js';
import { notify } from '../_shared/notify.js';

export function due(order, days, now) {
  const age = now - Date.parse(order.shippedAt ?? '');
  const sent = order.followups ?? 0;
  return sent < 2 && age >= (days + sent) * 864e5;
}

export async function onRequestPost({ request, env }) {
  if (!env.CRON_SECRET || request.headers.get('Authorization') !== `Bearer ${env.CRON_SECRET}`) return new Response(null, { status: 401 });
  const db = await connect(env);
  const days = (await db.get('settings/app'))?.followupDays ?? 3;
  // 15 طلب في التشغيلة بسبب حد الطلبات الفرعية.
  const late = (await db.find('orders', 'status', 'delivered')).filter((o) => due(o, days, Date.now())).slice(0, 15);
  for (const order of late) {
    await db.commit([db.write(`orders/${order.id}`, { followups: (order.followups ?? 0) + 1 }, { guard: order.updateTime })]);
    await notify(db, env, order.buyerId, 'followup', order.id);
  }
  return Response.json({ sent: late.length });
}

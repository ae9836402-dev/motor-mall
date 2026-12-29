// عدّ زيارة متجر (المتصفح بيبعتها مرة في اليوم).
import { connect } from '../_shared/db.js';

export async function onRequestPost({ request, env }) {
  const { storeId } = await request.json().catch(() => ({}));
  if (!/^[A-Za-z0-9]{1,128}_[0-9]{1,3}$/.test(storeId ?? '')) return new Response(null, { status: 400 });
  try {
    const db = await connect(env);
    const stats = await db.get(`storeStats/${storeId}`);
    if (!stats && !(await db.get(`stores/${storeId}`))) return new Response(null, { status: 404 });
    const day = `d${new Date().toISOString().slice(0, 10).replaceAll('-', '')}`;
    await db.commit([db.write(`storeStats/${storeId}`, { total: (stats?.total ?? 0) + 1, [day]: (stats?.[day] ?? 0) + 1 }, { guard: stats?.updateTime })]);
    return new Response(null, { status: 204 });
  } catch {
    return new Response(null, { status: 204 }); // تعارض نادر: العدّ مش حرج.
  }
}

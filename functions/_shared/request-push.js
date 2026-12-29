// دفعة تنبيهات لتجار طلب القطعة. المؤشر المحفوظ بيمنع التكرار.
import { push } from './notify.js';

export async function pushBatch(env, db, id, notice, sellers) {
  const end = notice.pushed + 18;
  const done = end >= sellers.length;
  await db.commit([db.write(`requestNotices/${id}`, { pushed: end, done }, { guard: notice.updateTime })]);
  for (const to of sellers.slice(notice.pushed, end)) {
    const sub = await db.get(`pushSubs/${to}`);
    if (sub) await push(env, sub.endpoint).catch(() => {});
  }
  return !done;
}

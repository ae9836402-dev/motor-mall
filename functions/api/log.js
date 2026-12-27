// تسجيل أخطاء المتصفح. من غير بيانات شخصية: الرسالة والمسار فقط.
import { connect } from '../_shared/db.js';

export async function onRequestPost({ request, env }) {
  const body = await request.json().catch(() => ({}));
  const clean = (v, n) => String(v ?? '').replace(/\S+@\S+|\d{7,}/g, '*').slice(0, n);
  if (!body.message) return new Response(null, { status: 400 });
  try {
    const db = await connect(env);
    await db.commit([db.write(`errorLog/${crypto.randomUUID().replaceAll('-', '')}`, { message: clean(body.message, 300), path: clean(body.path, 100) }, { create: true, stamp: 'createdAt' })]);
  } catch (error) { console.error(error.message); }
  return new Response(null, { status: 204 });
}

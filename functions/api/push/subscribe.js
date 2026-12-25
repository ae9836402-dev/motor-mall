// حفظ جهاز المستخدم
import { uidFrom } from '../../_auth.js';
const allowed = /^https:\/\/[^/]+\.(googleapis\.com|push\.apple\.com|mozilla\.com|windows\.com)\//;

export async function onRequestPost({ request, env }) {
  const uid = await uidFrom(request);
  const { endpoint } = await request.json();
  if (!uid || !allowed.test(endpoint)) return new Response('bad request', { status: 400 });
  const key = `private/push/${uid}.json`;
  const old = await (await env.IMAGES.get(key))?.json() ?? [];
  await env.IMAGES.put(key, JSON.stringify([endpoint, ...old.filter((e) => e !== endpoint)].slice(0, 5)));
  return Response.json({ ok: true });
}

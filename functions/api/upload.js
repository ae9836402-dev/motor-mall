// رفع صورة إلى R2. ?private=1 للبطاقة
import { uidFrom } from '../_auth.js';

export async function onRequestPost({ request, env }) {
  const type = request.headers.get('content-type');
  const extension = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[type];
  const uid = await uidFrom(request);
  if (!uid) return new Response('unauthorized', { status: 401 });
  const body = await request.arrayBuffer();
  if (!extension || body.byteLength > 2 * 1024 * 1024) return new Response('bad file', { status: 400 });
  const folder = new URL(request.url).searchParams.has('private') ? 'private/' : '';
  const key = `${folder}${uid}/${crypto.randomUUID()}.${extension}`;
  await env.IMAGES.put(key, body, { httpMetadata: { contentType: type } });
  return Response.json({ url: `/images/${key}` });
}

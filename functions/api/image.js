// صور القطع (R2 باسم IMAGES). الرفع للتاجر الموثق فقط، والعرض للجميع.
import { checkImage } from '../_shared/image-check.js';
import { userId, imageType } from './kyc-image.js';

const MAX = 3 * 1024 * 1024;
const reply = (status) => new Response(null, { status });

export async function onRequest({ request, env, waitUntil }) {
  if (request.method === 'GET') {
    const key = new URL(request.url).searchParams.get('key') ?? '';
    if (!/^parts\/[A-Za-z0-9]+\/[a-f0-9-]{36}$/.test(key)) return reply(400);
    const file = await env.IMAGES.get(key);
    if (!file) return reply(404);
    return new Response(file.body, { headers: { 'Content-Type': file.httpMetadata.contentType, 'Cache-Control': 'public, max-age=31536000, immutable' } });
  }
  if (request.method !== 'POST') return reply(405);
  const token = request.headers.get('Authorization')?.replace('Bearer ', '');
  const uid = token && await userId(token, env);
  if (!uid) return reply(401);
  const kyc = await fetch(`https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/kyc/${uid}`, { headers: { Authorization: `Bearer ${token}` } });
  if (!kyc.ok || !['pending', 'approved'].includes((await kyc.json()).fields?.status?.stringValue)) return reply(403);
  if (Number(request.headers.get('Content-Length')) > MAX) return reply(413);
  const body = await request.arrayBuffer();
  if (body.byteLength > MAX) return reply(413);
  const type = imageType(new Uint8Array(body));
  if (!type) return reply(415);
  const key = `parts/${uid}/${crypto.randomUUID()}`;
  await env.IMAGES.put(key, body, { httpMetadata: { contentType: type } });
  waitUntil?.(checkImage(env, body, type, key, uid));
  return Response.json({ key }, { status: 201 });
}

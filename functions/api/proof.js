// صور إثبات التحويل: يرفعها التاجر، ويشوفها هو والأدمن فقط.
import { userId, imageType } from './kyc-image.js';

const MAX = 3 * 1024 * 1024;
const reply = (status) => new Response(null, { status });

export async function onRequest({ request, env }) {
  const token = request.headers.get('Authorization')?.replace('Bearer ', '');
  const uid = token && await userId(token, env);
  if (!uid) return reply(401);
  if (request.method === 'POST') {
    if (Number(request.headers.get('Content-Length')) > MAX) return reply(413);
    const body = await request.arrayBuffer();
    if (body.byteLength > MAX) return reply(413);
    const type = imageType(new Uint8Array(body));
    if (!type) return reply(415);
    const key = `proofs/${uid}/${crypto.randomUUID()}`;
    await env.KYC.put(key, body, { httpMetadata: { contentType: type } });
    return Response.json({ key }, { status: 201 });
  }
  if (request.method !== 'GET') return reply(405);
  const key = new URL(request.url).searchParams.get('key') ?? '';
  const match = key.match(/^proofs\/([A-Za-z0-9]+)\/[a-f0-9-]{36}$/);
  if (!match) return reply(400);
  if (match[1] !== uid) {
    const admin = await fetch(`https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/admins/${uid}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!admin.ok) return reply(403);
  }
  const file = await env.KYC.get(key);
  if (!file) return reply(404);
  return new Response(file.body, { headers: { 'Content-Type': file.httpMetadata.contentType, 'Cache-Control': 'no-store' } });
}

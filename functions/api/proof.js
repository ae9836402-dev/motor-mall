// صور إثبات التحويل: يرفعها التاجر، ويشوفها هو والأدمن فقط.
import { userId, imageType } from './kyc-image.js';

const MAX = 3 * 1024 * 1024;
const reply = (status) => new Response(null, { status });

export async function onRequest({ request, env }) {
  const token = request.headers.get('Authorization')?.replace('Bearer ', '');
  const uid = token && await userId(token, env);
  if (!uid) return reply(401);
  const url = new URL(request.url);
  const root = `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents`;
  // القواعد بتسمح بقراءة الطلب لطرفيه والأدمن فقط.
  const inOrder = async (id) => (await fetch(`${root}/orders/${id}`, { headers: { Authorization: `Bearer ${token}` } })).ok;
  if (request.method === 'POST') {
    if (Number(request.headers.get('Content-Length')) > MAX) return reply(413);
    const body = await request.arrayBuffer();
    if (body.byteLength > MAX) return reply(413);
    const type = imageType(new Uint8Array(body));
    if (!type) return reply(415);
    const chat = url.searchParams.get('chat') ?? '';
    if (chat && !(/^[A-Za-z0-9]{1,128}$/.test(chat) && await inOrder(chat))) return reply(403);
    const prefix = chat ? `chat/${chat}` : url.searchParams.get('kind') === 'request' ? `requests/${uid}` : `proofs/${uid}`;
    const key = `${prefix}/${crypto.randomUUID()}`;
    await env.KYC.put(key, body, { httpMetadata: { contentType: type } });
    return Response.json({ key }, { status: 201 });
  }
  if (request.method !== 'GET') return reply(405);
  const key = new URL(request.url).searchParams.get('key') ?? '';
  const shared = key.match(/^(chat|requests)\/([A-Za-z0-9]+)\/[a-f0-9-]{36}$/);
  if (shared) {
    if (shared[1] === 'chat' && !(await inOrder(shared[2]))) return reply(403);
    if (shared[1] === 'requests' && shared[2] !== uid) {
      const read = (path) => fetch(`${root}/${path}`, { headers: { Authorization: `Bearer ${token}` } });
      const kyc = await read(`kyc/${uid}`);
      const seller = kyc.ok && ['pending', 'approved'].includes((await kyc.json()).fields?.status?.stringValue);
      if (!seller && !(await read(`admins/${uid}`)).ok) return reply(403);
    }
    const object = await env.KYC.get(key);
    return object ? new Response(object.body, { headers: { 'Content-Type': object.httpMetadata.contentType, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } }) : reply(404);
  }
  const match = key.match(/^proofs\/([A-Za-z0-9]+)\/[a-f0-9-]{36}$/);
  if (!match) return reply(400);
  // التاجر يشوف صور المرتجع على طلبه فقط، ولازم تكون من رفع المشتري نفسه.
  const ret = new URL(request.url).searchParams.get('ret') ?? '';
  let allowed = match[1] === uid;
  if (!allowed && /^[A-Za-z0-9]{1,128}$/.test(ret)) {
    const res = await fetch(`https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/returns/${ret}`, { headers: { Authorization: `Bearer ${token}` } });
    const f = res.ok ? (await res.json()).fields : null;
    allowed = f?.sellerId?.stringValue === uid && f.buyerId?.stringValue === match[1] && !!f.images?.arrayValue?.values?.some((v) => v.stringValue === key);
  }
  if (!allowed) {
    const admin = await fetch(`https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/admins/${uid}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!admin.ok) return reply(403);
  }
  const file = await env.KYC.get(key);
  if (!file) return reply(404);
  return new Response(file.body, { headers: { 'Content-Type': file.httpMetadata.contentType, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
}

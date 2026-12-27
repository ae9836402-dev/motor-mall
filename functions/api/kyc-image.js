// صور البطاقة في R2 (ربط اسمه KYC). المتغيرات: FIREBASE_API_KEY و FIREBASE_PROJECT_ID.
const MAX = 3 * 1024 * 1024;
const reply = (status) => new Response(null, { status });

export async function userId(token, env) {
  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${env.FIREBASE_API_KEY}`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: token }) });
  return res.ok ? (await res.json()).users?.[0]?.localId : null;
}
const admin = async (uid, token, env) => (await fetch(
  `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/admins/${uid}`,
  { headers: { Authorization: `Bearer ${token}` } })).ok;

export const imageType = (b) => (b[0] === 0xff && b[1] === 0xd8 ? 'image/jpeg'
  : b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 ? 'image/png' : null);

export async function onRequest({ request, env }) {
  const token = request.headers.get('Authorization')?.replace('Bearer ', '');
  const uid = token && await userId(token, env);
  if (!uid) return reply(401);
  const params = new URL(request.url).searchParams;
  const side = params.get('side');
  if (side !== 'front' && side !== 'back') return reply(400);

  if (request.method === 'POST') {
    if (Number(request.headers.get('Content-Length')) > MAX) return reply(413);
    const body = await request.arrayBuffer();
    if (body.byteLength > MAX) return reply(413);
    const type = imageType(new Uint8Array(body));
    if (!type) return reply(415);
    await env.KYC.put(`kyc/${uid}/${side}`, body, { httpMetadata: { contentType: type } });
    return reply(201);
  }
  if (request.method !== 'GET') return reply(405);
  const owner = params.get('uid');
  if (!/^[A-Za-z0-9]{1,128}$/.test(owner ?? '') || !(await admin(uid, token, env))) return reply(403);
  const file = await env.KYC.get(`kyc/${owner}/${side}`);
  if (!file) return reply(404);
  return new Response(file.body, { headers: { 'Content-Type': file.httpMetadata.contentType, 'Cache-Control': 'no-store' } });
}

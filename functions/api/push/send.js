// إرسال إشعار لطرف في طلب
import { firebaseConfig } from '../../../public/src/config/firebase.js';
import { vapidPublicKey } from '../../../public/src/config/push.js';

const b64 = (data) => btoa(String.fromCharCode(...new Uint8Array(data))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
const text = (value) => b64(new TextEncoder().encode(JSON.stringify(value)));

export async function onRequestPost({ request, env }) {
  const { to, orderId } = await request.json();
  if (!/^\w+$/.test(orderId) || !env.VAPID_PRIVATE_JWK) return new Response('bad request', { status: 400 });
  // قواعد Firebase بترجع الطلب لأطرافه والأدمن بس
  const order = await fetch(`https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/orders/${orderId}`,
    { headers: { authorization: request.headers.get('authorization') ?? '' } });
  if (!order.ok) return new Response('forbidden', { status: 403 });
  const { fields } = await order.json();
  if (![fields.customerId.stringValue, fields.storeId.stringValue].includes(to)) return new Response('forbidden', { status: 403 });
  const endpoints = await (await env.IMAGES.get(`private/push/${to}.json`))?.json() ?? [];
  const key = await crypto.subtle.importKey('jwk', JSON.parse(env.VAPID_PRIVATE_JWK),
    { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  await Promise.allSettled(endpoints.map(async (endpoint) => {
    const unsigned = `${text({ typ: 'JWT', alg: 'ES256' })}.${text({ aud: new URL(endpoint).origin,
      exp: Math.floor(Date.now() / 1000) + 3600, sub: new URL(request.url).origin })}`;
    const signature = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(unsigned));
    return fetch(endpoint, { method: 'POST',
      headers: { TTL: '86400', authorization: `vapid t=${unsigned}.${b64(signature)}, k=${vapidPublicKey}` } });
  }));
  return Response.json({ ok: true });
}

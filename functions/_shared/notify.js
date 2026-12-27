// إشعار داخل الموقع + تنبيه على الجهاز (Web Push من غير محتوى).
const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const json = (o) => b64url(new TextEncoder().encode(JSON.stringify(o)));
const HOSTS = /(\.googleapis\.com|\.mozilla\.com|\.windows\.com|\.apple\.com)$/;

export async function push(env, endpoint) {
  if (!env.VAPID_PRIVATE || !env.VAPID_PUBLIC) return false;
  let url;
  try { url = new URL(endpoint); } catch { return false; }
  if (url.protocol !== 'https:' || !HOSTS.test(url.hostname)) return false;
  const key = await crypto.subtle.importKey('jwk', JSON.parse(env.VAPID_PRIVATE), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const body = `${json({ typ: 'JWT', alg: 'ES256' })}.${json({ aud: url.origin, exp: Math.floor(Date.now() / 1000) + 3600, sub: 'https://motor-mall.pages.dev' })}`;
  const signature = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(body));
  const res = await fetch(url, { method: 'POST', headers: { TTL: '86400', Authorization: `vapid t=${body}.${b64url(new Uint8Array(signature))}, k=${env.VAPID_PUBLIC}` } });
  return res.ok;
}

// فشل الإشعار لا يفشل العملية الأصلية.
export async function notify(db, env, to, type, orderId) {
  try {
    await db.commit([db.write(`notifications/${crypto.randomUUID().replaceAll('-', '')}`, { to, type, orderId, read: false }, { create: true, stamp: 'createdAt' })]);
    const sub = await db.get(`pushSubs/${to}`);
    if (sub) await push(env, sub.endpoint);
  } catch (error) { console.error(error.message); }
}

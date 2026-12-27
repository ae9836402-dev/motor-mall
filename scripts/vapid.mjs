// يولّد مفاتيح التنبيهات. شغّله مرة واحدة: node scripts/vapid.mjs
const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const publicKey = Buffer.from(await crypto.subtle.exportKey('raw', pair.publicKey)).toString('base64url');
console.log('VAPID_PUBLIC (في Cloudflare وفي public/config/push.js):', publicKey);
console.log('VAPID_PRIVATE (سري، في Cloudflare فقط):', JSON.stringify(await crypto.subtle.exportKey('jwk', pair.privateKey)));

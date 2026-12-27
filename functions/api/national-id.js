// تشفير الرقم القومي (AES-GCM). المفتاح في متغير سري KYC_SECRET ولا يصل للمتصفح.
import { userId } from './kyc-image.js';
import { connect } from '../_shared/db.js';

export async function fingerprint(number, secret) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(number)))].map((b) => b.toString(16).padStart(2, '0')).join('');
}
const newId = () => crypto.randomUUID().replaceAll('-', '');

const enc = new TextEncoder();
const key = async (secret) => crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', enc.encode(secret)), 'AES-GCM', false, ['encrypt', 'decrypt']);
const b64 = (bytes) => btoa(String.fromCharCode(...bytes));
const unb64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
// ربط النص المشفر بصاحبه يمنع نقله لحساب تاني.
const params = (iv, uid) => ({ name: 'AES-GCM', iv, additionalData: enc.encode(uid) });

export async function seal(number, uid, secret) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(params(iv, uid), await key(secret), enc.encode(number));
  return `${b64(iv)}.${b64(new Uint8Array(data))}`;
}
export async function open(cipher, uid, secret) {
  const [iv, data] = cipher.split('.').map(unb64);
  return new TextDecoder().decode(await crypto.subtle.decrypt(params(iv, uid), await key(secret), data));
}

export async function onRequestPost({ request, env }) {
  const token = request.headers.get('Authorization')?.replace('Bearer ', '');
  const uid = token && await userId(token, env);
  if (!uid) return new Response(null, { status: 401 });
  if (!env.KYC_SECRET) return new Response(null, { status: 503 });
  const body = await request.json().catch(() => ({}));
  if (body.cipher) {
    const admin = await fetch(`https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/admins/${uid}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!admin.ok) return new Response(null, { status: 403 });
    let number;
    try { number = await open(String(body.cipher), String(body.owner), env.KYC_SECRET); }
    catch { return new Response(null, { status: 400 }); }
    // لا يظهر الرقم إلا بعد تسجيل الاطلاع.
    const db = await connect(env);
    await db.commit([db.write(`accessLog/${newId()}`, { admin: uid, owner: String(body.owner) }, { create: true, stamp: 'createdAt' })]);
    return Response.json({ number }, { headers: { 'Cache-Control': 'no-store' } });
  }
  if (!/^\d{14}$/.test(body.number)) return new Response(null, { status: 400 });
  const db = await connect(env);
  const hash = await fingerprint(body.number, env.KYC_SECRET);
  const used = await db.get(`nidHashes/${hash}`);
  if (used && used.uid !== uid) return new Response(null, { status: 409 });
  const cipher = await seal(body.number, uid, env.KYC_SECRET);
  const mine = await db.get(`nidOwners/${uid}`);
  const writes = [db.write(`nidOwners/${uid}`, { cipher, hash }, { guard: mine?.updateTime })];
  if (!used) writes.push(db.write(`nidHashes/${hash}`, { uid }, { create: true }));
  // صاحب الحساب لو صحح رقمه، الرقم القديم يتحرر.
  if (mine?.hash && mine.hash !== hash) writes.push({ delete: db.name(`nidHashes/${mine.hash}`) });
  await db.commit(writes);
  return Response.json({ cipher });
}

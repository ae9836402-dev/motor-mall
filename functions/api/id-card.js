// صورة البطاقة للأدمن فقط
import { uidFrom } from '../_auth.js';
import { firebaseConfig } from '../../public/src/config/firebase.js';

export async function onRequestGet({ request, env }) {
  const uid = await uidFrom(request);
  const admin = uid && await fetch(`https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/admins/${uid}`,
    { headers: { authorization: request.headers.get('authorization') } });
  const key = new URL(request.url).searchParams.get('key');
  if (!admin?.ok || !key?.startsWith('private/')) return new Response('forbidden', { status: 403 });
  const file = await env.IMAGES.get(key);
  if (!file) return new Response('not found', { status: 404 });
  return new Response(file.body, { headers: { 'content-type': file.httpMetadata.contentType, 'cache-control': 'no-store' } });
}

// مسودة مقال للأدمن فقط، عبر Cloudflare Workers AI (ربط اسمه AI).
import { userId } from './kyc-image.js';

export async function onRequestPost({ request, env }) {
  const token = request.headers.get('Authorization')?.replace('Bearer ', '');
  const uid = token && await userId(token, env);
  if (!uid) return new Response(null, { status: 401 });
  const admin = await fetch(`https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/admins/${uid}`, { headers: { Authorization: `Bearer ${token}` } });
  if (!admin.ok) return new Response(null, { status: 403 });
  const topic = String((await request.json().catch(() => ({}))).topic ?? '').trim().slice(0, 200);
  if (!topic) return new Response(null, { status: 400 });
  const out = await env.AI.run(env.AI_MODEL || '@cf/qwen/qwen3-30b-a3b-fp8', {
    messages: [
      { role: 'system', content: 'اكتب مقالًا عربيًا واضحًا عن صيانة السيارات وقطع الغيار، نصًا عاديًا بدون Markdown. لا تخترع أسعارًا أو أرقامًا أو أسماء شركات.' },
      { role: 'user', content: topic },
    ],
    max_tokens: 1500,
  });
  const text = String(out.response ?? out.choices?.[0]?.message?.content ?? '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
  return text ? Response.json({ text }) : new Response(null, { status: 502 });
}

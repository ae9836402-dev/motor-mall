// حد تقريبي للطلبات لكل عنوان IP داخل كل نسخة سيرفر. للحماية القوية استخدم قواعد Cloudflare.
const hits = new Map();
export function allow(ip, now = Date.now(), max = 30, windowMs = 60000) {
  if (hits.size > 5000) hits.clear();
  const recent = (hits.get(ip) ?? []).filter((time) => now - time < windowMs);
  if (recent.length >= max) return false;
  hits.set(ip, [...recent, now]);
  return true;
}
export async function onRequest({ request, next }) {
  if (request.method === 'POST' && !allow(request.headers.get('CF-Connecting-IP') ?? 'local')) return new Response(null, { status: 429 });
  return next();
}

// إرسال أخطاء المتصفح لـ Sentry مباشرة (من غير مكتبة). امسح sentryDsn من الإعدادات علشان توقفه.
import { site } from '../config/site.js';

export function toSentry(error, dsn = site.sentryDsn) {
  if (!dsn || ['localhost', '127.0.0.1'].includes(globalThis.location?.hostname)) return null;
  const { username, host, pathname } = new URL(dsn);
  const id = crypto.randomUUID().replaceAll('-', '');
  // من غير بيانات الرابط (ممكن تكون فيها بحث المستخدم).
  const page = `${location.origin}${location.pathname}${location.hash.split('?')[0]}`;
  // نشيل الإيميلات والأرقام الطويلة من رسالة الخطأ قبل الإرسال.
  const clean = (text, n) => String(text ?? '').replace(/\S+@\S+|\d{7,}/g, '*').slice(0, n);
  const event = { event_id: id, timestamp: Date.now() / 1000, platform: 'javascript', level: 'error',
    exception: { values: [{ type: error?.name ?? 'Error', value: clean(error?.message ?? error, 1000) }] },
    extra: { stack: clean(error?.stack, 4000) }, request: { url: page, headers: { 'User-Agent': navigator.userAgent } } };
  const body = `${JSON.stringify({ event_id: id, sent_at: new Date().toISOString() })}\n{"type":"event"}\n${JSON.stringify(event)}`;
  return fetch(`https://${host}/api${pathname}/envelope/?sentry_version=7&sentry_key=${username}`, { method: 'POST', body, keepalive: true }).catch(() => {});
}

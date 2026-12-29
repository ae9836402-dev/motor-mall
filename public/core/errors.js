import { toSentry } from './sentry.js';
// يلتقط أخطاء المتصفح ويرسلها (بحد 5 لكل زيارة). لو وقع لا يؤثر على الموقع.
let sent = 0;
function report(message, error) {
  if (sent++ >= 5) return;
  toSentry(error ?? message);
  fetch('/api/log', { method: 'POST', body: JSON.stringify({ message: String(message), path: location.hash || location.pathname }) }).catch(() => {});
}
addEventListener('error', (event) => report(event.message, event.error));
addEventListener('unhandledrejection', (event) => report(event.reason?.message ?? event.reason, event.reason));
const original = console.error.bind(console);
console.error = (...args) => { original(...args); report(args.map((a) => a?.message ?? a).join(' '), args.find((a) => a instanceof Error)); };

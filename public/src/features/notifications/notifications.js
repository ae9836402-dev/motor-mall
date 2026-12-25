// إشعارات داخل الموقع
import { sendPush, pushButton } from '../pwa/pwa.js';
import { el } from '../../shared/dom.js';
import { list, save } from '../../shared/db.js';
import { currentUser } from '../auth/auth.data.js';

export const notify = (to, orderId, text) =>
  save('notifications', { to, orderId, text, at: Date.now() }).then(() => sendPush(to, orderId)).catch(console.error);

export async function notificationsPage() {
  const user = await currentUser();
  if (!user) return el('p', { className: 'block', textContent: 'سجل دخول الأول.' });
  const items = (await list('notifications', 'to', user.uid)).sort((a, b) => b.at - a.at);
  return el('div', { className: 'block' }, pushButton(), el('ul', { className: 'rows' }, ...(items.length
    ? items.map((n) => el('li', {}, el('a', { href: '#/orders', textContent: `${n.text} (${new Date(n.at).toLocaleString('ar-EG')})` })))
    : [el('li', { textContent: 'مفيش إشعارات.' })])));
}

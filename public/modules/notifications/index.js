import { el, page, card } from '../../core/dom.js';
import { getFirebase } from '../../core/firebase.js';
import { currentUser } from '../../core/session.js';
import { words } from '../../core/i18n.js';
import { textForm } from '../../core/textform.js';
import { vapidPublicKey } from '../../config/push.js';

const send = async (fb, body) => {
  const res = await fetch('/api/notify', { method: 'POST', body: JSON.stringify(body), headers: { Authorization: `Bearer ${await fb.authInstance.currentUser.getIdToken()}` } });
  if (!res.ok) throw new Error(`notify ${res.status}`);
};

async function enable(fb, uid) {
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('denied');
  const key = Uint8Array.from(atob(vapidPublicKey.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const sub = await (await navigator.serviceWorker.ready).pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  await fb.store.setDoc(fb.store.doc(fb.db, 'pushSubs', uid), { endpoint: sub.endpoint, active: true });
}

async function view({ t }) {
  const screen = (...c) => page(t('notifications.title'), t('notifications.intro'), ...c);
  const fb = await getFirebase();
  const user = fb && await currentUser(fb);
  if (!user) return screen(el('a', { className: 'btn', href: '#/login', textContent: t('notifications.login') }));
  const { collection, query, where, getDocs, limit, updateDoc } = fb.store;
  const mine = (await getDocs(query(collection(fb.db, 'notifications'), where('to', '==', user.uid), limit(100)))).docs
    .sort((a, b) => b.data().createdAt?.seconds - a.data().createdAt?.seconds);
  const news = (await getDocs(query(collection(fb.db, 'announcements'), fb.store.orderBy('createdAt', 'desc'), limit(10)))).docs;
  const button = vapidPublicKey && 'PushManager' in window && el('button', { type: 'button', textContent: t('notifications.enable'), onclick: async () => {
    try { await enable(fb, user.uid); button.textContent = t('notifications.on'); }
    catch (error) { console.error(error); button.textContent = t('notifications.denied'); }
  } });
  const rows = mine.map((d) => el('a', { className: 'card', href: d.data().type === 'complaint' ? '#/complaints' : d.data().type === 'offer' ? '#/requests' : d.data().type === 'request' ? '#/merchant?tab=requests' : d.data().orderId ? `#/order?id=${d.data().orderId}` : '#/my-store', textContent: `${d.data().read ? '' : '● '}${t(`notifications.${d.data().type}`)}`, onclick: () => { updateDoc(d.ref, { read: true }).catch((e) => console.error(e)); } }));
  return screen(button || null, ...news.map((d) => card(d.data().text)), el('div', { className: 'grid' }, ...rows), !rows.length && !news.length ? card(t('notifications.none')) : null);
}

const broadcast = ({ t }, fb) => textForm(t, t('notifications.text'), t('notifications.send'), (text) => send(fb, { broadcast: text }));

export default {
  id: 'notifications',
  requires: ['auth'],
  routes: { '/notifications': view },
  nav: [{ path: '/notifications', label: 'notifications.title', order: 78 }],
  slots: { 'order:message': [{ run: (fb, orderId) => send(fb, { orderId, chat: true }) }], 'order:moved': [{ run: (fb, orderId) => send(fb, { orderId }) }], 'admin:tabs': [{ order: 45, label: 'notifications.broadcast', render: broadcast }] },
  strings: words({ title: ['الإشعارات', 'Notifications'], intro: ['كل جديد في طلباتك.', 'Updates on your orders.'], login: ['ادخل لحسابك', 'Log in'], enable: ['فعّل تنبيهات الجهاز', 'Enable device alerts'], on: ['التنبيهات شغالة', 'Alerts on'], denied: ['التنبيهات مرفوضة أو غير مدعومة', 'Alerts unavailable'], none: ['مفيش إشعارات.', 'No notifications.'], broadcast: ['إشعار جماعي', 'Broadcast'], text: ['نص الإشعار', 'Message'], send: ['ابعت للكل', 'Send to all'],
    request: ['فيه عميل طالب قطعة', 'A customer needs a part'], paid: ['العميل دفع. جهّز الطلب.', 'Buyer paid. Prepare the order.'], complaint: ['تحديث في شكوى', 'Complaint update'], return: ['عميل طلب مرتجع', 'A customer requested a return'], offer: ['وصلك عرض على طلب القطعة', 'New offer on your request'], message: ['رسالة جديدة في الطلب', 'New message'], followup: ['طلبك وصلك؟ أكد الاستلام أو بلّغ.', 'Did your order arrive?'], hidden: ['تم إخفاء قطعة لك', 'A part was hidden'], restored: ['تم استرجاع قطعتك', 'Your part was restored'], pending: ['طلب جديد', 'New order'], held: ['عندك طلب محجوز. سدّد أو جدّد عشان يظهر.', 'An order is held until you pay.'], accepted: ['التاجر قبل الطلب', 'Order accepted'], delivered: ['طلبك اتشحن', 'Order shipped'], completed: ['العميل استلم الطلب', 'Order received'], cancelled: ['الطلب اتلغى', 'Order cancelled'] }),
};

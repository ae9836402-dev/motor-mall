// تثبيت التطبيق وإشعارات الموبايل
import { el } from '../../shared/dom.js';
import { getFirebase } from '../../shared/firebase.js';
import { vapidPublicKey } from '../../config/push.js';

export function setupInstall(button) {
  navigator.serviceWorker?.register('/sw.js');
  let prompt;
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); prompt = e; button.hidden = false; });
  const ios = /iphone|ipad/i.test(navigator.userAgent) && !navigator.standalone;
  if (ios) button.hidden = false;
  button.onclick = () => (prompt ? prompt.prompt() : alert('من Safari: زرار المشاركة، وبعدها "إضافة إلى الشاشة الرئيسية".'));
}
async function api(path, body) {
  const { auth } = await getFirebase();
  return fetch(path, { method: 'POST', body: JSON.stringify(body), headers: {
    authorization: `Bearer ${await auth.currentUser.getIdToken()}`, 'content-type': 'application/json' } });
}
export const sendPush = (to, orderId) => api('/api/push/send', { to, orderId }).catch(console.error);

export const pushButton = () => el('button', { textContent: 'فعّل إشعارات الموبايل', onclick: async (event) => {
  try {
    if (await Notification.requestPermission() !== 'granted') throw new Error('denied');
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: vapidPublicKey });
    if (!(await api('/api/push/subscribe', subscription)).ok) throw new Error('save');
    event.target.textContent = 'الإشعارات اتفعلت';
  } catch (error) { console.error(error); alert('ماقدرناش نفعّل الإشعارات. على الآيفون ثبّت التطبيق الأول.'); }
} });

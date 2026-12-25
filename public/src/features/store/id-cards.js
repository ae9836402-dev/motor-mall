// الأدمن يشوف بطاقات التجار
import { el } from '../../shared/dom.js';
import { list } from '../../shared/db.js';
import { getFirebase } from '../../shared/firebase.js';

async function open(path) {
  const { auth } = await getFirebase();
  const response = await fetch(`/api/id-card?key=${encodeURIComponent(path.replace('/images/', ''))}`,
    { headers: { authorization: `Bearer ${await auth.currentUser.getIdToken()}` } });
  if (!response.ok) return alert('ماقدرناش نفتح البطاقة.');
  location.assign(URL.createObjectURL(await response.blob()));
}
export async function idCards() {
  const stores = await list('stores', 'status', 'pending');
  return el('section', { className: 'block' }, el('h2', { textContent: 'بطاقات الطلبات الجديدة' }),
    ...stores.filter((x) => x.idCard).map((x) => el('button', { textContent: x.name, onclick: () => open(x.idCard) })));
}

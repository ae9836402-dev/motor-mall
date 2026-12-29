// «الظهور في الأول»: الأدمن يحدد الباقات، التاجر يطلب ويرفع إثبات الدفع، والأدمن يوافق.
import { el, card, field } from '../../core/dom.js';
import { getFirebase } from '../../core/firebase.js';
import { safely } from '../../core/safe.js';
import { words } from '../../core/i18n.js';
import { choice } from '../../core/textform.js';

// سطر لكل باقة: الاسم|عدد الأيام|السعر
export const parsePackages = (text) => String(text ?? '').split('\n').map((line) => { const [name, days, price] = line.split('|').map((x) => x?.trim()); return { name, days: Number(days), price: Number(price) }; }).filter((p) => p.name && p.days > 0 && p.price >= 0);
const config = async (fb) => (await fb.store.getDoc(fb.store.doc(fb.db, 'settings', 'featured'))).data() ?? {};
const ids = async (fb) => (await fb.store.getDocs(fb.store.query(fb.store.collection(fb.db, 'featured'), fb.store.where('until', '>', Date.now())))).docs.map((d) => d.id);
const auth = async (fb) => ({ Authorization: `Bearer ${await fb.authInstance.currentUser.getIdToken()}` });

async function sellerTab({ t, storeId }, fb, uid) {
  const { doc, getDoc, setDoc, serverTimestamp, collection } = fb.store;
  if (!storeId) return card(t('featured.first'));
  const cfg = await config(fb);
  const packages = parsePackages(cfg.packages);
  const current = (await getDoc(doc(fb.db, 'featured', storeId))).data();
  const state = el('p', { textContent: current?.until > Date.now() ? `${t('featured.active')} ${new Date(current.until).toLocaleDateString()}` : t('featured.off') });
  if (!packages.length) return el('div', { className: 'card' }, state, el('p', { textContent: t('featured.none') }));
  const pick = el('select', {}, ...packages.map((p, i) => el('option', { value: i, textContent: `${p.name} — ${p.days} ${t('featured.days')} — ${p.price}` })));
  const proof = el('input', { type: 'file', required: true, accept: 'image/jpeg,image/png' });
  const note = el('p', { role: 'status' });
  const form = el('form', { className: 'card stack' }, state, el('p', { textContent: cfg.pay ?? '' }), field(t('featured.package'), pick), field(t('featured.proof'), proof), el('button', { type: 'submit', className: 'btn', textContent: t('featured.ask') }), note);
  form.onsubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/proof', { method: 'POST', body: proof.files[0], headers: await auth(fb) });
      if (!res.ok) throw new Error('upload');
      const p = packages[pick.value];
      await setDoc(doc(collection(fb.db, 'featureRequests')), { uid, storeId, name: p.name, days: p.days, price: p.price, proof: (await res.json()).key, status: 'pending', createdAt: serverTimestamp() });
      note.textContent = t('featured.sent');
    } catch (error) { console.error(error); note.textContent = t('failed'); }
  };
  return form;
}

async function adminTab({ t }, fb) {
  const { doc, setDoc, updateDoc, getDocs, getDoc, query, collection, where, writeBatch } = fb.store;
  const cfg = await config(fb);
  const packages = el('textarea', { rows: 5, value: cfg.packages ?? '' });
  const pay = el('textarea', { rows: 3, value: cfg.pay ?? '' });
  const note = el('p', { role: 'status' });
  const save = el('button', { type: 'button', className: 'btn', textContent: t('featured.save'), onclick: async () => {
    try { await setDoc(doc(fb.db, 'settings', 'featured'), { packages: packages.value, pay: pay.value.trim() }); note.textContent = t('featured.saved'); }
    catch (error) { console.error(error); note.textContent = t('failed'); }
  } });
  const waiting = (await getDocs(query(collection(fb.db, 'featureRequests'), where('status', '==', 'pending')))).docs;
  const request = (d) => {
    const r = d.data();
    const show = el('button', { type: 'button', textContent: t('featured.proof'), onclick: async () => {
      const res = await fetch(`/api/proof?key=${r.proof}`, { headers: await auth(fb) });
      if (res.ok) show.replaceWith(el('img', { className: 'proof', alt: '', src: URL.createObjectURL(await res.blob()) }));
    } });
    return el('div', { className: 'card' }, el('p', { textContent: `${r.storeId} · ${r.name} · ${r.days} · ${r.price}` }), show,
      choice(t, t('featured.approve'), async () => {
        const old = (await getDoc(doc(fb.db, 'featured', r.storeId))).data()?.until ?? 0;
        const batch = writeBatch(fb.db);
        batch.set(doc(fb.db, 'featured', r.storeId), { until: Math.max(old, Date.now()) + r.days * 864e5 });
        batch.update(d.ref, { status: 'approved' });
        await batch.commit();
      }), choice(t, t('featured.reject'), () => updateDoc(d.ref, { status: 'rejected' })));
  };
  return el('div', {}, el('div', { className: 'card stack' }, field(t('featured.packages'), packages), field(t('featured.pay'), pay), save, note), ...(waiting.length ? waiting.map(request) : [card(t('featured.noRequests'))]));
}

const homeSection = async ({ t }) => {
  const fb = await getFirebase();
  if (!fb) return null;
  const found = (await safely(() => ids(fb), [])) ?? [];
  const stores = (await Promise.all(found.slice(0, 8).map(async (id) => ({ id, ...(await fb.store.getDoc(fb.store.doc(fb.db, 'stores', id))).data() })))).filter((s) => s.name && !s.paused);
  return stores.length ? el('section', {}, el('h2', { textContent: t('featured.title') }), el('div', { className: 'grid' }, ...stores.map((s) => el('a', { className: 'card', href: `#/store?id=${s.id}` }, el('strong', { textContent: `★ ${s.name}` }), el('p', { textContent: s.tagline || s.about }))))) : null;
};

export default {
  id: 'featured',
  requires: ['stores'],
  slots: {
    'store:manage': [{ order: 75, label: 'featured.title', render: sellerTab }],
    'admin:tabs': [{ order: 16, label: 'featured.title', render: adminTab }],
    'home:sections': [{ order: 5, render: homeSection }],
    'stores:featured': [{ ids }],
  },
  strings: words({ title: ['الظهور في الأول', 'Featured'], first: ['اعمل متجرك الأول.', 'Create a store first.'], active: ['متجرك ظاهر في الأول لحد', 'Featured until'], off: ['متجرك مش ظاهر في الأول.', 'Not featured.'], none: ['لسه مفيش باقات.', 'No packages yet.'], days: ['يوم', 'days'], package: ['الباقة', 'Package'], proof: ['إثبات الدفع', 'Payment proof'], ask: ['اطلب الباقة', 'Request'], sent: ['طلبك اتبعت للإدارة.', 'Sent for review.'], packages: ['سطر لكل باقة: الاسم|عدد الأيام|السعر', 'One per line: name|days|price'], pay: ['تعليمات الدفع (الرقم أو الحساب)', 'Payment instructions'], save: ['حفظ', 'Save'], saved: ['تم الحفظ.', 'Saved.'], approve: ['موافقة', 'Approve'], reject: ['رفض', 'Reject'], noRequests: ['مفيش طلبات.', 'No requests.'] }),
};

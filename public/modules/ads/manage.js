import { el, card, field } from '../../core/dom.js';
import { choice } from '../../core/textform.js';
import { parsePackages } from './api.js';

const config = async (fb) => (await fb.store.getDoc(fb.store.doc(fb.db, 'settings', 'ads'))).data() ?? {};
const auth = async (fb) => ({ Authorization: `Bearer ${await fb.authInstance.currentUser.getIdToken()}` });
const rows = async (fb, name, ...rules) => (await fb.store.getDocs(fb.store.query(fb.store.collection(fb.db, name), ...rules))).docs;

export async function sellerTab({ t, storeId }, fb, uid) {
  const { where, collection, doc, setDoc, serverTimestamp } = fb.store;
  const cfg = await config(fb);
  const packages = parsePackages(cfg.packages);
  const mine = await rows(fb, 'adRequests', where('uid', '==', uid));
  const history = mine.map((d) => el('p', { textContent: `${d.data().title} · ${t(`ads.${d.data().place}`)} · ${d.data().days} ${t('ads.days')} · ${t(`ads.${d.data().status}`)}` }));
  const parts = (await rows(fb, 'parts', where('ownerId', '==', uid))).map((d) => ({ id: d.id, ...d.data() })).filter((p) => p.active && !p.hidden && (!storeId || p.storeId === storeId));
  if (!packages.length || !parts.length) return el('div', { className: 'card' }, el('p', { textContent: t(packages.length ? 'ads.noParts' : 'ads.noPackages') }), ...history);
  const part = el('select', {}, ...parts.map((p, i) => el('option', { value: i, textContent: p.title })));
  const pack = el('select', {}, ...packages.map((p, i) => el('option', { value: i, textContent: `${p.name} · ${t(`ads.${p.place}`)} · ${p.days} ${t('ads.days')} · ${p.price} ${t('ads.egp')}` })));
  const proof = el('input', { type: 'file', required: true, accept: 'image/jpeg,image/png' });
  const note = el('p', { role: 'status' });
  const form = el('form', { className: 'card stack' }, el('p', { textContent: cfg.pay ?? '' }), field(t('ads.part'), part), field(t('ads.package'), pack), field(t('ads.proof'), proof), el('button', { type: 'submit', className: 'btn', textContent: t('ads.ask') }), note);
  form.onsubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/proof', { method: 'POST', body: proof.files[0], headers: await auth(fb) });
      if (!res.ok) throw new Error('upload');
      const p = parts[part.value], k = packages[pack.value];
      await setDoc(doc(collection(fb.db, 'adRequests')), { uid, partId: p.id, title: p.title, price: p.price, image: p.images?.[0] ?? '', place: k.place, days: k.days, fee: k.price, proof: (await res.json()).key, status: 'pending', createdAt: serverTimestamp() });
      note.textContent = t('ads.sent');
    } catch (error) { console.error(error); note.textContent = t('failed'); }
  };
  return el('div', {}, form, ...history);
}

export async function adminTab({ t }, fb) {
  const { where, doc, setDoc, updateDoc, deleteDoc, writeBatch } = fb.store;
  const cfg = await config(fb);
  const packages = el('textarea', { rows: 5, value: cfg.packages ?? '' });
  const pay = el('textarea', { rows: 3, value: cfg.pay ?? '' });
  const note = el('p', { role: 'status' });
  const save = el('button', { type: 'button', className: 'btn', textContent: t('ads.save'), onclick: async () => {
    try { await setDoc(doc(fb.db, 'settings', 'ads'), { packages: packages.value, pay: pay.value.trim() }); note.textContent = t('ads.saved'); }
    catch (error) { console.error(error); note.textContent = t('failed'); }
  } });
  const waiting = await rows(fb, 'adRequests', where('status', '==', 'pending'));
  const live = await rows(fb, 'ads', where('until', '>', Date.now()));
  const request = (d) => {
    const r = d.data();
    const view = el('button', { type: 'button', textContent: t('ads.proof'), onclick: async () => {
      const res = await fetch(`/api/proof?key=${r.proof}`, { headers: await auth(fb) });
      if (res.ok) view.replaceWith(el('img', { className: 'proof', alt: '', src: URL.createObjectURL(await res.blob()) }));
    } });
    return el('div', { className: 'card' }, el('p', { textContent: `${r.title} · ${t(`ads.${r.place}`)} · ${r.days} ${t('ads.days')} · ${r.fee} ${t('ads.egp')}` }), view,
      choice(t, t('ads.approve'), async () => {
        const batch = writeBatch(fb.db);
        batch.set(doc(fb.db, 'ads', d.id), { partId: r.partId, title: r.title, price: r.price, image: r.image, place: r.place, until: Date.now() + r.days * 864e5 });
        batch.update(d.ref, { status: 'approved' });
        await batch.commit();
      }), choice(t, t('ads.reject'), () => updateDoc(d.ref, { status: 'rejected' })));
  };
  return el('div', {}, el('div', { className: 'card stack' }, field(t('ads.packages'), packages), field(t('ads.pay'), pay), save, note),
    el('h3', { textContent: t('ads.requests') }), ...(waiting.length ? waiting.map(request) : [card(t('ads.none'))]),
    el('h3', { textContent: t('ads.live') }), ...(live.length ? live.map((d) => el('div', { className: 'card filters' }, el('span', { textContent: `${d.data().title} · ${t(`ads.${d.data().place}`)} · ${new Date(d.data().until).toLocaleDateString()}` }), choice(t, t('ads.stop'), () => deleteDoc(d.ref)))) : [card(t('ads.none'))]));
}

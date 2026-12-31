import { touch } from '../../core/catalog.js';
// تبويب الأدمن: مراجعة طلبات التوثيق.
import { el } from '../../core/dom.js';
import { imageUrl, nationalId } from './api.js';

export async function review({ t }, fb) {
  const { collection, query, where, getDocs, doc, writeBatch } = fb.store;
  const found = await getDocs(query(collection(fb.db, 'kyc'), where('status', 'in', ['pending', 'resubmitted'])));
  if (found.empty) return el('p', { className: 'card', textContent: t('sellers.none') });
  return el('div', {}, ...found.docs.map((item) => {
    const images = el('div', {});
    const reason = el('input', { placeholder: t('sellers.reason'), maxLength: 200 });
    const card = el('article', { className: 'card stack' }, el('strong', { textContent: item.data().fullName }));
    const show = el('button', { type: 'button', textContent: t('sellers.show'), onclick: async () => {
      try {
        const urls = await Promise.all(['front', 'back'].map((side) => imageUrl(fb, item.id, side)));
        images.replaceChildren(...urls.map((src) => el('img', { src, alt: t('sellers.title'), className: 'proof' })));
      } catch (error) { console.error(error); images.textContent = t('failed'); }
    } });
    const decide = (status) => el('button', { type: 'button', textContent: t(`sellers.${status}Action`), onclick: async () => {
      if (status === 'rejected' && !reason.value.trim()) return reason.focus();
      try {
        const batch = writeBatch(fb.db);
        batch.update(doc(fb.db, 'kyc', item.id), { status, reason: reason.value.trim() });
        if (status === 'approved') batch.set(doc(fb.db, 'verified', item.id), { at: Date.now() });
        else {
          // المرفوض: نشيل علامة التحقق ونخفي قطعه.
          batch.delete(doc(fb.db, 'verified', item.id));
          for (const part of (await getDocs(query(collection(fb.db, 'parts'), where('ownerId', '==', item.id)))).docs) batch.update(part.ref, { active: false, hidden: true });
        }
        await batch.commit();
        if (status === 'rejected') await touch(fb, { all: true });
        card.remove();
      }
      catch (error) { console.error(error); images.textContent = t('failed'); }
    } });
    if (item.data().nid) {
      const reveal = el('button', { type: 'button', textContent: t('sellers.showId'), onclick: async () => {
        try { reveal.textContent = (await nationalId(fb, { cipher: item.data().nid, owner: item.id })).number; }
        catch (error) { console.error(error); reveal.textContent = t('failed'); }
      } });
      card.append(reveal);
    }
    card.append(show, images, reason, decide('approved'), decide('rejected'));
    return card;
  }));
}

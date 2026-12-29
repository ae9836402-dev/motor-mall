import { touch } from '../../core/catalog.js';
import { el, card } from '../../core/dom.js';
import { words } from '../../core/i18n.js';
import { textForm, choice } from '../../core/textform.js';

const reasons = {sexual: 'محتوى جنسي أو عري', minors: 'محتوى غير لائق يخص قاصرين', violence: 'عنف أو محتوى دموي أو صادم', hate: 'كراهية أو تمييز أو رموز متطرفة', illegal: 'مخدرات أو أسلحة أو سلعة يحظرها القانون', fraud: 'احتيال أو سلعة أو خدمة وهمية أو انتحال', harassment: 'ابتزاز أو تهديد أو ألفاظ نابية أو مضايقة', ip: 'انتهاك الملكية الفكرية (صور أو أعمال أو علامة للغير)', counterfeit: 'منتج مقلّد أو مغشوش', prohibited_text: 'نص أو وصف مخالف', images_mismatch: 'الصور غير مطابقة للمنتج أو الخدمة', images_quality: 'صور غير واضحة أو عليها كتابات أو علامات أو بيانات تواصل', off_platform: 'بيانات تواصل أو دفع خارج المنصة داخل الإعلان', misleading_price: 'سعر خادع أو مضلّل', wrong_category: 'قسم أو نوع إعلان غير مناسب', duplicate_spam: 'إعلان مكرر أو سبام', other: 'سبب آخر (موضّح في الملاحظة)'};

const tell = async (fb, partId) => fetch('/api/notify', { method: 'POST', body: JSON.stringify({ partId }), headers: { Authorization: `Bearer ${await fb.authInstance.currentUser.getIdToken()}` } }).catch((error) => console.error(error));
const change = async (fb, ref, data) => { await fb.store.updateDoc(ref, data); await tell(fb, ref.id); };

function actions({ t }, fb, d) {
  if (d.data().hidden) return [choice(t, t('moderation.restore'), () => change(fb, d.ref, { hidden: false, active: true, moderationReason: '' }).then(() => touch(fb, { id: d.id })))];
  const select = el('select', { 'aria-label': t('moderation.reason') }, ...Object.entries(reasons).map(([value, textContent]) => el('option', { value, textContent })));
  return [select, choice(t, t('moderation.hide'), () => change(fb, d.ref, { hidden: true, active: false, moderationReason: select.value }).then(() => touch(fb, { id: d.id })))];
}

// التاجر: القطع المخفية وسببها والتظلم.
async function seller({ t }, fb, uid) {
  const { collection, query, where, getDocs, doc, setDoc } = fb.store;
  const hidden = (await getDocs(query(collection(fb.db, 'parts'), where('ownerId', '==', uid)))).docs.filter((d) => d.data().hidden);
  if (!hidden.length) return null;
  return el('section', {}, el('h2', { textContent: t('moderation.hidden') }), ...hidden.map((d) => el('div', { className: 'card' },
    el('strong', { textContent: d.data().title }), el('p', { textContent: reasons[d.data().moderationReason] ?? '' }),
    textForm(t, t('moderation.appeal'), t('moderation.send'), (text) => setDoc(doc(fb.db, 'appeals', d.id), { uid, title: d.data().title, text })))));
}

async function images(ctx, fb) {
  const { t } = ctx;
  const { collection, query, where, getDocs, deleteDoc } = fb.store;
  const flags = (await getDocs(collection(fb.db, 'imageFlags'))).docs;
  if (!flags.length) return card(t('moderation.noFlags'));
  return el('div', {}, ...await Promise.all(flags.map(async (flag) => {
    const parts = (await getDocs(query(collection(fb.db, 'parts'), where('images', 'array-contains', flag.data().key)))).docs;
    return el('div', { className: 'card' }, el('img', { className: 'proof', alt: t('moderation.images'), src: `/api/image?key=${flag.data().key}` }),
      el('p', { textContent: parts.map((p) => p.data().title).join('، ') || flag.data().uid }),
      ...parts.flatMap((p) => actions(ctx, fb, p)), choice(t, t('moderation.safe'), () => deleteDoc(flag.ref)));
  })));
}

async function appeals({ t }, fb) {
  const { collection, getDocs, doc, deleteDoc } = fb.store;
  const found = (await getDocs(collection(fb.db, 'appeals'))).docs;
  if (!found.length) return card(t('moderation.none'));
  return el('div', {}, ...found.map((d) => el('div', { className: 'card' }, el('strong', { textContent: d.data().title }), el('p', { textContent: d.data().text }),
    choice(t, t('moderation.restore'), async () => { await change(fb, doc(fb.db, 'parts', d.id), { hidden: false, active: true, moderationReason: '' }).then(() => touch(fb, { id: d.id })); await deleteDoc(d.ref); }),
    choice(t, t('moderation.reject'), () => deleteDoc(d.ref)))));
}

export default {
  id: 'moderation',
  requires: ['parts', 'stores'],
  slots: { 'part:moderate': [{ actions }], 'store:manage': [{ order: 58, label: 'moderation.sellerTab', render: seller }], 'admin:tabs': [{ order: 23, label: 'moderation.images', render: images }, { order: 22, label: 'moderation.appeals', render: appeals }] },
  strings: words({ sellerTab: ['مخالفات المحتوى', 'Content warnings'], reason: ['سبب الإخفاء', 'Reason'], hide: ['إخفاء', 'Hide'], restore: ['استرجاع', 'Restore'], reject: ['رفض التظلم', 'Reject appeal'], hidden: ['قطع مخفية', 'Hidden parts'], appeal: ['اكتب تظلمك', 'Your appeal'], send: ['ابعت', 'Send'], images: ['صور محتاجة مراجعة', 'Flagged images'], noFlags: ['مفيش صور معلّمة.', 'No flagged images.'], safe: ['الصورة سليمة', 'Image is fine'], appeals: ['التظلمات', 'Appeals'], none: ['مفيش تظلمات.', 'No appeals.'] }),
};

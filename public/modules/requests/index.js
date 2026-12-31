import { myCar } from '../../core/mycar.js';
// العميل ينشر القطعة المطلوبة، والتاجر يرد بقطعة معروضة عنده، والشراء من السلة العادية.
import { el, page, card, field } from '../../core/dom.js';
import { getFirebase } from '../../core/firebase.js';
import { currentUser } from '../../core/session.js';
import { safely } from '../../core/safe.js';
import { words } from '../../core/i18n.js';
import { hasContact } from '../../core/contact.js';
import { choice } from '../../core/textform.js';
import { carPicker, years, labels } from '../../core/cars.js';

const reload = () => dispatchEvent(new HashChangeEvent('hashchange'));

const finder = (fb) => async (name, ...rules) => (await fb.store.getDocs(fb.store.query(fb.store.collection(fb.db, name), ...rules))).docs.map((d) => ({ id: d.id, ...d.data() }));
const extra = (t, fb, r) => el('p', {}, [r.budget ? `${t('requests.budget')}: ${r.budget}` : '', r.neededBy ?? ''].filter(Boolean).join(' · '),
  r.image ? el('button', { type: 'button', textContent: t('requests.photo'), onclick: async (e) => {
    const res = await fetch(`/api/proof?key=${r.image}`, { headers: { Authorization: `Bearer ${await fb.authInstance.currentUser.getIdToken()}` } });
    if (res.ok) e.target.replaceWith(el('img', { className: 'proof', alt: '', src: URL.createObjectURL(await res.blob()) }));
  } }) : null);
const info = (r) => [el('strong', { textContent: r.title }), el('p', { textContent: `${r.make} ${r.model} ${r.year}` }), r.note ? el('p', { textContent: r.note }) : null];
async function notifyServer(fb, body) {
  return safely(async () => {
    const res = await fetch('/api/notify', { method: 'POST', headers: { Authorization: `Bearer ${await fb.authInstance.currentUser.getIdToken()}` }, body: JSON.stringify(body) });
    return res.ok ? res.json().catch(() => null) : null;
  }, null);
}

async function incoming({ t }, fb, uid) {
  const { where, doc, setDoc } = fb.store;
  const find = finder(fb);
    const parts = await find('parts', where('ownerId', '==', uid));
    const open = (await find('partRequests', where('status', '==', 'open'))).filter((r) => r.uid !== uid);
    return el('div', {}, ...(open.length ? open.map((r) => {
      const pick = el('select', { 'aria-label': t('requests.choose') }, ...parts.filter((p) => p.active && p.stock && !p.hidden).map((p) => el('option', { value: p.id, textContent: `${p.title} (${p.price})` })));
      const result = el('p', { role: 'status' });
      const send = el('button', { type: 'button', className: 'btn', textContent: t('requests.send'), onclick: async () => {
        const part = parts.find((p) => p.id === pick.value);
        if (!part) return void (result.textContent = t('requests.noParts'));
        send.disabled = true;
        const id = `${r.id}_${uid}`;
        try {
          await setDoc(doc(fb.db, 'partOffers', id), { requestId: r.id, buyerId: r.uid, sellerId: uid, partId: part.id, title: part.title, price: part.price });
          result.textContent = t('requests.sent');
          await notifyServer(fb, { offerId: id });
        } catch (error) { console.error(error); result.textContent = t('failed'); send.disabled = false; }
      } });
      return el('div', { className: 'card stack' }, ...info(r), extra(t, fb, r), pick, send, result);
    }) : [card(t('requests.none'))]));
  }

async function view(ctx) {
  const { t, lang } = ctx;
  const head = (...content) => page(t('requests.title'), t('requests.intro'), ...content);
  const fb = await getFirebase();
  const user = fb && await currentUser(fb);
  if (!user) return head(el('a', { className: 'btn', href: '#/login', textContent: t('requests.login') }));
  const { collection, where, doc, setDoc, updateDoc, serverTimestamp } = fb.store;
  const find = finder(fb);
  const cars = (await ctx.slot('cars:source')[0]?.load()) ?? [];
  const l = labels(lang);

  const title = el('input', { required: true, minLength: 3, maxLength: 100 });
  const { make, model } = carPicker(cars, lang, myCar());
  const year = years(l.year, myCar().year);
  make.required = year.required = true;
  const note = el('textarea', { maxLength: 500 });
  const budget = el('input', { type: 'number', min: '0', step: 'any' });
  const neededBy = el('input', { type: 'date' });
  const photo = el('input', { type: 'file', accept: 'image/jpeg,image/png' });
  const status = el('p', { role: 'status' });
  const form = el('form', { className: 'card stack' }, field(t('requests.part'), title), make, model, year, field(t('requests.note'), note), field(t('requests.budget'), budget), field(t('requests.neededBy'), neededBy), field(t('requests.photo'), photo), el('button', { type: 'submit', className: 'btn', textContent: t('requests.publish') }), status);
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (hasContact(`${title.value} ${note.value}`)) return void (status.textContent = t('requests.noContact'));
    try {
      const ref = doc(collection(fb.db, 'partRequests'));
      let image = '';
      if (photo.files[0]) {
        const res = await fetch('/api/proof?kind=request', { method: 'POST', body: photo.files[0], headers: { Authorization: `Bearer ${await fb.authInstance.currentUser.getIdToken()}` } });
        if (!res.ok) throw new Error('upload');
        image = (await res.json()).key;
      }
      await setDoc(ref, { budget: Number(budget.value) || 0, neededBy: neededBy.value, image, uid: user.uid, title: title.value.trim(), make: make.value, model: model.value, year: Number(year.value), note: note.value.trim(), status: 'open', createdAt: serverTimestamp() });
      // تنبيه الموبايل بيتبعت على دفعات لحد ما يوصل لكل التجار.
      for (let more = true; more;) more = (await notifyServer(fb, { requestId: ref.id }))?.more === true;
      reload();
    } catch (error) { console.error(error); status.textContent = t('failed'); }
  };

  const mine = await find('partRequests', where('uid', '==', user.uid));
  const myCards = await Promise.all(mine.map(async (r) => {
    const offers = await safely(() => find('partOffers', where('requestId', '==', r.id), where('buyerId', '==', user.uid)), []);
    return el('div', { className: 'card' }, ...info(r), extra(t, fb, r), el('p', { textContent: `${t(`requests.${r.status}`)} · ${t('requests.offers')} ${offers.length}` }),
      ...offers.map((o) => el('p', {}, el('a', { className: 'btn', href: `#/part?id=${o.partId}`, textContent: `${o.title} · ${o.price} ${t('requests.egp')}` }))),
      r.status === 'open' ? choice(t, t('requests.close'), () => updateDoc(doc(fb.db, 'partRequests', r.id), { status: 'closed' })) : null);
  }));

  return head(form, el('h2', { textContent: t('requests.mine') }), ...(myCards.length ? myCards : [card(t('requests.none'))]));
}

export default {
  id: 'requests',
  requires: ['auth', 'parts'],
  routes: { '/requests': view },
  slots: { 'store:manage': [{ order: 20, label: 'requests.incoming', render: incoming }] },
  nav: [{ path: '/requests', label: 'requests.title', order: 25 }],
  strings: words({ title: ['اطلب قطعة', 'Request a part'], intro: ['مش لاقي القطعة؟ انشر طلبك والتجار يبعتولك عروضهم.', 'Post what you need and sellers send offers.'], login: ['ادخل عشان تنشر طلب', 'Log in to post'], part: ['القطعة المطلوبة', 'Part needed'], note: ['تفاصيل إضافية', 'Details'], budget: ['أقصى ميزانية (ج.م)', 'Max budget'], neededBy: ['محتاجها قبل', 'Needed by'], photo: ['صورة القطعة', 'Part photo'], publish: ['انشر الطلب', 'Publish'], noContact: ['ممنوع أرقام أو روابط تواصل.', 'No contact details.'], mine: ['طلباتك', 'Your requests'], incoming: ['طلبات العملاء', 'Customer requests'], offers: ['العروض:', 'Offers:'], open: ['مفتوح', 'Open'], closed: ['مقفول', 'Closed'], close: ['اقفل الطلب', 'Close'], choose: ['اختار قطعة من متجرك', 'Pick one of your parts'], send: ['ابعت العرض', 'Send offer'], sent: ['العرض اتبعت.', 'Offer sent.'], noParts: ['ضيف القطعة في متجرك الأول.', 'Add the part to your store first.'], none: ['مفيش طلبات.', 'No requests.'], egp: ['ج.م', 'EGP'] }),
};

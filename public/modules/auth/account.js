// «حسابي»: ملخص المستخدم، بياناته، عربياته، واختصاراته.
import { el, page, card, field } from '../../core/dom.js';
import { isSeller } from '../../core/seller.js';
import { governorates, governoratesEn } from '../../core/places.js';
import { carPicker, years, labels, carName } from '../../core/cars.js';
import { setMyCar } from '../../core/mycar.js';
import { safely } from '../../core/safe.js';
import * as service from './service.js';
import { checkSignup } from './logic.js';

export async function account(ctx, fb) {
  const { t, lang } = ctx;
  const user = await service.currentUser(fb);
  if (!user) return page(t('auth.account'), '', el('a', { className: 'btn', href: '#/login', textContent: t('auth.login') }));
  let profile = null, readable = true;
  try { profile = await service.readProfile(fb, user.uid); } catch (error) { console.error(error); readable = false; }
  const [seller, carList] = await Promise.all([safely(() => isSeller(fb, user.uid), false), safely(() => ctx.slot('cars:source')[0]?.load(), [])]);
  const name = profile?.name || user.displayName || user.email.split('@')[0];
  const joined = user.metadata?.creationTime ? new Date(user.metadata.creationTime).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB') : '';
  const verify = el('button', { type: 'button', textContent: t('auth.resend'), onclick: async () => {
    try { await service.sendVerification(fb, user); verify.textContent = t('auth.sentVerify'); } catch (error) { console.error(error); verify.textContent = t('auth.errMany'); }
  } });
  const hero = el('div', { className: 'card userhead' }, el('b', { className: 'bigavatar', textContent: name[0].toUpperCase() }),
    el('div', {}, el('h2', { textContent: name }), el('p', { textContent: user.email }),
      el('p', {}, el('span', { className: 'chip', textContent: t(seller ? 'auth.seller' : 'auth.buyer') }),
        el('span', { className: 'chip', textContent: t(user.emailVerified === false ? 'auth.unverified' : 'auth.verified') }),
        joined ? el('span', { className: 'chip', textContent: `${t('auth.since')} ${joined}` }) : null),
      user.emailVerified === false ? verify : null));
  const shortcuts = el('div', { className: 'grid shortcuts' }, ...[['/orders', '📦', 'myOrders'], ['/requests', '🔎', 'myRequests'], ['/complaints', '⚠️', 'myComplaints'], ['/support', '💬', 'support'], [seller ? '/merchant' : '/sell', '🏪', seller ? 'myStore' : 'upgrade']]
    .map(([path, icon, key]) => el('a', { className: 'card', href: `#${path}` }, el('b', { textContent: icon }), el('span', { textContent: t(`auth.${key}`) }))));
  if (!readable) return page(t('auth.account'), '', hero, shortcuts, card(t('auth.errNetwork')));

  const text = (value, props) => el('input', { ...props, value: value ?? '' });
  const nameInput = text(profile?.name, { required: true, maxLength: 60 }), phone = text(profile?.phone, { type: 'tel', maxLength: 15 });
  const governorate = el('select', {}, el('option', { value: '', textContent: '—' }), ...governorates.map((g, i) => el('option', { value: g, textContent: lang === 'en' ? governoratesEn[i] : g })));
  governorate.value = profile?.governorate ?? '';
  const city = text(profile?.city, { maxLength: 60 }), address = text(profile?.address, { maxLength: 200 });
  const note = el('p', { role: 'status' });
  const form = el('form', { className: 'card stack' }, el('h3', { textContent: t('auth.details') }), field(t('auth.name'), nameInput), field(t('auth.phone'), phone), field(t('auth.governorate'), governorate), field(t('auth.city'), city), field(t('auth.address'), address), el('button', { type: 'submit', className: 'btn', textContent: t('auth.save') }), note);
  form.onsubmit = async (e) => {
    e.preventDefault();
    const problem = checkSignup({ name: nameInput.value, phone: phone.value.trim() || '00000000', email: user.email, password: '********' });
    if (problem) return void (note.textContent = t(`auth.${problem}`));
    try { await service.saveProfile(fb, user.uid, { name: nameInput.value, phone: phone.value, governorate: governorate.value, city: city.value, address: address.value }); note.textContent = t('auth.saved'); }
    catch (error) { console.error(error); note.textContent = t('auth.errNetwork'); }
  };

  // عربياتي: أول واحدة هي اللي بتتملى تلقائيًا.
  const cars = [...(profile?.cars ?? [])];
  const list = el('div', {}), status = el('p', { role: 'status' });
  const store = async () => {
    try { await service.saveProfile(fb, user.uid, { cars }); setMyCar(cars[0]); status.textContent = t('auth.saved'); }
    catch (error) { console.error(error); status.textContent = t('auth.errNetwork'); }
  };
  const draw = () => list.replaceChildren(...cars.map((c, i) => el('p', { className: 'filters' }, el('span', { textContent: `${carName(c.make, lang)} ${carName(c.model, lang)} ${c.year}` }),
    el('button', { type: 'button', textContent: '×', 'aria-label': t('auth.remove'), onclick: () => { cars.splice(i, 1); draw(); store(); } }))));
  const { make, model } = carPicker(carList ?? [], lang);
  const year = years(labels(lang).year);
  const add = el('button', { type: 'button', textContent: t('auth.addCar'), onclick: () => {
    if (!make.value || !model.value || !year.value || cars.length >= 5) return;
    cars.push({ make: make.value, model: model.value, year: Number(year.value) }); draw(); store();
  } });
  draw();
  const garage = el('div', { className: 'card stack' }, el('h3', { textContent: t('auth.myCars') }), list, make, model, year, add, status);

  return page(t('auth.account'), t('auth.accountIntro'), hero, shortcuts, el('div', { className: 'two' }, form, garage),
    el('button', { type: 'button', textContent: t('auth.logout'), onclick: async () => {
      try { await service.signOut(fb); setMyCar(null); go(); } catch (error) { console.error(error); }
    } }));
  function go() { location.hash = '/login'; }
}

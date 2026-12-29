import { touch } from '../../core/catalog.js';
// المستخدمين والمتاجر والقطع والتقييمات.
import { el, card } from '../../core/dom.js';
import { choice } from '../../core/textform.js';

const read = async (fb, name) => (await fb.store.getDocs(fb.store.query(fb.store.collection(fb.db, name), fb.store.limit(300)))).docs;

// قائمة ببحث، والحذف بضغطتين.
function list(t, items, label, actions) {
  if (!items.length) return card(t('admin-manage.none'));
  const rows = items.map((d) => el('div', { className: 'card filters' }, el('span', { textContent: label(d) }), ...actions(d)));
  const search = el('input', { type: 'search', placeholder: t('admin-manage.search'), 'aria-label': t('admin-manage.search'), oninput: () => {
    rows.forEach((row) => { row.hidden = !row.textContent.toLowerCase().includes(search.value.trim().toLowerCase()); });
  } });
  return el('details', {}, el('summary', { textContent: `${t('admin-manage.show')} (${items.length})` }), search, ...rows);
}
export function sure(t, label, run) {
  const button = choice(t, label, run);
  const act = button.onclick;
  button.onclick = () => {
    if (button.dataset.sure) return act();
    button.dataset.sure = '1';
    button.textContent = t('admin-manage.sure');
  };
  return button;
}

export const users = async ({ t }, fb) => list(t, await read(fb, 'users'), (d) => `${d.data().name} · ${d.data().phone}`, () => []);

export async function stores({ t }, fb) {
  const { collection, query, where, getDocs, writeBatch, doc } = fb.store;
  return list(t, await read(fb, 'stores'), (d) => d.data().name, (d) => [sure(t, t('admin-manage.remove'), async () => {
    const parts = await getDocs(query(collection(fb.db, 'parts'), where('storeId', '==', d.id)));
    const batch = writeBatch(fb.db);
    parts.docs.forEach((p) => batch.update(p.ref, { active: false, hidden: true }));
    batch.delete(doc(fb.db, 'stores', d.id));
    await batch.commit(); await touch(fb, { all: true });
  })]);
}

export async function parts(ctx, fb) {
  const { t } = ctx;
  const moderate = ctx.slot('part:moderate')[0];
  const { updateDoc, deleteDoc } = fb.store;
  return list(t, await read(fb, 'parts'), (d) => `${d.data().title} · ${d.data().price}${d.data().hidden ? ` · ${t('admin-manage.hidden')}` : ''}`, (d) => [
    ...(moderate ? moderate.actions(ctx, fb, d) : [choice(t, t(d.data().hidden ? 'admin-manage.unhide' : 'admin-manage.hide'), () => updateDoc(d.ref, { hidden: !d.data().hidden, active: Boolean(d.data().hidden) }).then(() => touch(fb, { id: d.id })))]),
    sure(t, t('admin-manage.remove'), () => deleteDoc(d.ref)),
  ]);
}

export const reviews = async ({ t }, fb) => list(t, await read(fb, 'reviews'), (d) => `${d.data().stars}★ ${d.data().text}`,
  (d) => [sure(t, t('admin-manage.remove'), () => fb.store.deleteDoc(d.ref))]);

import { el, card } from '../../core/dom.js';

export async function reports({ t }, fb) {
  const { collection, getCountFromServer, getAggregateFromServer, query, where, sum } = fb.store;
  const col = (name) => collection(fb.db, name);
  const counts = await Promise.all(['users', 'stores', 'parts', 'orders'].map(async (name) => `${t(`admin-manage.${name}`)}: ${(await getCountFromServer(col(name))).data().count}`));
  const sales = (await getAggregateFromServer(query(col('orders'), where('status', '==', 'completed')), { total: sum('total') })).data().total;
  const dues = (await getAggregateFromServer(col('dues'), { balance: sum('balance') })).data().balance;
  return el('div', {}, ...counts.map(card), card(`${t('admin-manage.sales')}: ${sales}`), card(`${t('admin-manage.openDues')}: ${dues / 100}`));
}

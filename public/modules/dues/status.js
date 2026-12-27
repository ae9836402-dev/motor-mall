// عداد التاجر: الاشتراك أو المستحقات، وعدد الطلبات المحجوزة.
import { el } from '../../core/dom.js';

export const release = async (fb, seller) => fetch('/api/order', { method: 'POST', body: JSON.stringify({ action: 'release', seller }), headers: { Authorization: `Bearer ${await fb.authInstance.currentUser.getIdToken()}` } });

export async function status({ t }, fb, uid) {
  const read = async (path) => (await fb.store.getDoc(fb.store.doc(fb.db, path, uid))).data();
  const s = { commissionOn: true, duesLimitOn: true, duesLimit: 100, subscriptionDays: 30, ...(await fb.store.getDoc(fb.store.doc(fb.db, 'settings', 'app'))).data() };
  let label, value, max, blocked;
  if (s.subscriptionMode) {
    const until = (await read('subscriptions'))?.until;
    value = until === undefined ? 0 : Math.max(0, Math.ceil((until - Date.now()) / 864e5));
    max = s.subscriptionDays; blocked = until !== undefined && until <= Date.now();
    label = `${until === undefined ? t('dues.notStarted') : `${t('dues.daysLeft')} ${value}`} · ${t('dues.price')} ${s.subscriptionPrice ?? 0}`;
  } else {
    value = ((await read('dues'))?.balance ?? 0) / 100;
    max = s.duesLimit; blocked = s.commissionOn && s.duesLimitOn && value >= max;
    label = `${t('dues.balance')} ${value.toFixed(2)} / ${max}`;
  }
  let held = (await read('held'))?.count ?? 0;
  if (held && !blocked && (await release(fb, uid)).ok) held = 0;
  return el('div', { className: 'card' }, el('strong', { textContent: label }),
    el('progress', { max: max || 1, value: Math.min(value, max || 1) }),
    el('p', { textContent: held ? `${t('dues.held')} ${held}` : t(blocked ? 'dues.blocked' : 'dues.ok') }));
}

const DAY = 864e5;
export const stamp = (time) => new Date(time).toISOString().slice(0, 10).replaceAll('-', '');
const at = (o) => (o.createdAt?.seconds ?? 0) * 1000;
const amount = (o) => (o.total ?? 0) + (o.shippingFee ?? 0);

// أرقام المتجر من طلباته.
export function summarize(orders) {
  const is = (...s) => orders.filter((o) => s.includes(o.status));
  const sum = (list) => list.reduce((n, o) => n + amount(o), 0);
  const done = is('completed');
  const buyers = orders.reduce((m, o) => m.set(o.buyerId, (m.get(o.buyerId) ?? 0) + 1), new Map());
  const top = Object.entries(orders.filter((o) => !['cancelled', 'refunded'].includes(o.status)).reduce((m, o) => ({ ...m, [o.title]: (m[o.title] ?? 0) + o.qty }), {})).sort((a, b) => b[1] - a[1]).slice(0, 5);
  return { total: orders.length, fresh: is('pending').length, running: is('accepted', 'delivered').length, done: done.length, cancelled: is('cancelled', 'refunded').length,
    sales: sum(done), runningValue: sum(is('pending', 'accepted', 'delivered')), average: done.length ? Math.round(sum(done) / done.length) : 0,
    buyers: buyers.size, repeat: [...buyers.values()].filter((n) => n > 1).length, top };
}
// مبيعات كل يوم (الطلبات غير الملغاة) لآخر n يوم.
export function series(orders, days, now = Date.now()) {
  return Array.from({ length: days }, (_, i) => {
    const day = stamp(now - (days - 1 - i) * DAY);
    const value = orders.filter((o) => !['cancelled', 'refunded'].includes(o.status) && at(o) && stamp(at(o)) === day).reduce((n, o) => n + amount(o), 0);
    return { label: `${day.slice(6)}/${day.slice(4, 6)}`, value };
  });
}

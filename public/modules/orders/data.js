const ref = (fb, id) => fb.store.doc(fb.db, 'orders', id);
async function server(fb, body) {
  const res = await fetch('/api/order', { method: 'POST', body: JSON.stringify(body), headers: { Authorization: `Bearer ${await fb.authInstance.currentUser.getIdToken()}` } });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error ?? 'server');
  return out;
}
export const create = (fb, lines, shipping, coupon, payment) => server(fb, { payment, lines: lines.map(({ id, qty }) => ({ id, qty })), shipping, coupon: coupon?.code });
export async function list(fb, ...rules) {
  const found = await fb.store.getDocs(fb.store.query(fb.store.collection(fb.db, 'orders'), ...rules));
  return found.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => b.createdAt?.seconds - a.createdAt?.seconds);
}
export const one = async (fb, id) => (await fb.store.getDoc(ref(fb, id))).data() ?? null;
export async function move(fb, id, status, extra = {}, hooks = []) {
  if (status === 'delivered') {
    const order = (await fb.store.getDoc(ref(fb, id))).data();
    const batch = fb.store.writeBatch(fb.db);
    const more = {};
    for (const hook of hooks) Object.assign(more, await hook.apply(fb, batch, id, order));
    batch.update(ref(fb, id), { status, ...extra, ...more, shippedAt: fb.store.serverTimestamp() });
    return batch.commit();
  }
  if (status === 'completed' && (await fb.store.getDoc(ref(fb, id))).data()?.payment === 'online') {
    const res = await fetch('/api/escrow', { method: 'POST', body: JSON.stringify({ action: 'release', id }), headers: { Authorization: `Bearer ${await fb.authInstance.currentUser.getIdToken()}` } });
    if (!res.ok) throw new Error('release');
    return;
  }
  if (status === 'completed') extra = { ...extra, completedAt: fb.store.serverTimestamp() };
  if (status === 'cancelled') return server(fb, { action: 'cancel', id });
  return fb.store.updateDoc(ref(fb, id), { status, ...extra });
}

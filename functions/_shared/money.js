// حركة فلوس الضمان. كل المبالغ بالقرش، وكل عملية كتابة واحدة بحماية من التكرار.
export const rid = () => crypto.randomUUID().replaceAll('-', '');
export async function credit(db, uid, amount) {
  const wallet = await db.get(`wallets/${uid}`);
  return db.write(`wallets/${uid}`, { balance: (wallet?.balance ?? 0) + amount }, { guard: wallet?.updateTime });
}
// verdict: paySeller | refund | refundLessShipping
export async function settle(db, id, order, escrow, verdict) {
  const toSeller = verdict === 'paySeller' ? escrow.amount - escrow.commission : verdict === 'refundLessShipping' ? escrow.shipping : 0;
  const toBuyer = verdict === 'refund' ? escrow.amount : verdict === 'refundLessShipping' ? escrow.amount - escrow.shipping : 0;
  const writes = [db.write(`escrow/${id}`, { status: verdict === 'paySeller' ? 'released' : 'refunded' }, { guard: escrow.updateTime })];
  if (toSeller) writes.push(await credit(db, escrow.sellerId, toSeller));
  if (toBuyer) writes.push(await credit(db, escrow.buyerId, toBuyer));
  writes.push(db.write(`orders/${id}`, { status: verdict === 'paySeller' ? 'completed' : 'refunded' },
    { guard: order.updateTime, ...(verdict === 'paySeller' && order.status !== 'completed' ? { stamp: 'completedAt' } : {}) }));
  return writes;
}

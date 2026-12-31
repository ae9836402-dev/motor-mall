// البائع = قدّم مستنداته (تحت المراجعة أو متحقق). المرفوض لا.
export const SELLING = ['pending', 'approved'];
const memo = new Map();
export function isSeller(fb, uid) {
  if (!memo.has(uid)) memo.set(uid, fb.store.getDoc(fb.store.doc(fb.db, 'kyc', uid)).then((s) => SELLING.includes(s.data()?.status)).catch(() => { memo.delete(uid); return false; }));
  return memo.get(uid);
}

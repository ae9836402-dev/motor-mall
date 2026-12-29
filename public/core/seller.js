// هل المستخدم تاجر معتمد؟ (قراءة واحدة لكل جلسة)
const memo = new Map();
export function isSeller(fb, uid) {
  if (!memo.has(uid)) memo.set(uid, fb.store.getDoc(fb.store.doc(fb.db, 'kyc', uid)).then((s) => s.data()?.status === 'approved').catch(() => { memo.delete(uid); return false; }));
  return memo.get(uid);
}

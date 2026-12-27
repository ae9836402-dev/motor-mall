// المستخدم الحالي وصلاحيته. الحماية الحقيقية في قواعد Firestore والسيرفر.
export async function currentUser(fb) {
  await fb.authInstance.authStateReady();
  return fb.authInstance.currentUser;
}
export async function isAdmin(fb, uid) {
  return (await fb.store.getDoc(fb.store.doc(fb.db, 'admins', uid))).exists();
}

// التعامل مع Firebase للحسابات. الواجهة لا تكلم Firebase مباشرة.
export async function currentUser(fb) {
  await fb.authInstance.authStateReady();
  return fb.authInstance.currentUser;
}

const profileRef = (fb, uid) => fb.store.doc(fb.db, 'users', uid);

export const saveProfile = (fb, uid, { name, phone }) =>
  fb.store.setDoc(profileRef(fb, uid), { name: name.trim(), phone: phone.trim() });

export const readProfile = async (fb, uid) => (await fb.store.getDoc(profileRef(fb, uid))).data() ?? null;

export async function signUp(fb, data) {
  const { user } = await fb.auth.createUserWithEmailAndPassword(fb.authInstance, data.email.trim(), data.password);
  // لو حفظ البيانات وقع، الحساب يفضل شغال والعميل يكمل بياناته من «حسابي».
  try { await saveProfile(fb, user.uid, data); } catch (error) { console.error(error); }
}

export const signIn = (fb, { email, password }) => fb.auth.signInWithEmailAndPassword(fb.authInstance, email.trim(), password);
export const resetPassword = (fb, email) => fb.auth.sendPasswordResetEmail(fb.authInstance, email.trim());
export const signOut = (fb) => fb.auth.signOut(fb.authInstance);

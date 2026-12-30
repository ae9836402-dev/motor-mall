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
  try { await sendVerification(fb, user); } catch (error) { console.error(error); }
}

export const signIn = (fb, { email, password }) => fb.auth.signInWithEmailAndPassword(fb.authInstance, email.trim(), password);
export const resetPassword = (fb, email) => fb.auth.sendPasswordResetEmail(fb.authInstance, email.trim());
export const signOut = (fb) => fb.auth.signOut(fb.authInstance);
export const sendVerification = (fb, user) => fb.auth.sendEmailVerification(user);

async function ensureProfile(fb, user) {
  if (!(await readProfile(fb, user.uid))) await saveProfile(fb, user.uid, { name: user.displayName ?? '', phone: '' });
}
// نافذة جوجل، ولو المتصفح منعها نحوّل الصفحة.
export async function signInGoogle(fb) {
  const provider = new fb.auth.GoogleAuthProvider();
  try {
    const { user } = await fb.auth.signInWithPopup(fb.authInstance, provider);
    try { await ensureProfile(fb, user); } catch (error) { console.error(error); }
    return true;
  } catch (error) {
    if (error.code === 'auth/popup-blocked') { await fb.auth.signInWithRedirect(fb.authInstance, provider); return false; }
    if (['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(error.code)) return false;
    throw error;
  }
}

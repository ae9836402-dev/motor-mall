// التعامل مع Firebase للحسابات. الواجهة لا تكلم Firebase مباشرة.
export async function currentUser(fb) {
  await fb.authInstance.authStateReady();
  return fb.authInstance.currentUser;
}

const profileRef = (fb, uid) => fb.store.doc(fb.db, 'users', uid);

const FIELDS = ['name', 'phone', 'governorate', 'city', 'address', 'cars', 'terms'];
// merge: كل حفظ بيعدّل حقوله بس.
export const saveProfile = (fb, uid, data) => fb.store.setDoc(profileRef(fb, uid),
  Object.fromEntries(FIELDS.filter((k) => data[k] !== undefined).map((k) => [k, typeof data[k] === 'string' ? data[k].trim() : data[k]])), { merge: true });

export const readProfile = async (fb, uid) => (await fb.store.getDoc(profileRef(fb, uid))).data() ?? null;

export async function signUp(fb, data) {
  const { user } = await fb.auth.createUserWithEmailAndPassword(fb.authInstance, data.email.trim(), data.password);
  // لو حفظ البيانات وقع، الحساب يفضل شغال والعميل يكمل بياناته من «حسابي».
  try { await fb.auth.updateProfile?.(user, { displayName: data.name.trim() }); await saveProfile(fb, user.uid, { ...data, terms: true }); } catch (error) { console.error(error); }
  try { await sendVerification(fb, user); } catch (error) { console.error(error); }
}

export const signIn = (fb, { email, password }) => fb.auth.signInWithEmailAndPassword(fb.authInstance, email.trim(), password);
export const resetPassword = (fb, email) => fb.auth.sendPasswordResetEmail(fb.authInstance, email.trim());
export const signOut = (fb) => fb.auth.signOut(fb.authInstance);
export const sendVerification = (fb, user) => fb.auth.sendEmailVerification(user);

async function ensureProfile(fb, user) {
  const saved = await readProfile(fb, user.uid);
  if (!saved) await saveProfile(fb, user.uid, { name: user.displayName ?? '', phone: '' });
  return !saved?.terms; // لسه ما وافقش على الشروط
}
// نافذة جوجل، ولو المتصفح منعها نحوّل الصفحة.
export async function signInGoogle(fb) {
  const provider = new fb.auth.GoogleAuthProvider();
  try {
    const { user } = await fb.auth.signInWithPopup(fb.authInstance, provider);
    let needsTerms = false;
    try { needsTerms = await ensureProfile(fb, user); } catch (error) { console.error(error); }
    return { user, needsTerms };
  } catch (error) {
    if (error.code === 'auth/popup-blocked') { await fb.auth.signInWithRedirect(fb.authInstance, provider); return false; }
    if (['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(error.code)) return false;
    throw error;
  }
}

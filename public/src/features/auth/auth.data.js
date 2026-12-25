// عمليات الحساب على Firebase
import { getFirebase } from '../../shared/firebase.js';
import { getOne } from '../../shared/db.js';

export async function currentUser() {
  const { auth } = await getFirebase();
  await auth.authStateReady();
  return auth.currentUser;
}
export async function signIn(email, password) {
  const { auth, authSdk } = await getFirebase();
  return authSdk.signInWithEmailAndPassword(auth, email, password);
}
export async function signUp(email, password) {
  const { auth, authSdk } = await getFirebase();
  return authSdk.createUserWithEmailAndPassword(auth, email, password);
}
export async function signOut() {
  const { auth, authSdk } = await getFirebase();
  return authSdk.signOut(auth);
}
export const isAdmin = async (uid) => Boolean(await getOne('admins', uid));

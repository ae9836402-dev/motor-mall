// Firebase يتحمل عند الحاجة فقط: لو وقع، الصفحات اللي مش محتاجاه تفضل شغالة.
import { firebaseConfig } from '../config/firebase.js';

const BASE = 'https://www.gstatic.com/firebasejs/10.14.1';
let pending;

export function getFirebase() {
  if (!firebaseConfig) return Promise.resolve(null);
  pending ??= Promise.all(['app', 'auth', 'firestore'].map((n) => import(`${BASE}/firebase-${n}.js`)))
    .then(([app, auth, store]) => {
      const instance = app.initializeApp(firebaseConfig);
      return { auth, store, authInstance: auth.getAuth(instance), db: store.getFirestore(instance) };
    })
    .catch((error) => { pending = undefined; throw error; }); // يسمح بإعادة المحاولة
  return pending;
}

// المكان الوحيد اللي بيتصل بـ Firebase
import { firebaseConfig } from '../config/firebase.js';

const CDN = 'https://www.gstatic.com/firebasejs/11.10.0';
export const isConfigured = () => Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

let cache;
export function getFirebase() {
  if (!isConfigured()) return Promise.reject(new Error('not-configured'));
  cache ??= Promise.all([
    import(`${CDN}/firebase-app.js`),
    import(`${CDN}/firebase-auth.js`),
    import(`${CDN}/firebase-firestore.js`),
  ]).then(([app, authSdk, dbSdk]) => {
    const instance = app.initializeApp(firebaseConfig);
    return { auth: authSdk.getAuth(instance), db: dbSdk.getFirestore(instance), authSdk, dbSdk };
  });
  return cache;
}

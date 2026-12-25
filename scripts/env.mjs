// بيكتب إعدادات Firebase من متغيرات Cloudflare وقت النشر
import { writeFileSync } from 'node:fs';

const keys = {
  apiKey: 'VITE_FIREBASE_API_KEY',
  authDomain: 'VITE_FIREBASE_AUTH_DOMAIN',
  projectId: 'VITE_FIREBASE_PROJECT_ID',
  appId: 'VITE_FIREBASE_APP_ID',
};

// بيشيل المسافات وعلامات التنصيص والفاصلة لو اتنسخت مع القيمة
const clean = (value = '') => value.trim().replace(/,$/, '').replace(/^["']|["']$/g, '');

const config = Object.fromEntries(Object.entries(keys).map(([field, name]) => [field, clean(process.env[name])]));
const missing = Object.keys(keys).filter((field) => !config[field]).map((field) => keys[field]);

if (missing.length) {
  console.error(`متغيرات ناقصة في Cloudflare: ${missing.join(', ')}`);
  process.exit(1);
}

writeFileSync(new URL('../public/src/config/firebase.js', import.meta.url),
  `// ملف بيتولد تلقائي من scripts/env.mjs ، متعدلوش\nexport const firebaseConfig = ${JSON.stringify(config, null, 2)};\n`);
console.log('firebase.js اتكتب');

// يجمع قواعد كل موديول في ملف واحد. أي حاجة مش مذكورة مرفوضة.
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';

const parts = readdirSync('public/modules').sort()
  .map((id) => `public/modules/${id}/firestore.rules`)
  .filter((file) => existsSync(file))
  .map((file) => readFileSync(file, 'utf8'));
writeFileSync('firestore.rules', `rules_version = '2';\nservice cloud.firestore {\n  match /databases/{database}/documents {\n    function isOwner(uid) { return request.auth != null && request.auth.uid == uid; }\n    function isAdmin() { return request.auth != null && exists(/databases/$(database)/documents/admins/$(request.auth.uid)); }\n    function isSeller() { return request.auth != null && get(/databases/$(database)/documents/kyc/$(request.auth.uid)).data.status in ['pending', 'approved']; }\n    function orderOf(id) { return get(/databases/$(database)/documents/orders/$(id)).data; }\n    function couponOf(code) { return get(/databases/$(database)/documents/coupons/$(code)).data; }\n    function struck(uid) { return exists(/databases/$(database)/documents/strikes/$(uid)) && get(/databases/$(database)/documents/strikes/$(uid)).data.count >= 3; }\n    match /admins/{uid} { allow read: if isOwner(uid); }\n${parts.join('')}  }\n}\n`);

# عايز تعدل إيه؟
| التعديل | الملف |
|---|---|
| الاسم والشعار النصي | public/src/config/site.js |
| الألوان | public/src/styles/theme.css |
| أقسام الحالة | public/src/config/conditions.js |
| طرق الدفع | public/src/config/payments.js و rules/firestore.rules |
| إضافة صفحة | فولدر في features + سطر في public/src/app.js |

# قاعدة البيانات
- users/{uid}: name, phone
- stores/{uid}: name, status (pending | approved), paymentMethods[]
- parts/{id}: storeId, name, partNumber, categoryId, conditionId, modelIds[], yearFrom, yearTo, price, stock, warranty, published
- categories, conditions, vehicleMakes: name, order
- vehicleModels: makeId, name
- admins/{uid}: يتضاف يدوي من Firebase Console

# إعداد Firebase
1. console.firebase.google.com ثم Add project.
2. Authentication ثم Sign-in method: فعّل Email/Password.
3. Firestore Database ثم Create database (Production mode).
4. Project settings ثم Add app (Web): انسخ القيم في public/src/config/firebase.js
5. Firestore ثم Rules: الصق محتوى rules/firestore.rules واضغط Publish.
6. Authentication ثم Settings ثم Authorized domains: ضيف دومين pages.dev

# النشر على Cloudflare Pages
ارفع المشروع على GitHub، واربطه بـ Pages. Build command: فاضي. Output directory: public

# أول تشغيل
1. من الموقع اعمل حساب.
2. Firebase Console > Authentication: انسخ User UID.
3. Firestore: اعمل collection اسمها admins، ومستند رقمه الـ UID وفيه أي حقل.
4. افتح #/admin وضيف أقسام الحالة والأقسام والماركات والموديلات.
5. التاجر يفتح #/store، والأدمن يوافق على طلبه.

# ملفات جديدة
| التعديل | الملف |
|---|---|
| حقول القطعة | public/src/features/store/part.fields.js |
| لوحة الأدمن | public/src/features/admin/admin.page.js |
| قواعد البحث | public/src/features/search/search.logic.js |

# دورة الشراء
السلة: features/cart ، صفحة القطعة: features/part ، الطلبات والمحادثة: features/orders
بعد أي تحديث انسخ rules/firestore.rules في Firebase واضغط Publish.

# تفعيل رفع الصور
Cloudflare > R2 > Create bucket، وبعدها في مشروع Pages: Settings > Bindings > R2 bucket، الاسم IMAGES، ثم أعد النشر.

# الإشعارات
1. افتح /vapid.html وولّد المفاتيح.
2. PUBLIC في public/src/config/push.js
3. PRIVATE في Cloudflare Pages > Settings > Variables and Secrets باسم VAPID_PRIVATE_JWK (Secret).

// قبل ما الموقع يحمّل: الوضع الداكن، وشاشة تحميل بدل محتوى محركات البحث.
const root = document.documentElement;
try { if (localStorage.getItem('theme') === 'dark') root.dataset.theme = 'dark'; } catch { /* التخزين مقفول */ }
root.classList.add('booting');
// لو التطبيق ما اشتغلش لأي سبب، المحتوى يظهر بعد 10 ثواني.
setTimeout(() => root.classList.remove('booting'), 10000);

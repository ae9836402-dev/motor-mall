// قبل ما الموقع يحمّل: الوضع الداكن، وشاشة تحميل بدل محتوى محركات البحث.
const root = document.documentElement;
try { if (localStorage.getItem('theme') === 'dark') root.dataset.theme = 'dark'; } catch { /* التخزين مقفول */ }
root.classList.add('booting');
// لو التطبيق ما اشتغلش لأي سبب، المحتوى يظهر بعد 10 ثواني.
setTimeout(() => root.classList.remove('booting'), 10000);
// الخط يتحمل من غير ما يأخر أول ظهور.
const font = document.createElement('link');
font.rel = 'stylesheet';
font.href = 'https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;900&display=swap';
document.head.append(font);

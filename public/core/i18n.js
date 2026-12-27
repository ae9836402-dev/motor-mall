const core = {
  ar: { skip: 'تخطي إلى المحتوى', lang: 'English', notFound: 'الصفحة غير موجودة', notFoundHint: 'الرابط غلط أو الصفحة اتشالت.', failed: 'حصلت مشكلة', failedHint: 'حدّث الصفحة وجرّب تاني.', home: 'ارجع للرئيسية' },
  en: { skip: 'Skip to content', lang: 'العربية', notFound: 'Page not found', notFoundHint: 'The link is wrong or the page was removed.', failed: 'Something went wrong', failedHint: 'Refresh and try again.', home: 'Back to home' },
};

export function createI18n(moduleStrings, lang) {
  const dict = { ...core[lang], ...moduleStrings[lang] };
  return (key) => dict[key] ?? key;
}

export function readLang(fallback) {
  try { const v = localStorage.getItem('lang'); return v === 'ar' || v === 'en' ? v : fallback; }
  catch { return fallback; }
}

export function saveLang(lang) {
  try { localStorage.setItem('lang', lang); } catch { /* التخزين مقفول */ }
}

// { key: ['عربي', 'English'] } إلى نصوص اللغتين.
export const words = (pairs) => Object.fromEntries(['ar', 'en'].map((lang, i) =>
  [lang, Object.fromEntries(Object.entries(pairs).map(([k, v]) => [k, v[i]]))]));

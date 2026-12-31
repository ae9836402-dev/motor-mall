// الرئيسية: تعرض الأقسام التي تسجلها الموديولات في home:sections، ولا تعرف شيئًا عنها.
import { safely } from '../../core/safe.js';
import { landing } from './landing.js';

async function view(ctx) {
  // التصميم يظهر فورًا، وبيانات Firebase تتملى بعده (قسم معطل أو معلق لا يوقف الصفحة).
  const sections = Promise.all(ctx.slot('home:sections').map((s) => safely(() => s.render(ctx), null, 6000)));
  const cars = Promise.resolve(safely(() => ctx.slot('cars:source')[0]?.load(), [], 6000));
  return landing(sections, cars, ctx.lang);
}

export default {
  id: 'home',
  routes: { '/': view },
  nav: [{ path: '/', label: 'home.title', order: 1 }],
  strings: {
    ar: { title: 'الرئيسية', empty: 'لسه مفيش أقسام معروضة.' },
    en: { title: 'Home', empty: 'No sections yet.' },
  },
};

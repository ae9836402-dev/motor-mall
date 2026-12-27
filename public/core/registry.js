import { safely } from './safe.js';

// تحميل الموديولات. عطل أو غياب موديول لا يوقف غيره.
export async function loadModules(list, importer, ms = 8000) {
  const loaded = [], skipped = [];
  // بالتوازي وبمهلة: موديول بطيء لا يعطل الباقي.
  await Promise.all(list.filter((m) => m.enabled).map(async ({ id }, index) => {
    let reason = 'timeout';
    const mod = await safely(async () => {
      try {
        const found = (await importer(id)).default;
        if (!found || found.id !== id) throw new Error('تعريف الموديول غير صحيح');
        return found;
      } catch (error) { reason = error.message; throw error; }
    }, null, ms);
    if (mod) loaded[index] = mod; else skipped.push({ id, reason });
  }));
  // موديول معتمد على موديول غير موجود يتخطى (ومعه من يعتمد عليه).
  let active = loaded.filter(Boolean), changed = true;
  while (changed) {
    changed = false;
    const ids = new Set(active.map((m) => m.id));
    active = active.filter((m) => {
      const missing = (m.requires ?? []).find((r) => !ids.has(r));
      if (missing) { skipped.push({ id: m.id, reason: `محتاج موديول ${missing}` }); changed = true; }
      return !missing;
    });
  }
  return { active, skipped };
}

// يجمع الصفحات والروابط والأقسام والنصوص من الموديولات الشغالة.
export function compose(active) {
  const routes = new Map(), nav = [], slots = {}, strings = { ar: {}, en: {} }, errors = [];
  // كل موديول يتجهز لوحده، ولو تعريفه غلط يترفض كله من غير ما يأثر على غيره.
  for (const m of active) {
    try {
      const pages = Object.entries(m.routes ?? {});
      const links = [...(m.nav ?? [])];
      const parts = Object.entries(m.slots ?? {}).map(([slot, items]) => [slot, [...items]]);
      const texts = ['ar', 'en'].map((lang) => [lang, Object.entries(m.strings?.[lang] ?? {})]);
      if (pages.some(([, view]) => typeof view !== 'function') || links.some((l) => !l?.path)) throw new Error('تعريف غير صحيح');
      for (const [path, view] of pages) {
        if (routes.has(path)) errors.push(`المسار ${path} مكرر في ${m.id}`);
        else routes.set(path, view);
      }
      nav.push(...links);
      for (const [slot, items] of parts) (slots[slot] ??= []).push(...items);
      for (const [lang, entries] of texts) for (const [key, value] of entries) strings[lang][`${m.id}.${key}`] = value;
    } catch (error) {
      errors.push(`موديول ${m.id}: ${error.message}`);
    }
  }
  const byOrder = (a, b) => (a.order ?? 100) - (b.order ?? 100);
  nav.sort(byOrder);
  Object.values(slots).forEach((s) => s.sort(byOrder));
  return { routes, nav, slots, strings, errors };
}

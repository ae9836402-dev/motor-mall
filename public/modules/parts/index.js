import { el } from '../../core/dom.js';
import { words } from '../../core/i18n.js';
import { list, show, tile, load } from './views.js';
import * as data from './data.js';
import { getFirebase } from '../../core/firebase.js';
import { manage } from './manage.js';

const section = async ({ t }, filter) => {
  const parts = (await load()).filter(filter).slice(0, 8);
  return parts.length ? el('section', {}, el('h2', { textContent: t('parts.title') }), el('div', { className: 'grid' }, ...parts.map((p) => tile(t, p)))) : null;
};

export default {
  id: 'parts',
  routes: { '/parts': list, '/part': show },
  nav: [{ path: '/parts', label: 'parts.title', order: 20 }],
  slots: {
    'parts:source': [{ one: async (id) => { const fb = await getFirebase(); return fb ? data.one(fb, id) : null; } }],
    'home:sections': [{ order: 30, render: (ctx) => section(ctx, () => true) }],
    'store:sections': [{ render: (ctx, id) => section(ctx, (p) => p.storeId === id) }],
    'store:manage': [{ order: 10, label: 'parts.title', render: manage }],
  },
  strings: words({ title: ['قطع الغيار', 'Parts'], intro: ['دوّر على قطعتك.', 'Find your part.'], search: ['ابحث باسم القطعة', 'Search parts'], sort: ['الأحدث بدون ترتيب', 'Default order'], sortcheap: ['الأرخص', 'Cheapest'], sortcostly: ['الأغلى', 'Priciest'], results: ['النتائج:', 'Results:'], none: ['مفيش نتيجة. جرّب اسم تاني.', 'Nothing found.'], clear: ['كل الأقسام', 'All categories'], egp: ['ج.م', 'EGP'], out: ['غير متوفر', 'Out of stock'], available: ['المتاح:', 'Available:'], store: ['شوف المتجر وسياسته', 'Store and policy'], delivery: ['التوصيل خلال (يوم)', 'Delivery (days)'], inStore: ['المتجر', 'Store'], category: ['القسم', 'Category'], sub: ['القسم الفرعي', 'Subcategory'], name: ['اسم القطعة', 'Part name'], price: ['السعر', 'Price'], stock: ['الكمية', 'Stock'], description: ['الوصف', 'Description'], images: ['صور (حتى 4)', 'Images (max 4)'], active: ['معروضة للبيع', 'Listed'], save: ['حفظ', 'Save'], saved: ['تم الحفظ.', 'Saved.'], add: ['إضافة قطعة', 'Add part'], remove: ['حذف', 'Delete'], sure: ['اضغط تاني للحذف', 'Press again to delete'], errTitle: ['اسم القطعة قصير.', 'Name too short.'], errPrice: ['السعر غير صحيح.', 'Invalid price.'], errStock: ['الكمية غير صحيحة.', 'Invalid stock.'], errContact: ['ممنوع أرقام أو روابط تواصل في القطعة.', 'No contact details allowed.'], condition: ['الحالة', 'Condition'], fits: ['العربيات اللي القطعة بتنفع لها', 'Fits these cars'], allCars: ['تنفع لكل العربيات', 'Fits all cars'], addCar: ['+ ضيف عربية', '+ Add car'], shippingFee: ['مصاريف الشحن (0 = مجاني)', 'Shipping fee (0 = free)'], errCar: ['حدد الماركة والموديل وسنة البداية لكل عربية، أو اختار كل العربيات.', 'Pick make, model and start year, or all cars.'], returnDays: ['مدة المرتجع بالأيام (0 = بدون مرتجع)', 'Return window in days (0 = no returns)'], errReturn: ['اكتب مدة من 0 لـ365 يوم.', 'Enter 0 to 365 days.'], side: ['الجانب', 'Side'], axle: ['أمامي / خلفي', 'Front / rear'], na: ['غير محدد', 'N/A'], right: ['يمين', 'Right'], left: ['شمال', 'Left'], both: ['طقم (يمين وشمال)', 'Pair'], front: ['أمامي', 'Front'], rear: ['خلفي', 'Rear'], more: ['عرض المزيد', 'Show more'], errImages: ['4 صور بحد أقصى.', 'Max 4 images.'] }),
};

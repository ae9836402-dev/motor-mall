// أدوات اختيار العربية، مشتركة بين البحث والقطع والطلبات.
import { el } from './dom.js';

export const conditions = { new: ['جديدة أصلية', 'Genuine new'], aftermarket: ['جديدة تجاري', 'Aftermarket new'], used: ['استيراد مستعمل', 'Imported used'], refurbished: ['مجددة', 'Refurbished'] };
export const labels = (lang) => (lang === 'en'
  ? { make: 'Make', model: 'Model', year: 'Year', cond: 'Condition', from: 'From year', to: 'To year' }
  : { make: 'الماركة', model: 'الموديل', year: 'سنة الصنع', cond: 'الحالة', from: 'من سنة', to: 'إلى سنة' });
const english = { 'هيونداي': 'Hyundai', 'نيسان': 'Nissan', 'تويوتا': 'Toyota', 'شيفروليه': 'Chevrolet', 'كيا': 'Kia', 'رينو': 'Renault', 'ميتسوبيشي': 'Mitsubishi', 'فيات': 'Fiat', 'بيجو': 'Peugeot', 'سكودا': 'Skoda', 'فولكس فاجن': 'Volkswagen', 'سوزوكي': 'Suzuki', 'شيري': 'Chery', 'إم جي': 'MG', 'بي واي دي': 'BYD', 'أوبل': 'Opel', 'هوندا': 'Honda', 'مازدا': 'Mazda', 'دايو': 'Daewoo', 'لادا': 'Lada', 'سبيرانزا': 'Speranza', 'سيات': 'Seat', 'ستروين': 'Citroen', 'بي إم دبليو': 'BMW', 'مرسيدس': 'Mercedes', 'جيلي': 'Geely', 'جيتور': 'Jetour', 'أكسنت': 'Accent', 'فيرنا': 'Verna', 'إلنترا': 'Elantra', 'توسان': 'Tucson', 'ماتريكس': 'Matrix', 'صني': 'Sunny', 'سنترا': 'Sentra', 'قشقاي': 'Qashqai', 'جوك': 'Juke', 'كورولا': 'Corolla', 'ياريس': 'Yaris', 'فورتشنر': 'Fortuner', 'هايلوكس': 'Hilux', 'أفيو': 'Aveo', 'لانوس': 'Lanos', 'أوبترا': 'Optra', 'كروز': 'Cruze', 'سيراتو': 'Cerato', 'بيكانتو': 'Picanto', 'سبورتاج': 'Sportage', 'ريو': 'Rio', 'لوجان': 'Logan', 'سانديرو': 'Sandero', 'داستر': 'Duster', 'ميجان': 'Megane', 'لانسر': 'Lancer', 'أتراج': 'Attrage', 'إكليبس كروس': 'Eclipse Cross', 'شاهين': 'Shahin', 'تيبو': 'Tipo', 'بونتو': 'Punto', 'أوكتافيا': 'Octavia', 'فابيا': 'Fabia', 'رابيد': 'Rapid', 'جيتا': 'Jetta', 'باسات': 'Passat', 'تيجوان': 'Tiguan', 'سويفت': 'Swift', 'ماروتي': 'Maruti', 'ديزاير': 'Dzire', 'تيجو': 'Tiggo', 'إنفي': 'Envy', 'أريزو': 'Arrizo', 'أسترا': 'Astra', 'كورسا': 'Corsa', 'جراند لاند': 'Grandland', 'سيفيك': 'Civic', 'سيتي': 'City', 'مازدا 3': 'Mazda 3', 'نوبيرا': 'Nubira', 'ليجانزا': 'Leganza', 'جرانتا': 'Granta', 'ليون': 'Leon', 'إيبيزا': 'Ibiza', 'أتيكا': 'Ateca', 'الفئة الثالثة': '3 Series', 'الفئة الخامسة': '5 Series', 'إمجراند': 'Emgrand', 'كولراي': 'Coolray' };
export const carName = (value, lang) => (lang === 'en' ? english[value] ?? value : value);
// سطر لكل ماركة: الماركة|موديل، موديل
export const parseCars = (text) => String(text).split('\n').map((line) => {
  const [make, models = ''] = line.split('|');
  return { make: make.trim(), models: models.split(/[,،]/).map((m) => m.trim()).filter(Boolean) };
}).filter((c) => c.make);

const opts = (first, items) => [el('option', { value: '', textContent: first }), ...items.map(([value, textContent]) => el('option', { value, textContent }))];
export const select = (label, items, value = '') => {
  const s = el('select', { 'aria-label': label }, ...opts(label, items));
  s.value = value;
  return s;
};
export const years = (label, value) => select(label, Array.from({ length: 45 }, (_, i) => [String(2027 - i), String(2027 - i)]), String(value || ''));
export const condSelect = (lang, value) => select(labels(lang).cond, Object.entries(conditions).map(([k, v]) => [k, v[lang === 'en' ? 1 : 0]]), value);
export function carPicker(cars, lang, value = {}) {
  const l = labels(lang);
  const make = select(l.make, cars.map((c) => [c.make, carName(c.make, lang)]), value.make);
  const model = el('select', { 'aria-label': l.model });
  const fill = () => model.replaceChildren(...opts(l.model, (cars.find((c) => c.make === make.value)?.models ?? []).map((m) => [m, carName(m, lang)])));
  make.addEventListener('change', fill);
  fill(); model.value = value.model ?? '';
  return { make, model };
}
export const fitText = (f, lang) => (f.make === '*' ? (lang === 'en' ? 'All cars' : 'كل العربيات') : [carName(f.make, lang), carName(f.model, lang), f.from || f.to ? `(${f.from || '…'} - ${f.to || '…'})` : ''].filter(Boolean).join(' '));

// حقول القطعة: ضيف أو امسح أي حقل من هنا
export const partFields = ({ categories, conditions, models }) => [
  { name: 'name', label: 'اسم القطعة' },
  { name: 'image', label: 'صورة القطعة (أقل من 2 ميجا)', type: 'image' },
  { name: 'partNumber', label: 'رقم القطعة', optional: true },
  { name: 'categoryId', label: 'القسم', options: categories },
  { name: 'conditionId', label: 'الحالة', options: conditions },
  { name: 'modelIds', label: 'الموديلات المناسبة', type: 'multi', options: models },
  { name: 'yearFrom', label: 'من سنة', type: 'number' },
  { name: 'yearTo', label: 'لحد سنة', type: 'number' },
  { name: 'price', label: 'السعر (جنيه)', type: 'number' },
  { name: 'stock', label: 'الكمية', type: 'number' },
  { name: 'returnDays', label: 'أيام إرجاع "معجبنيش" (0 إلى 90)', type: 'number' },
  { name: 'warranty', label: 'الضمان', optional: true },
  { name: 'published', label: 'ظاهرة للعملاء', type: 'checkbox' },
];

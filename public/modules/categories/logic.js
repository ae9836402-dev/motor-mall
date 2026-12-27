// سطر لكل قسم: id|عربي|English|فرعي، فرعي
export const defaults = `suspension|العفشة|Suspension|مساعدين، مقصات، جلب، بيض
electric|الكهربا|Electrical|بطارية، دينامو، مارش، حساسات
engine|الموتور|Engine|طقم سيور، بساتم، وش سلندر
transmission|الفتيس ونقل الحركة|Transmission|دبرياج، كبالن
brakes|الفرامل|Brakes|تيل، طنابير، ماستر
steering|الدركسيون|Steering|علبة دركسيون، طرمبة باور
cooling|التبريد والتكييف|Cooling & AC|ردياتير، مروحة، كمبروسر
fuel|الوقود والعادم|Fuel & exhaust|طرمبة بنزين، رشاشات، شكمان
filters|الفلاتر والزيوت|Filters & oils|فلتر زيت، فلتر هوا، سوائل
body|الصاج والبودي|Body|إكصدامات، رفارف، أبواب
lights|الإضاءة والزجاج|Lights & glass|فوانيس، مرايات، زجاج
interior|الصالون|Interior|كراسي، تابلوه، فرش
tyres|الكاوتش والجنوط|Tyres & wheels|كاوتش، جنوط، طاسات
accessories|الإكسسوارات|Accessories|شاشات، كاميرات، دواسات`;

export const parse = (text) => String(text).split('\n').map((line) => {
  const [id, ar, en, subs = ''] = line.split('|').map((x) => x.trim());
  return /^[a-z-]+$/.test(id) && ar ? { id, ar, en: en || ar, subs: subs.split(/[،,]/).map((s) => s.trim()).filter(Boolean) } : null;
}).filter(Boolean);

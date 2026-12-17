const validator = require('validator');
const SiteSettings = require('../models/SiteSettings');
const HttpError = require('../utils/httpError');
const { sanitizeI18n, SETTINGS_FIELDS } = require('./i18n');

/** القيم الافتراضية = محتوى الموقع الحالي، فلا يتغير شيء حتى يعدّلها المدير */
const DEFAULTS = Object.freeze({
  contact: {
    whatsapp: '201143226557',
    phone: '+20 114 3226557',
    email: 'Bob49885@gmail.com',
    address: 'القاهرة، مصر',
    mapUrl: '',
    workingHours: '',
  },
  social: { instagram: 'https://www.instagram.com/khaledbob29', facebook: 'https://www.facebook.com/share/17yRgJ3aap/', tiktok: '', youtube: '', x: '' },
  whatsapp: { greeting: 'مرحبا باش مهندس خالد' },
  hero: {
    slides: [
      { title: 'KHF Designs', subtitle: 'التصميم الهندسي الدقيق', description: 'رسومات هندسية دقيقة وتفصيلية باستخدام أحدث التقنيات', badge: '10 سنوات خبرة', image: '', button1: 'تواصل معنا', button2: 'المتجر' },
      { title: 'الجودة العالية', subtitle: 'معايير صناعية عالمية', description: 'نلتزم بأعلى معايير الجودة في كل مشروع', badge: '+500 مشروع', image: '', button1: 'تواصل معنا', button2: 'تسوّق الآن' },
      { title: 'الدقة والإتقان', subtitle: 'كل تفصيل مهم', description: 'نهتم بأصغر التفاصيل لتحقيق النتيجة المثالية', badge: '100% رضا العملاء', image: '', button1: 'تواصل معنا', button2: 'تصفّح المتجر' },
      { title: 'الابتكار المستمر', subtitle: 'تقنيات حديثة ومتطورة', description: 'نستخدم أحدث برامج وتقنيات التصميم الهندسي', badge: 'أحدث البرامج', image: '', button1: 'تواصل معنا', button2: 'زر المتجر' },
    ],
  },
  store: {
    title: 'المتجر',
    bestSellersTitle: 'الأكثر مبيعاً',
    separatorText: 'جولة في أحدث مشاريعنا الهندسية. اضغط على أي فئة للانتقال لصفحة المنتجات الخاصة بها.',
  },
  footer: {
    about: 'تصاميم استثنائية لحياة عصرية. نسعى دائماً لتحقيق التوازن بين الجمال والوظيفة في كل مساحة نلمسها.',
    copyright: 'KHF DESIGNS للتصميم الداخلي. جميع الحقوق محفوظة.',
  },
  seo: {
    title: 'KHF Designs | المهندس خالد فتحي - تصميم وتنفيذ CNC',
    description: 'KHF Designs - المهندس خالد فتحي: تصميم هندسي وتنفيذ CNC للخشب والرخام والأكريليك، ديكورات وأثاث بدقة عالية. اطلب عرض سعر الآن.',
  },
});

const SLIDE_KEYS = ['title', 'subtitle', 'description', 'badge', 'image', 'button1', 'button2'];
const LIMITS = { description: 300, about: 500, separatorText: 300, greeting: 200, copyright: 200, address: 200, workingHours: 200 };

const str = (value, max = 120) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
const url = (value, label) => {
  const v = str(value, 500);
  if (!v) return '';
  if (!validator.isURL(v, { protocols: ['http', 'https'], require_protocol: true, require_tld: false })) {
    throw new HttpError(400, `${label}: الرابط يجب أن يبدأ بـ https://`);
  }
  return v;
};
const URL_FIELDS = { mapUrl: 'رابط الخريطة', instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', youtube: 'YouTube', x: 'X', image: 'صورة الشريحة' };

/** ينظّف إدخال المدير: يقبل الحقول المعروفة فقط، ويقص الطول، ويتحقق من الروابط والأرقام */
const sanitize = (input = {}) => {
  const out = {};
  for (const [section, fields] of Object.entries(DEFAULTS)) {
    if (section === 'hero') continue;
    const src = (input && typeof input[section] === 'object' && input[section]) || {};
    out[section] = {};
    for (const key of Object.keys(fields)) {
      const raw = src[key] !== undefined ? src[key] : fields[key];
      out[section][key] = URL_FIELDS[key] ? url(raw, URL_FIELDS[key]) : str(raw, LIMITS[key] || 120);
    }
  }
  const digits = out.contact.whatsapp.replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 15) throw new HttpError(400, 'رقم واتساب غير صالح: اكتبه بالصيغة الدولية مثل 201143226557');
  out.contact.whatsapp = digits;
  if (out.contact.email && !validator.isEmail(out.contact.email)) throw new HttpError(400, 'البريد الإلكتروني غير صالح');
  if (!out.whatsapp.greeting) out.whatsapp.greeting = DEFAULTS.whatsapp.greeting;
  // عنوان ووصف فارغان يُخفيان الموقع من نتائج البحث؛ نستخدم الافتراضي بدلاً منهما
  if (!out.seo.title) out.seo.title = DEFAULTS.seo.title;
  if (!out.seo.description) out.seo.description = DEFAULTS.seo.description;

  const slides = Array.isArray(input?.hero?.slides) ? input.hero.slides : DEFAULTS.hero.slides;
  if (slides.length < 1 || slides.length > 6) throw new HttpError(400, 'عدد شرائح الواجهة يجب أن يكون من 1 إلى 6');
  out.hero = {
    slides: slides.map((s, i) => {
      const slide = {};
      for (const k of SLIDE_KEYS) slide[k] = URL_FIELDS[k] ? url(s?.[k], `${URL_FIELDS[k]} ${i + 1}`) : str(s?.[k], LIMITS[k] || 120);
      if (!slide.title) throw new HttpError(400, `عنوان الشريحة ${i + 1} مطلوب`);
      return slide;
    }),
  };
  // ترجمات النصوص (الإنجليزية/الألمانية/التركية)
  out.i18n = sanitizeI18n(input && input.i18n, SETTINGS_FIELDS);
  return out;
};

let cache = null;
let cacheAt = 0;
const TTL = 60 * 1000;

exports.DEFAULTS = DEFAULTS;
exports.sanitize = sanitize;

exports.getSettings = async () => {
  if (cache && Date.now() - cacheAt < TTL) return cache;
  const doc = await SiteSettings.findById('site').lean();
  let merged;
  try {
    merged = sanitize(doc ? doc.data : {});
  } catch {
    merged = sanitize({});
  }
  cache = merged;
  cacheAt = Date.now();
  return merged;
};

exports.saveSettings = async (input) => {
  // إذا لم تُرسل الترجمات (نسخة قديمة من لوحة التحكم) نحتفظ بالموجودة
  const withI18n = input && input.i18n === undefined ? { ...input, i18n: (await exports.getSettings()).i18n } : input;
  const clean = sanitize(withI18n);
  await SiteSettings.findByIdAndUpdate('site', { data: clean }, { upsert: true, setDefaultsOnInsert: true });
  cache = clean;
  cacheAt = Date.now();
  require('./seoIndex').applySeo(clean);
  return clean;
};

/** النصوص القابلة للترجمة من الإعدادات (بنفس شكل قالب الترجمة) */
exports.textsOf = (settings) => ({
  contact: { address: settings.contact.address, workingHours: settings.contact.workingHours },
  hero: { slides: settings.hero.slides },
  store: settings.store,
  footer: settings.footer,
  seo: settings.seo,
});

exports._clearCache = () => { cache = null; };

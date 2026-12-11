/**
 * ترجمات المحتوى الذي يكتبه المدير (العربية هي الأصل).
 * الشكل: { en: {...}, de: {...}, tr: {...} } — أي حقل فارغ يعني «اعرض العربية».
 */
const LANGS = ['en', 'de', 'tr', 'pt'];
const LANG_NAMES = { en: 'English', de: 'German', tr: 'Turkish', pt: 'Portuguese' };

/*
 * القوالب: رقم = أقصى طول للنص، [قالب، أقصى عدد] = قائمة، وكائن = قسم متداخل.
 */
const PROJECT_FIELDS = { title: 150, description: 3000, material: 200, details: [300, 50] };
const CATEGORY_FIELDS = { name: 80 };
const SLIDE_FIELDS = { title: 120, subtitle: 120, description: 300, badge: 120, button1: 120, button2: 120 };
const SETTINGS_FIELDS = {
  contact: { address: 200, workingHours: 200 },
  hero: { slides: [SLIDE_FIELDS, 6] },
  store: { title: 120, bestSellersTitle: 120, separatorText: 300 },
  footer: { about: 500, copyright: 200 },
  seo: { title: 120, description: 300 },
};

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

/** ينظّف قيمة حسب القالب، ويعيد undefined إن كانت فارغة */
const clean = (value, tpl) => {
  if (typeof tpl === 'number') {
    const s = typeof value === 'string' ? value.trim().slice(0, tpl) : '';
    return s || undefined;
  }
  if (Array.isArray(tpl)) {
    if (!Array.isArray(value)) return undefined;
    const [itemTpl, max] = tpl;
    const list = value.slice(0, max).map((v) => clean(v, itemTpl));
    // نحافظ على المواضع (الشريحة 2 تبقى 2) لكن نحذف الذيل الفارغ
    while (list.length && list[list.length - 1] === undefined) list.pop();
    if (!list.length) return undefined;
    return list.map((v) => (v === undefined ? (typeof itemTpl === 'number' ? '' : {}) : v));
  }
  if (!isObj(value)) return undefined;
  const out = {};
  for (const [k, sub] of Object.entries(tpl)) {
    const v = clean(value[k], sub);
    if (v !== undefined) out[k] = v;
  }
  return Object.keys(out).length ? out : undefined;
};

const sanitizeI18n = (input, tpl) => {
  if (!isObj(input)) return {};
  const out = {};
  for (const lang of LANGS) {
    const v = clean(input[lang], tpl);
    if (v !== undefined) out[lang] = v;
  }
  return out;
};

/** يحوّل المحتوى إلى أزواج مسطحة { 'hero.slides.0.title': 'نص' } (النصوص غير الفارغة فقط) */
const flatten = (value, tpl, prefix = '', out = {}) => {
  if (typeof tpl === 'number') {
    if (typeof value === 'string' && value.trim()) out[prefix] = value.trim();
    return out;
  }
  if (Array.isArray(tpl)) {
    if (Array.isArray(value)) value.slice(0, tpl[1]).forEach((v, i) => flatten(v, tpl[0], `${prefix}.${i}`, out));
    return out;
  }
  if (isObj(value)) for (const k of Object.keys(tpl)) flatten(value[k], tpl[k], prefix ? `${prefix}.${k}` : k, out);
  return out;
};

const getPath = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
const setPath = (obj, path, value) => {
  const parts = path.split('.');
  let cur = obj;
  parts.forEach((k, i) => {
    if (i === parts.length - 1) {
      cur[k] = value;
      return;
    }
    const nextIsIndex = /^\d+$/.test(parts[i + 1]);
    if (cur[k] == null) cur[k] = nextIsIndex ? [] : {};
    cur = cur[k];
  });
};

/** الحقول العربية التي لا توجد لها ترجمة في لغة معيّنة */
const missingFor = (source, i18n, tpl, lang) => {
  const flat = flatten(source, tpl);
  const existing = flatten((i18n && i18n[lang]) || {}, tpl);
  return Object.keys(flat).filter((k) => !existing[k]);
};

/** يدمج ترجمات جديدة دون المساس بما كتبه المدير يدوياً */
const mergeMissing = (i18n, additions, tpl) => {
  const out = JSON.parse(JSON.stringify(i18n || {}));
  for (const lang of LANGS) {
    for (const [path, text] of Object.entries((additions && additions[lang]) || {})) {
      if (!getPath(out[lang], path)) {
        out[lang] = out[lang] || {};
        setPath(out[lang], path, text);
      }
    }
  }
  return sanitizeI18n(out, tpl);
};

module.exports = {
  LANGS, LANG_NAMES, PROJECT_FIELDS, CATEGORY_FIELDS, SETTINGS_FIELDS,
  sanitizeI18n, flatten, missingFor, mergeMissing,
};

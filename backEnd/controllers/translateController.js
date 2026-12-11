const Project = require('../models/Project');
const Category = require('../models/Category');
const { translateTexts } = require('../services/translator');
const settingsService = require('../services/settings');
const {
  LANGS, PROJECT_FIELDS, CATEGORY_FIELDS, SETTINGS_FIELDS, flatten, missingFor, mergeMissing,
} = require('../services/i18n');

// POST /api/admin/translate  { texts: { key: 'نص عربي' }, langs?: ['en','de','tr'] }
// زر «ترجمة تلقائية» داخل محرر المنتج/الفئة/الإعدادات — لا يحفظ شيئاً، المدير يراجع ثم يحفظ.
exports.translate = async (req, res) => {
  const result = await translateTexts(req.body.texts, req.body.langs || LANGS);
  res.json(result);
};

/** يجهّز النصوص الناقصة لمستند واحد: { lang: [paths] } + النصوص العربية المسطحة */
const missingPlan = (source, i18n, tpl) => {
  const flat = flatten(source, tpl);
  const byLang = {};
  for (const lang of LANGS) {
    const paths = missingFor(source, i18n, tpl, lang);
    if (paths.length) byLang[lang] = paths;
  }
  return { flat, byLang };
};

/** يترجم الحقول الناقصة فقط (طلب واحد لكل مستند) ويعيد الترجمات المدموجة */
const fillMissing = async (source, i18n, tpl) => {
  const { flat, byLang } = missingPlan(source, i18n, tpl);
  const langs = Object.keys(byLang);
  if (!langs.length) return null;
  const needed = [...new Set(langs.flatMap((l) => byLang[l]))];
  const texts = Object.fromEntries(needed.map((p) => [p, flat[p]]));
  const translated = await translateTexts(texts, langs);
  // كل لغة تأخذ فقط الحقول الناقصة فيها
  const additions = {};
  for (const lang of langs) {
    additions[lang] = Object.fromEntries(byLang[lang].filter((p) => translated[lang] && translated[lang][p]).map((p) => [p, translated[lang][p]]));
  }
  return mergeMissing(i18n, additions, tpl);
};

const projectSource = (p) => ({ title: p.title, description: p.description, material: p.material, details: p.details });
const needsProject = (p) => Object.keys(missingPlan(projectSource(p), p.i18n, PROJECT_FIELDS).byLang).length > 0;

const countMissing = async () => {
  const [projects, categories, settings] = await Promise.all([
    Project.find().select('title description material details i18n').lean(),
    Category.find().select('name i18n').lean(),
    settingsService.getSettings(),
  ]);
  return {
    projects: projects.filter(needsProject).length,
    categories: categories.filter((c) => Object.keys(missingPlan({ name: c.name }, c.i18n, CATEGORY_FIELDS).byLang).length).length,
    settings: Object.keys(missingPlan(settingsService.textsOf(settings), settings.i18n, SETTINGS_FIELDS).byLang).length > 0,
  };
};

// GET /api/admin/translate/status — كم عنصراً بلا ترجمة كاملة
exports.status = async (req, res) => {
  res.json(await countMissing());
};

// POST /api/admin/translate/missing — يترجم دفعة صغيرة من المحتوى الناقص ويحفظها.
// الواجهة تكرر الطلب حتى يصبح المتبقي صفراً (حتى لا يطول طلب واحد).
exports.translateMissing = async (req, res) => {
  const BATCH = 4;
  // نتوقف بعد ~30 ثانية ونكمل في الطلب التالي (حتى لا يقطع nginx الطلب)
  const started = Date.now();
  const timeLeft = () => Date.now() - started < 30000;
  const done = { settings: false, categories: 0, projects: 0 };

  // 1) نصوص الموقع
  const settings = await settingsService.getSettings();
  const settingsI18n = await fillMissing(settingsService.textsOf(settings), settings.i18n, SETTINGS_FIELDS);
  if (settingsI18n) {
    await settingsService.saveSettings({ ...settings, i18n: settingsI18n });
    done.settings = true;
  }

  // 2) الفئات (أسماء قصيرة: طلب لكل فئة يكفي)
  const categories = await Category.find().select('name i18n').lean();
  for (const c of categories) {
    if (!timeLeft()) break;
    const i18n = await fillMissing({ name: c.name }, c.i18n, CATEGORY_FIELDS);
    if (i18n) {
      await Category.updateOne({ _id: c._id }, { $set: { i18n } });
      done.categories += 1;
    }
  }

  // 3) المنتجات على دفعات
  const projects = (await Project.find().select('title description material details i18n').sort({ order: 1, createdAt: -1 }).lean()).filter(needsProject);
  for (const p of projects.slice(0, BATCH)) {
    if (!timeLeft()) break;
    const i18n = await fillMissing(projectSource(p), p.i18n, PROJECT_FIELDS);
    if (i18n) {
      await Project.updateOne({ _id: p._id }, { $set: { i18n } });
      done.projects += 1;
    }
  }

  res.json({ done, remaining: await countMissing() });
};

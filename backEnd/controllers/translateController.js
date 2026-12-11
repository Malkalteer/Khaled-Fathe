const Project = require('../models/Project');
const Category = require('../models/Category');
const { translateTexts } = require('../services/translator');
const { RateLimitError } = require('../services/gemini');
const settingsService = require('../services/settings');
const {
  LANGS, PROJECT_FIELDS, CATEGORY_FIELDS, SETTINGS_FIELDS, flatten, missingFor, mergeMissing,
} = require('../services/i18n');

// POST /api/admin/translate  { texts: { key: 'نص عربي' }, langs?: ['en','de','tr'] }
// زر «ترجمة تلقائية» داخل محرر المنتج/الفئة/الإعدادات — لا يحفظ شيئاً، المدير يراجع ثم يحفظ.
exports.translate = async (req, res) => {
  const result = await translateTexts(req.body.texts, req.body.langs || LANGS, { waitOnLimit: true });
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

// POST /api/admin/translate/missing — يترجم دفعة من المحتوى الناقص ويحفظها.
// نجمع عدة عناصر (نصوص الموقع + الفئات + منتجات) في طلب Gemini واحد لتوفير الحصة المجانية،
// والواجهة تكرر الطلب حتى يصبح المتبقي صفراً. عند تجاوز الحد نعيد retryAfter لتنتظر الواجهة.
const BUDGET = 6000; // أحرف عربية في الطلب الواحد

exports.translateMissing = async (req, res) => {
  const done = { settings: false, categories: 0, projects: 0 };
  const started = Date.now();

  const settings = await settingsService.getSettings();
  const categories = await Category.find().select('name i18n').lean();
  const projects = await Project.find().select('title description material details i18n').sort({ order: 1, createdAt: -1 }).lean();

  // كل عنصر ناقص = مهمة؛ المفاتيح في الطلب المشترك تحمل بادئة العنصر
  const allJobs = [
    { kind: 'settings', id: 's', source: settingsService.textsOf(settings), i18n: settings.i18n, tpl: SETTINGS_FIELDS },
    ...categories.map((c) => ({ kind: 'category', id: `c${c._id}`, doc: c, source: { name: c.name }, i18n: c.i18n, tpl: CATEGORY_FIELDS })),
    ...projects.map((p) => ({ kind: 'project', id: `p${p._id}`, doc: p, source: projectSource(p), i18n: p.i18n, tpl: PROJECT_FIELDS })),
  ].map((job) => ({ ...job, plan: missingPlan(job.source, job.i18n, job.tpl) })).filter((job) => Object.keys(job.plan.byLang).length);

  let retryAfter = null;
  let daily = false;
  let index = 0;
  while (index < allJobs.length && Date.now() - started < 30000) {
    // نملأ الدفعة حتى حد الحجم (عنصر واحد على الأقل)
    const batch = [];
    let size = 0;
    while (index < allJobs.length) {
      const job = allJobs[index];
      const needed = [...new Set(Object.values(job.plan.byLang).flat())];
      const chars = needed.reduce((n, p) => n + job.plan.flat[p].length, 0);
      if (batch.length && size + chars > BUDGET) break;
      batch.push({ job, needed });
      size += chars;
      index += 1;
    }
    const texts = {};
    const langs = new Set();
    for (const { job, needed } of batch) {
      for (const p of needed) texts[`${job.id}|${p}`] = job.plan.flat[p];
      Object.keys(job.plan.byLang).forEach((l) => langs.add(l));
    }

    let translated;
    try {
      translated = await translateTexts(texts, [...langs]);
    } catch (error) {
      if (error instanceof RateLimitError) {
        retryAfter = error.retryAfter;
        daily = error.daily;
        break;
      }
      throw error;
    }

    for (const { job } of batch) {
      const additions = {};
      for (const [lang, paths] of Object.entries(job.plan.byLang)) {
        additions[lang] = Object.fromEntries(paths
          .map((p) => [p, translated[lang] && translated[lang][`${job.id}|${p}`]])
          .filter(([, v]) => v));
      }
      if (!Object.values(additions).some((a) => Object.keys(a).length)) continue;
      const i18n = mergeMissing(job.i18n, additions, job.tpl);
      if (job.kind === 'settings') {
        await settingsService.saveSettings({ ...settings, i18n });
        done.settings = true;
      } else if (job.kind === 'category') {
        await Category.updateOne({ _id: job.doc._id }, { $set: { i18n } });
        done.categories += 1;
      } else {
        await Project.updateOne({ _id: job.doc._id }, { $set: { i18n } });
        done.projects += 1;
      }
    }
  }

  res.json({ done, remaining: await countMissing(), ...(retryAfter ? { retryAfter, daily } : {}) });
};

const { app, request, createUser, login, createProject } = require('./helpers');
const Project = require('../models/Project');
const Category = require('../models/Category');
const gemini = require('../services/gemini');
const { _clearCache } = require('../services/settings');

const FENCE = '`'.repeat(3);
const PREFIX = { en: 'EN:', de: 'DE:', tr: 'TR:' };

/** Gemini وهمي: يعيد كل نص مسبوقاً برمز اللغة، ويسجل الطلبات */
const NAMES = { English: 'en', German: 'de', Turkish: 'tr' };
const parsePrompt = (req) => {
  const prompt = req.contents[0].parts[0].text;
  const lang = NAMES[/into (English|German|Turkish)/.exec(prompt)[1]];
  return { lang, input: JSON.parse(prompt.slice(prompt.lastIndexOf('\n\n') + 2)) };
};
const echo = (lang, input) => Object.fromEntries(Object.entries(input).map(([k, v]) => [k, `${PREFIX[lang]} ${v}`]));

/** Gemini وهمي: يعيد كل نص مسبوقاً برمز اللغة، ويسجل الطلبات */
const fakeTranslator = (shape = (lang, out) => JSON.stringify(out)) => {
  const calls = [];
  gemini._setClient({
    models: {
      generateContent: async (req) => {
        calls.push(req);
        const { lang, input } = parsePrompt(req);
        return { text: shape(lang, echo(lang, input)) };
      },
    },
  });
  return calls;
};

describe('multilingual content', () => {
  beforeEach(() => _clearCache());

  test('product and category translations are sanitized and returned publicly', async () => {
    const admin = await login(await createUser({ isAdmin: true }));
    const cat = await admin.post('/api/categories').send({
      name: 'طاولات', image: 'https://img.test/c.webp',
      i18n: { en: { name: ' Tables ' }, fr: { name: 'Tables' }, de: { name: '' } },
    });
    expect(cat.status).toBe(201);
    expect(cat.body.i18n).toEqual({ en: { name: 'Tables' } });

    const res = await admin.post('/api/projects').send({
      title: 'طاولة', code: 'T-1', images: ['https://img.test/p.webp'], categories: [cat.body._id],
      i18n: { en: { title: 'Table', details: ['Oak', '', 'Varnish'], hacked: 'x' }, tr: { title: '  ' } },
    });
    expect(res.status).toBe(201);
    expect(res.body.i18n).toEqual({ en: { title: 'Table', details: ['Oak', '', 'Varnish'] } });

    const pub = await request(app).get(`/api/projects/${res.body._id}`);
    expect(pub.body.i18n.en.title).toBe('Table');
    expect(pub.body.category.i18n.en.name).toBe('Tables');

    // تعديل المنتج بدون i18n لا يمسح الترجمات
    const upd = await admin.put(`/api/projects/${res.body._id}`).send({ title: 'طاولة كبيرة', code: 'T-1', images: ['https://img.test/p.webp'], categories: [cat.body._id] });
    expect(upd.body.i18n.en.title).toBe('Table');
  });

  test('settings translations are saved and kept when an old dashboard omits them', async () => {
    const admin = await login(await createUser({ isAdmin: true }));
    const current = (await request(app).get('/api/settings')).body;
    expect(current.i18n).toEqual({});
    const saved = await admin.put('/api/settings').send({ ...current, i18n: { de: { store: { title: 'Shop' }, hero: { slides: [{ title: 'Willkommen' }] }, evil: { x: 1 } } } });
    expect(saved.status).toBe(200);
    expect(saved.body.i18n).toEqual({ de: { store: { title: 'Shop' }, hero: { slides: [{ title: 'Willkommen' }] } } });

    const { i18n, ...withoutI18n } = saved.body;
    const again = await admin.put('/api/settings').send({ ...withoutI18n, store: { ...withoutI18n.store, title: 'متجري' } });
    expect(again.body.i18n.de.store.title).toBe('Shop');
  });

  test('admin-only translate endpoint returns translations from Gemini', async () => {
    const calls = fakeTranslator();
    const user = await login(await createUser());
    expect((await user.post('/api/admin/translate').send({ texts: { title: 'طاولة' } })).status).toBe(403);

    const admin = await login(await createUser({ isAdmin: true }));
    expect((await admin.post('/api/admin/translate').send({ texts: {} })).status).toBe(400);
    const res = await admin.post('/api/admin/translate').send({ texts: { title: 'طاولة', description: 'خشب زان' }, langs: ['en', 'tr'] });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ en: { title: 'EN: طاولة', description: 'EN: خشب زان' }, tr: { title: 'TR: طاولة', description: 'TR: خشب زان' } });
    expect(calls).toHaveLength(2);
    expect(calls[0].config.responseMimeType).toBe('application/json');
    expect(calls[0].config.thinkingConfig).toEqual({ thinkingLevel: 'LOW' });
  });

  test('translation tolerates fenced/wrapped replies, falls back without thinking, and reports real errors', async () => {
    const admin = await login(await createUser({ isAdmin: true }));
    // رد داخل ```json مع نص إضافي، ومرة ملفوف داخل مفتاح اللغة
    fakeTranslator((lang, out) => (lang === 'en' ? 'Here you go:\n' + FENCE + 'json\n' + JSON.stringify(out) + '\n' + FENCE : JSON.stringify({ [lang]: out })));
    const ok = await admin.post('/api/admin/translate').send({ texts: { t: 'باب' } });
    expect(ok.body).toEqual({ en: { t: 'EN: باب' }, de: { t: 'DE: باب' }, tr: { t: 'TR: باب' } });

    // نموذج لا يدعم thinkingLevel
    const calls = [];
    gemini._setClient({ models: { generateContent: async (req) => {
      calls.push(req);
      if (req.config.thinkingConfig) throw new Error('Thinking level is not supported for this model.');
      const { lang, input } = parsePrompt(req);
      return { text: JSON.stringify(echo(lang, input)) };
    } } });
    const fallback = await admin.post('/api/admin/translate').send({ texts: { t: 'باب' }, langs: ['de'] });
    expect(fallback.body).toEqual({ de: { t: 'DE: باب' } });

    // فشل كامل: الرسالة تذكر السبب
    gemini._setClient({ models: { generateContent: async () => { throw new Error('API key not valid'); } } });
    const bad = await admin.post('/api/admin/translate').send({ texts: { t: 'باب' } });
    expect(bad.status).toBe(502);
    expect(bad.body.message).toMatch(/API key not valid/);

    // رد مقطوع للغة واحدة فقط: الباقي يُترجم
    gemini._setClient({ models: { generateContent: async (req) => {
      const { lang, input } = parsePrompt(req);
      return lang === 'tr' ? { text: '{"t": "TR: yar', candidates: [{ finishReason: 'MAX_TOKENS' }] } : { text: JSON.stringify(echo(lang, input)) };
    } } });
    const partial = await admin.post('/api/admin/translate').send({ texts: { t: 'باب' } });
    expect(partial.status).toBe(200);
    expect(Object.keys(partial.body).sort()).toEqual(['de', 'en']);
  });

  test('translate-missing fills only what is missing and never overwrites manual translations', async () => {
    fakeTranslator();
    const admin = await login(await createUser({ isAdmin: true }));
    const project = await createProject({ title: 'كرسي', description: 'مريح', details: ['زان'], i18n: { en: { title: 'Chair (manual)' } } });
    const category = await Category.findById(project.category);

    const before = (await admin.get('/api/admin/translate/status')).body;
    expect(before).toEqual({ projects: 1, categories: 1, settings: true });

    const res = await admin.post('/api/admin/translate/missing');
    expect(res.status).toBe(200);
    expect(res.body.done).toEqual({ settings: true, categories: 1, projects: 1 });
    expect(res.body.remaining).toEqual({ projects: 0, categories: 0, settings: false });

    const p = await Project.findById(project._id).lean();
    expect(p.i18n.en).toEqual({ title: 'Chair (manual)', description: 'EN: مريح', details: ['EN: زان'] });
    expect(p.i18n.de.title).toBe('DE: كرسي');
    expect((await Category.findById(category._id).lean()).i18n.tr.name).toBe('TR: خشب');

    _clearCache();
    const settings = (await request(app).get('/api/settings')).body;
    expect(settings.i18n.de.hero.slides[1].title).toBe('DE: الجودة العالية');
    expect(settings.i18n.en.seo.title).toMatch(/^EN: /);
  });

  test('falls back to an available model when the configured one returns 404', async () => {
    const admin = await login(await createUser({ isAdmin: true }));
    const models = [];
    const missing = JSON.stringify({ error: { code: 404, message: 'models/gemini-3-flash-preview is not found for API version v1, or is not supported for generateContent.', status: 'NOT_FOUND' } });
    gemini._setClient({ models: { generateContent: async (req) => {
      models.push(req.model);
      if (req.model !== 'gemini-flash-latest') throw new Error(missing);
      if (req.contents.length && /Translate every value/.test(req.contents[0].parts[0].text)) {
        const { lang, input } = parsePrompt(req);
        return { text: JSON.stringify(echo(lang, input)) };
      }
      return { text: 'Hi' };
    } } });
    process.env.GEMINI_MODEL = 'gemini-3-flash-preview';
    try {
      const res = await admin.post('/api/admin/translate').send({ texts: { t: 'باب' }, langs: ['en'] });
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ en: { t: 'EN: باب' } });
      expect(models.slice(0, 3)).toEqual(['gemini-3-flash-preview', 'gemini-2.5-flash', 'gemini-flash-latest']);
      // النموذج الذي نجح يُتذكر: الطلب التالي (المساعد) يذهب إليه مباشرة
      models.length = 0;
      process.env.GEMINI_API_KEY = 'test';
      const chat = await admin.post('/api/chat').send({ messages: [{ role: 'user', text: 'hello' }] });
      expect(chat.body.text).toBe('Hi');
      expect(models).toEqual(['gemini-flash-latest']);
    } finally {
      delete process.env.GEMINI_MODEL;
    }
  });

  test('chat replies in the visitor language and quotes remember it', async () => {
    const calls = [];
    gemini._setClient({ models: { generateContent: async (req) => { calls.push(req); return { text: 'Hi' }; } } });
    process.env.GEMINI_API_KEY = 'test';
    const agent = await login(await createUser());
    const ok = await agent.post('/api/chat').send({ messages: [{ role: 'user', text: 'hello' }], lang: 'de' });
    expect(ok.status).toBe(200);
    expect(calls[0].config.systemInstruction).toMatch(/reply in German/);
    expect((await agent.post('/api/chat').send({ messages: [{ role: 'user', text: 'x' }], lang: 'fr' })).status).toBe(400);

    const quote = await request(app).post('/api/quotes').field('name', 'Hans').field('phone', '0100000000').field('message', 'Hallo').field('lang', 'de');
    expect(quote.status).toBe(201);
    const QuoteRequest = require('../models/QuoteRequest');
    expect((await QuoteRequest.findById(quote.body.id).lean()).lang).toBe('de');
  });

  test('sitemap lists every page in all four languages with hreflang', async () => {
    const project = await createProject();
    const res = await request(app).get('/sitemap.xml');
    const base = (process.env.SITE_URL || 'https://khfdesign.cloud').replace(/\/$/, '');
    expect(res.text).toContain(`<loc>${base}/en/project/${project._id}</loc>`);
    expect(res.text).toContain(`<loc>${base}/tr</loc>`);
    expect(res.text).toContain(`hreflang="de" href="${base}/de/contact"`);
    expect(res.text).toContain(`hreflang="x-default" href="${base}/project/${project._id}"`);
  });
});

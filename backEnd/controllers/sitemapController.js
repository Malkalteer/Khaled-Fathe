const Project = require('../models/Project');
const Category = require('../models/Category');

const escapeXml = (value) => String(value).replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));

const siteUrl = () => (process.env.SITE_URL || 'https://khfdesign.cloud').replace(/\/$/, '');

// العربية على الجذر، وباقي اللغات ببادئة /en /de /tr
const LANGS = ['ar', 'en', 'de', 'tr', 'pt'];
const inLang = (base, path, lang) => `${base}${lang === 'ar' ? '' : `/${lang}`}${path === '/' && lang !== 'ar' ? '' : path}`;

// GET /sitemap.xml — يُنشأ تلقائياً من الأعمال والفئات الموجودة
exports.sitemap = async (req, res) => {
  const base = siteUrl();
  const [projects, categories] = await Promise.all([
    Project.find({ hidden: { $ne: true } }).select('_id updatedAt').lean(),
    Category.find().select('_id updatedAt').lean(),
  ]);

  const urls = [
    { path: '/', changefreq: 'daily', priority: '1.0' },
    { path: '/portfolio/all', changefreq: 'weekly', priority: '0.9' },
    { path: '/contact', changefreq: 'monthly', priority: '0.7' },
    { path: '/privacy', changefreq: 'yearly', priority: '0.3' },
    ...categories.map((c) => ({ path: `/portfolio/${c._id}`, lastmod: c.updatedAt, changefreq: 'weekly', priority: '0.8' })),
    ...projects.map((p) => ({ path: `/project/${p._id}`, lastmod: p.updatedAt, changefreq: 'monthly', priority: '0.7' })),
  ].flatMap((u) => LANGS.map((lang) => ({ ...u, lang })));

  const body = urls.map((u) => [
    '  <url>',
    `    <loc>${escapeXml(inLang(base, u.path, u.lang))}</loc>`,
    ...LANGS.map((l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${escapeXml(inLang(base, u.path, l))}"/>`),
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(inLang(base, u.path, 'ar'))}"/>`,
    u.lastmod ? `    <lastmod>${new Date(u.lastmod).toISOString().slice(0, 10)}</lastmod>` : null,
    `    <changefreq>${u.changefreq}</changefreq>`,
    `    <priority>${u.priority}</priority>`,
    '  </url>',
  ].filter(Boolean).join('\n')).join('\n');

  res.set('Content-Type', 'application/xml; charset=utf-8');
  res.set('Cache-Control', 'public, max-age=3600');
  res.send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${body}\n</urlset>\n`);
};

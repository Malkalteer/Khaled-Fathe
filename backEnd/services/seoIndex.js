/**
 * يكتب عنوان ووصف الموقع (من «إعدادات الموقع ← محركات البحث») داخل frontEnd/dist/index.html
 * حتى تراهما محركات البحث ومعاينات الروابط (واتساب/فيسبوك) مباشرةً دون انتظار تشغيل JavaScript.
 * يُستدعى عند تشغيل الخادم (أي بعد كل نشر) وعند حفظ الإعدادات.
 */
const fs = require('fs');
const path = require('path');

const INDEX = process.env.FRONTEND_INDEX || path.join(__dirname, '..', '..', 'frontEnd', 'dist', 'index.html');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** يعيد نص index.html بعد وضع العنوان والوصف */
const inject = (html, { title, description }) => {
  let out = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`);
  const metas = [
    [/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(description)}">`],
    [/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(title)}">`],
    [/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(description)}">`],
  ];
  for (const [re, tag] of metas) {
    out = re.test(out) ? out.replace(re, tag) : out.replace('</title>', `</title>\n    ${tag}`);
  }
  return out;
};

exports.inject = inject;

exports.applySeo = (settings) => {
  if (process.env.NODE_ENV === 'test' || !settings || !settings.seo) return false;
  try {
    if (!fs.existsSync(INDEX)) return false;
    const html = fs.readFileSync(INDEX, 'utf8');
    const next = inject(html, settings.seo);
    if (next !== html) {
      const tmp = `${INDEX}.tmp`;
      fs.writeFileSync(tmp, next);
      fs.renameSync(tmp, INDEX);
    }
    return true;
  } catch (error) {
    console.warn('SEO: could not update index.html:', error.message);
    return false;
  }
};

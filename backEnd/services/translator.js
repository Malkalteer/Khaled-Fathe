const HttpError = require('../utils/httpError');
const { getClient, MODEL } = require('./gemini');
const { LANGS, LANG_NAMES } = require('./i18n');

const MAX_CHARS = 20000;

const PROMPT = (lang) => `You translate website content for "KHF Designs", a CNC woodwork, furniture and interior-decor workshop run by Eng. Khaled Fathy.
Translate every value of the JSON object below from Arabic into ${LANG_NAMES[lang]}.
Rules:
- Natural, professional marketing tone suited to a furniture/CNC shop. Keep it concise.
- Keep brand names (KHF, KHF Designs), product codes, numbers, measurements, units, URLs, emojis and line breaks unchanged.
- Do not add explanations.
Return ONLY a JSON object with exactly the same keys as the input and the translated strings as values.`;

/** يستخرج كائن JSON من الرد حتى لو جاء داخل ```json أو مع نص إضافي */
const parseJson = (text) => {
  const raw = String(text || '').trim();
  try {
    return JSON.parse(raw);
  } catch {
    const start = raw.indexOf('{');
    const end = raw.lastIndexOf('}');
    if (start === -1 || end <= start) throw new Error(`no JSON in reply: ${raw.slice(0, 200)}`);
    return JSON.parse(raw.slice(start, end + 1));
  }
};

const describe = (error) => String((error && error.message) || error).replace(/\s+/g, ' ').slice(0, 300);

/** لغة واحدة في كل طلب: رد أقصر = لا يُقطع. نقلل «التفكير» لأنه يستهلك من حد الرد */
const translateOne = async (ai, input, lang) => {
  const request = (config) => ai.models.generateContent({
    model: MODEL(),
    contents: [{ role: 'user', parts: [{ text: `${PROMPT(lang)}\n\n${JSON.stringify(input)}` }] }],
    config: { responseMimeType: 'application/json', temperature: 0.2, maxOutputTokens: 32768, ...config },
  });
  let response;
  try {
    response = await request({ thinkingConfig: { thinkingLevel: 'LOW' } });
  } catch (error) {
    // نماذج لا تدعم thinkingLevel (مثل 2.x): نعيد المحاولة بدونه
    if (!/thinking/i.test(describe(error))) throw error;
    response = await request({});
  }
  const finish = response && response.candidates && response.candidates[0] && response.candidates[0].finishReason;
  try {
    return parseJson(response && response.text);
  } catch (error) {
    throw new Error(`${describe(error)}${finish ? ` (finishReason: ${finish})` : ''}`);
  }
};

/**
 * يترجم نصوصاً مسطحة { key: 'نص عربي' } إلى اللغات المطلوبة.
 * يعيد { en: { key: '...' }, de: {...}, tr: {...} } (المفاتيح الناقصة تُهمل).
 */
exports.translateTexts = async (texts, langs = LANGS) => {
  const targets = langs.filter((l) => LANGS.includes(l));
  const entries = Object.entries(texts || {}).filter(([, v]) => typeof v === 'string' && v.trim());
  if (!entries.length || !targets.length) return {};
  const input = Object.fromEntries(entries);
  if (JSON.stringify(input).length > MAX_CHARS) throw new HttpError(413, 'النص طويل جداً للترجمة دفعة واحدة');

  const ai = await getClient();
  const results = await Promise.all(targets.map(async (lang) => {
    let lastError;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return [lang, await translateOne(ai, input, lang)];
      } catch (error) {
        lastError = error;
        console.error(`Translate error [${lang}] attempt ${attempt + 1}:`, describe(error));
      }
    }
    return [lang, null, lastError];
  }));

  const failed = results.filter(([, data]) => !data);
  if (failed.length === targets.length) {
    // الرسالة تصل للمدير فقط، وفيها السبب ليسهل حل المشكلة
    throw new HttpError(502, `تعذرت الترجمة التلقائية: ${describe(failed[0][2])}`);
  }

  const out = {};
  for (const [lang, data] of results) {
    if (!data) continue;
    // أحياناً يلف النموذج النتيجة داخل مفتاح اللغة
    const src = data && typeof data[lang] === 'object' && !Array.isArray(data[lang]) ? data[lang] : data;
    out[lang] = {};
    for (const key of Object.keys(input)) {
      if (typeof src[key] === 'string' && src[key].trim()) out[lang][key] = src[key].trim();
    }
  }
  return out;
};

const HttpError = require('../utils/httpError');
const { getClient, generate, RateLimitError } = require('./gemini');
const { LANGS, LANG_NAMES } = require('./i18n');

// حد حجم النص في الطلب الواحد (الرد بثلاث لغات أطول بثلاث مرات تقريباً)
const MAX_CHARS = 20000;

const PROMPT = (langs) => `You translate website content for "KHF Designs", a CNC woodwork, furniture and interior-decor workshop run by Eng. Khaled Fathy.
Translate every value of the JSON object below from Arabic into: ${langs.map((l) => `${LANG_NAMES[l]} ("${l}")`).join(', ')}.
Rules:
- Natural, professional marketing tone suited to a furniture/CNC shop. Keep it concise.
- Keep brand names (KHF, KHF Designs), product codes, numbers, measurements, units, URLs, emojis and line breaks unchanged.
- Do not add explanations.
Return ONLY a JSON object with the keys ${langs.map((l) => `"${l}"`).join(', ')}; each maps to an object with exactly the same keys as the input and the translated strings as values.`;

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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** طلب واحد لكل اللغات. نقلل «التفكير» لأنه يستهلك من حد طول الرد */
const requestAll = async (input, langs) => {
  const request = (config) => generate({
    contents: [{ role: 'user', parts: [{ text: `${PROMPT(langs)}\n\n${JSON.stringify(input)}` }] }],
    config: { responseMimeType: 'application/json', temperature: 0.2, maxOutputTokens: 32768, ...config },
  });
  let response;
  try {
    response = await request({ thinkingConfig: { thinkingLevel: 'LOW' } });
  } catch (error) {
    // نماذج لا تدعم thinkingLevel (مثل 2.x): نعيد المحاولة بدونه
    if (error instanceof RateLimitError || !/thinking/i.test(describe(error))) throw error;
    response = await request({});
  }
  const finish = response && response.candidates && response.candidates[0] && response.candidates[0].finishReason;
  let data;
  try {
    data = parseJson(response && response.text);
  } catch (error) {
    throw new Error(`${describe(error)}${finish ? ` (finishReason: ${finish})` : ''}`);
  }
  const out = {};
  for (const lang of langs) {
    // إذا طُلبت لغة واحدة قد يعيد النموذج الكائن مباشرة بدون مفتاح اللغة
    const src = data && typeof data[lang] === 'object' && !Array.isArray(data[lang]) ? data[lang] : langs.length === 1 ? data : null;
    if (!src) continue;
    const values = {};
    for (const key of Object.keys(input)) {
      if (typeof src[key] === 'string' && src[key].trim()) values[key] = src[key].trim();
    }
    if (Object.keys(values).length) out[lang] = values;
  }
  return out;
};

/**
 * يترجم نصوصاً مسطحة { key: 'نص عربي' } إلى اللغات المطلوبة.
 * يعيد { en: { key: '...' }, de: {...}, tr: {...} } (المفاتيح الناقصة تُهمل).
 * waitOnLimit: عند تجاوز الحد في الدقيقة ينتظر المدة المطلوبة ثم يعيد مرة واحدة.
 */
exports.translateTexts = async (texts, langs = LANGS, { waitOnLimit = false } = {}) => {
  const targets = langs.filter((l) => LANGS.includes(l));
  const entries = Object.entries(texts || {}).filter(([, v]) => typeof v === 'string' && v.trim());
  if (!entries.length || !targets.length) return {};
  const input = Object.fromEntries(entries);
  if (JSON.stringify(input).length > MAX_CHARS) throw new HttpError(413, 'النص طويل جداً للترجمة دفعة واحدة');
  await getClient();

  const out = {};
  let lastError;
  let waited = false;
  for (let attempt = 0; attempt < 3; attempt++) {
    const pending = targets.filter((l) => !out[l]);
    if (!pending.length) break;
    try {
      Object.assign(out, await requestAll(input, pending));
    } catch (error) {
      lastError = error;
      if (error instanceof RateLimitError) {
        if (!waitOnLimit || waited || error.daily || error.retryAfter > 45) throw error;
        waited = true;
        await sleep(error.retryAfter * 1000);
        continue;
      }
      console.error(`Translate error [${pending.join(',')}] attempt ${attempt + 1}:`, describe(error));
    }
  }
  if (!Object.keys(out).length) {
    throw new HttpError(502, `تعذرت الترجمة التلقائية: ${describe(lastError || 'empty reply')}`);
  }
  return out;
};

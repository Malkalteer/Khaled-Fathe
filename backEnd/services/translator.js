const HttpError = require('../utils/httpError');
const { getClient, MODEL } = require('./gemini');
const { LANGS, LANG_NAMES } = require('./i18n');

const MAX_CHARS = 20000;

const PROMPT = (langs) => `You translate website content for "KHF Designs", a CNC woodwork, furniture and interior-decor workshop run by Eng. Khaled Fathy.
Translate every value of the JSON object below from Arabic into: ${langs.map((l) => `${l} (${LANG_NAMES[l]})`).join(', ')}.
Rules:
- Natural, professional marketing tone suited to a furniture/CNC shop. Keep it concise.
- Keep brand names (KHF, KHF Designs), product codes, numbers, measurements, units, URLs, emojis and line breaks unchanged.
- Do not add explanations.
Return ONLY a JSON object with the keys ${langs.map((l) => `"${l}"`).join(', ')}; each maps to an object with exactly the same keys as the input and the translated strings as values.`;

const parseJson = (text) => {
  const raw = String(text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```$/, '').trim();
  return JSON.parse(raw);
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
  let data;
  try {
    const response = await ai.models.generateContent({
      model: MODEL(),
      contents: [{ role: 'user', parts: [{ text: `${PROMPT(targets)}\n\n${JSON.stringify(input)}` }] }],
      config: { responseMimeType: 'application/json', temperature: 0.2, maxOutputTokens: 8192 },
    });
    data = parseJson(response && response.text);
  } catch (error) {
    console.error('Translate error:', error && error.message);
    throw new HttpError(502, 'تعذرت الترجمة التلقائية، حاول بعد قليل');
  }

  const out = {};
  for (const lang of targets) {
    const src = data && typeof data[lang] === 'object' ? data[lang] : {};
    out[lang] = {};
    for (const key of Object.keys(input)) {
      if (typeof src[key] === 'string' && src[key].trim()) out[lang][key] = src[key].trim();
    }
  }
  return out;
};

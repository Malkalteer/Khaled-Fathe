const HttpError = require('../utils/httpError');

/** عميل Gemini مشترك (المساعد الذكي + الترجمة التلقائية). المفتاح يبقى على الخادم. */
let client = null;

/*
 * أسماء النماذج تتغير وتختلف حسب المفتاح والمنطقة. نجرّب بالترتيب:
 * GEMINI_MODEL من .env (إن وُجد) ثم نماذج معروفة، ونتذكر أول نموذج يعمل.
 */
const FALLBACK_MODELS = ['gemini-2.5-flash', 'gemini-flash-latest', 'gemini-3-flash-preview', 'gemini-2.0-flash'];
let workingModel = null;

const candidates = () => {
  const list = [workingModel, process.env.GEMINI_MODEL, ...FALLBACK_MODELS].filter(Boolean);
  return [...new Set(list)];
};

exports.MODEL = () => workingModel || process.env.GEMINI_MODEL || FALLBACK_MODELS[0];

const isModelMissing = (error) => {
  const text = String((error && error.message) || error);
  return (error && (error.status === 404 || error.code === 404)) || /NOT_FOUND|is not found|not supported for generateContent/i.test(text);
};

exports.getClient = async () => {
  if (client) return client;
  if (!process.env.GEMINI_API_KEY) throw new HttpError(503, 'المساعد الذكي غير مفعّل حالياً');
  const { GoogleGenAI } = await import('@google/genai');
  client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return client;
};

/** generateContent مع الانتقال تلقائياً لنموذج آخر إذا كان النموذج غير متاح (404) */
exports.generate = async (request) => {
  const ai = await exports.getClient();
  let lastError;
  for (const model of candidates()) {
    try {
      const response = await ai.models.generateContent({ ...request, model });
      if (workingModel !== model) {
        if (workingModel || model !== process.env.GEMINI_MODEL) console.warn(`Gemini: using model "${model}"`);
        workingModel = model;
      }
      return response;
    } catch (error) {
      lastError = error;
      if (!isModelMissing(error)) throw error;
      console.warn(`Gemini: model "${model}" is not available, trying the next one`);
      if (workingModel === model) workingModel = null;
    }
  }
  throw lastError;
};

// للاختبارات فقط
exports._setClient = (fake) => { client = fake; workingModel = null; };

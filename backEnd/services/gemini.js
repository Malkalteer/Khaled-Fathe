const HttpError = require('../utils/httpError');

/** عميل Gemini مشترك (المساعد الذكي + الترجمة التلقائية). المفتاح يبقى على الخادم. */
let client = null;

/*
 * أسماء النماذج تتغير وتختلف حسب المفتاح والمنطقة. نجرّب بالترتيب:
 * GEMINI_MODEL من .env (إن وُجد) ثم نماذج معروفة، ونتذكر أول نموذج يعمل.
 * حدود الاستخدام المجاني محسوبة لكل نموذج، فإذا رُفض نموذج (429) نجرّب التالي.
 */
const FALLBACK_MODELS = ['gemini-2.5-flash', 'gemini-flash-latest', 'gemini-2.5-flash-lite', 'gemini-flash-lite-latest', 'gemini-3-flash-preview', 'gemini-2.0-flash'];
let workingModel = null;

/** تجاوز حد الاستخدام: retryAfter بالثواني، daily=true إذا انتهى الحد اليومي */
class RateLimitError extends HttpError {
  constructor(retryAfter, daily) {
    super(429, daily
      ? 'انتهى الحد اليومي المجاني لـ Gemini. حاول غداً، أو فعّل الفوترة في Google AI Studio لرفع الحد.'
      : `تم تجاوز حد Gemini المجاني (عدد الطلبات في الدقيقة). حاول بعد ${retryAfter} ثانية.`);
    this.retryAfter = retryAfter;
    this.daily = daily;
  }
}

const candidates = () => [...new Set([workingModel, process.env.GEMINI_MODEL, ...FALLBACK_MODELS].filter(Boolean))];

const errorText = (error) => String((error && error.message) || error);
const isModelMissing = (error) =>
  (error && (error.status === 404 || error.code === 404)) || /"code":\s*404|NOT_FOUND|is not found for API|not supported for generateContent/i.test(errorText(error));
const isRateLimited = (error) =>
  (error && (error.status === 429 || error.code === 429)) || /"code":\s*429|RESOURCE_EXHAUSTED|exceeded your current quota/i.test(errorText(error));
const retryAfterOf = (error) => {
  const text = errorText(error);
  const m = /retry in ([\d.]+)\s*s/i.exec(text) || /"retryDelay":\s*"([\d.]+)s"/i.exec(text);
  return Math.min(120, Math.max(5, Math.ceil(m ? Number(m[1]) : 60)));
};
const isDaily = (error) => /per ?day|PerDay|daily/i.test(errorText(error));

exports.RateLimitError = RateLimitError;
exports.MODEL = () => workingModel || process.env.GEMINI_MODEL || FALLBACK_MODELS[0];

exports.getClient = async () => {
  if (client) return client;
  if (!process.env.GEMINI_API_KEY) throw new HttpError(503, 'المساعد الذكي غير مفعّل حالياً');
  const { GoogleGenAI } = await import('@google/genai');
  client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return client;
};

/** generateContent مع الانتقال لنموذج آخر عند 404 (غير متاح) أو 429 (تجاوز حد هذا النموذج) */
exports.generate = async (request) => {
  const ai = await exports.getClient();
  let lastError;
  const limited = [];
  for (const model of candidates()) {
    try {
      const response = await ai.models.generateContent({ ...request, model });
      if (workingModel !== model) {
        console.warn(`Gemini: using model "${model}"`);
        workingModel = model;
      }
      return response;
    } catch (error) {
      lastError = error;
      if (isRateLimited(error)) {
        limited.push(error);
        console.warn(`Gemini: model "${model}" is rate-limited, trying the next one`);
        continue;
      }
      if (!isModelMissing(error)) throw error;
      console.warn(`Gemini: model "${model}" is not available, trying the next one`);
      if (workingModel === model) workingModel = null;
    }
  }
  if (limited.length) {
    const retry = Math.min(...limited.map(retryAfterOf));
    throw new RateLimitError(retry, limited.every(isDaily));
  }
  throw lastError;
};

// للاختبارات فقط
exports._setClient = (fake) => { client = fake; workingModel = null; };
exports._models = () => candidates();

const HttpError = require('../utils/httpError');

/** عميل Gemini مشترك (المساعد الذكي + الترجمة التلقائية). المفتاح يبقى على الخادم. */
let client = null;

exports.MODEL = () => process.env.GEMINI_MODEL || 'gemini-3-flash-preview';

exports.getClient = async () => {
  if (client) return client;
  if (!process.env.GEMINI_API_KEY) throw new HttpError(503, 'المساعد الذكي غير مفعّل حالياً');
  const { GoogleGenAI } = await import('@google/genai');
  client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return client;
};

// للاختبارات فقط
exports._setClient = (fake) => { client = fake; };

const Promotion = require('../models/Promotion');
const Category = require('../models/Category');
const HttpError = require('../utils/httpError');
const { activePromotions, promoStatus } = require('../services/pricing');

const POPULATE = { path: 'category', select: '_id name' };

const pick = async (body) => {
  const scope = body.scope === 'category' ? 'category' : 'site';
  const percent = Math.round(Number(body.percent));
  if (!(percent >= 1 && percent <= 90)) throw new HttpError(400, 'نسبة الخصم يجب أن تكون من 1% إلى 90%');
  const start = body.start ? new Date(body.start) : null;
  const end = new Date(body.end);
  if (!body.end || Number.isNaN(end.getTime())) throw new HttpError(400, 'حدد متى ينتهي الخصم');
  if (start && Number.isNaN(start.getTime())) throw new HttpError(400, 'تاريخ البداية غير صالح');
  if (start && end <= start) throw new HttpError(400, 'نهاية الخصم يجب أن تكون بعد بدايته');
  let category = null;
  if (scope === 'category') {
    if (!body.category || !(await Category.exists({ _id: body.category }))) throw new HttpError(400, 'اختر الفئة');
    category = body.category;
  }
  return {
    scope,
    category,
    percent,
    start,
    end,
    enabled: body.enabled !== false,
    note: typeof body.note === 'string' ? body.note.trim().slice(0, 120) : '',
  };
};

const withStatus = (promo, now = new Date()) => ({ ...promo, status: promoStatus(promo, now) });

// GET /api/promotions/active — عام: العروض الفعّالة الآن (لشريط العروض وبطاقات الفئات)
exports.active = async (req, res) => {
  const list = await activePromotions();
  res.set('Cache-Control', 'public, max-age=60');
  res.json(list.map((p) => ({ _id: p._id, scope: p.scope, category: p.category, percent: p.percent, end: p.end })));
};

// GET /api/promotions — للمدير: كل العروض
exports.list = async (req, res) => {
  const list = await Promotion.find().populate(POPULATE).sort({ end: -1 }).lean();
  const now = new Date();
  res.json(list.map((p) => withStatus(p, now)));
};

exports.create = async (req, res) => {
  const promo = await Promotion.create(await pick(req.body));
  await promo.populate(POPULATE);
  res.status(201).json(withStatus(promo.toObject()));
};

exports.update = async (req, res) => {
  const promo = await Promotion.findByIdAndUpdate(req.params.id, await pick(req.body), { returnDocument: 'after', runValidators: true }).populate(POPULATE).lean();
  if (!promo) throw new HttpError(404, 'العرض غير موجود');
  res.json(withStatus(promo));
};

exports.remove = async (req, res) => {
  const deleted = await Promotion.findByIdAndDelete(req.params.id);
  if (!deleted) throw new HttpError(404, 'العرض غير موجود');
  res.json({ success: true });
};

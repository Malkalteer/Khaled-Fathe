const Category = require('../models/Category');
const Project = require('../models/Project');
const Promotion = require('../models/Promotion');
const HttpError = require('../utils/httpError');
const { sanitizeI18n, CATEGORY_FIELDS } = require('../services/i18n');

const i18nOf = (body) => (body.i18n !== undefined ? { i18n: sanitizeI18n(body.i18n, CATEGORY_FIELDS) } : {});

exports.getCategories = async (req, res) => {
  const categories = await Category.find().sort({ order: 1, createdAt: -1 }).lean();
  res.json(categories);
};

exports.createCategory = async (req, res) => {
  const { name, image } = req.body;
  // الفئة الجديدة تظهر أولاً
  const first = await Category.findOne().sort({ order: 1 }).select('order').lean();
  const category = await Category.create({ name, image, ...i18nOf(req.body), order: first ? first.order - 1 : 0 });
  res.status(201).json(category);
};

exports.updateCategory = async (req, res) => {
  const { name, image } = req.body;
  const category = await Category.findByIdAndUpdate(req.params.id, { name, image, ...i18nOf(req.body) }, { returnDocument: 'after', runValidators: true });
  if (!category) throw new HttpError(404, 'الفئة غير موجودة');
  res.json(category);
};

// PUT /api/categories/reorder  { ids: [...] } بالترتيب المطلوب
exports.reorderCategories = async (req, res) => {
  const ids = [...new Set(req.body.ids)];
  await Category.bulkWrite(ids.map((id, index) => ({
    updateOne: { filter: { _id: id }, update: { $set: { order: index } } },
  })));
  res.json({ success: true });
};

exports.deleteCategory = async (req, res) => {
  const count = await Project.countDocuments({ $or: [{ category: req.params.id }, { categories: req.params.id }] });
  if (count > 0) {
    throw new HttpError(409, `لا يمكن حذف الفئة لأنها تحتوي على ${count} عمل. انقل الأعمال أو احذفها أولاً.`);
  }
  const deleted = await Category.findByIdAndDelete(req.params.id);
  if (!deleted) throw new HttpError(404, 'الفئة غير موجودة');
  await Promotion.deleteMany({ category: deleted._id });
  res.json({ success: true });
};

const mongoose = require('mongoose');

const CategorySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  image: { type: String, required: true },
  // الترجمات { en: { name }, de: ..., tr: ... }
  i18n: { type: mongoose.Schema.Types.Mixed, default: undefined },
  // ترتيب العرض (الأصغر أولاً) ويُضبط بالسحب من لوحة التحكم
  order: { type: Number, default: 0 },
}, { timestamps: true });

CategorySchema.index({ order: 1, createdAt: -1 });

module.exports = mongoose.model('Category', CategorySchema);

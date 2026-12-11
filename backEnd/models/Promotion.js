const mongoose = require('mongoose');

/**
 * عرض خصم بنسبة مئوية لمدة محددة:
 * - scope = 'site'     → على كل المنتجات المسعّرة
 * - scope = 'category' → على كل منتجات فئة معينة
 */
const PromotionSchema = new mongoose.Schema({
  scope: { type: String, enum: ['site', 'category'], required: true },
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
  percent: { type: Number, required: true, min: 1, max: 90 },
  start: { type: Date, default: null },
  end: { type: Date, required: true, index: true },
  // إيقاف مؤقت دون حذف
  enabled: { type: Boolean, default: true },
  // ملاحظة داخلية للمدير فقط (لا تظهر للزوار)
  note: { type: String, trim: true, maxlength: 120, default: '' },
}, { timestamps: true });

module.exports = mongoose.model('Promotion', PromotionSchema);

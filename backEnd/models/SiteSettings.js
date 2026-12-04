const mongoose = require('mongoose');

// مستند واحد (_id = "site") يحوي كل إعدادات الموقع القابلة للتعديل من لوحة التحكم
const SiteSettingsSchema = new mongoose.Schema({
  _id: { type: String, default: 'site' },
  data: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true, minimize: false });

module.exports = mongoose.model('SiteSettings', SiteSettingsSchema);

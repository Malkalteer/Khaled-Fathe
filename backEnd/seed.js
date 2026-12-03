const bcrypt = require('bcryptjs');
const User = require('./models/User');
const { normalizeEmail } = require('./utils/email');

module.exports = async () => {
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD are required');
  }

  const email = normalizeEmail(process.env.ADMIN_EMAIL);
  const existing = await User.findOne({ email });

  if (existing) {
    if (existing.isAdmin) return;
    // حساب موجود بنفس البريد لكنه عميل عادي:
    // نرقّيه فقط إذا ثبتت ملكية البريد عبر Google (البريد موثّق من Google)
    if (existing.googleId) {
      existing.isAdmin = true;
      existing.refreshTokens = []; // يسجّل الدخول من جديد ليحصل على صلاحيات المدير
      await existing.save();
      console.log(`تمت ترقية الحساب ${email} إلى مدير (مرتبط بحساب Google)`);
    } else {
      console.warn(`تنبيه: البريد ${email} مستخدم في حساب عميل عادي. لجعله مديراً شغّل: npm run admin:grant -- ${process.env.ADMIN_EMAIL}`);
    }
    return;
  }

  const password = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
  await User.create({
    username: 'Administrator',
    email,
    password,
    phone: 'not-provided',
    isAdmin: true
  });
  console.log('تم إنشاء حساب الأدمن الافتراضي بنجاح');
};

/**
 * يجعل حساباً موجوداً مديراً (مثلاً حساب سجّل عبر Google).
 *
 *   npm run admin:grant -- name@gmail.com
 *
 * لإلغاء صلاحية المدير:  npm run admin:grant -- name@gmail.com --revoke
 */
require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const User = require('../models/User');
const { normalizeEmail } = require('../utils/email');

(async () => {
  const input = process.argv[2];
  const revoke = process.argv.includes('--revoke');
  if (!input || !/^\S+@\S+\.\S+$/.test(input)) throw new Error('اكتب البريد بعد الأمر، مثال: npm run admin:grant -- name@gmail.com');

  await mongoose.connect(process.env.MONGO_URI);
  const user = await User.findOne({ email: normalizeEmail(input) });
  if (!user) throw new Error(`لا يوجد حساب بالبريد ${input}. سجّل الدخول به مرة في الموقع (أو عبر Google) ثم أعد الأمر.`);

  if (revoke) {
    if ((await User.countDocuments({ isAdmin: true })) <= 1 && user.isAdmin) throw new Error('لا يمكن إلغاء آخر مدير في الموقع');
    user.isAdmin = false;
  } else {
    user.isAdmin = true;
  }
  user.refreshTokens = []; // تسجيل خروج من كل الأجهزة حتى تُطبق الصلاحية الجديدة
  await user.save();
  console.log(revoke ? `✓ أُلغيت صلاحية المدير من ${input}` : `✓ أصبح ${input} مديراً`);
  console.log('سجّل الخروج ثم الدخول مرة أخرى في الموقع.');
  await mongoose.disconnect();
})().catch(async (error) => {
  console.error('خطأ:', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});

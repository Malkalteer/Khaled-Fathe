/**
 * حساب سعر المنتج الحالي مع الخصم.
 * يُحسب عند كل طلب، لذلك عندما تنتهي مدة الخصم يعود السعر الأصلي تلقائياً دون أي مهمة مجدولة.
 */
const statusOf = (p, now = new Date()) => {
  const price = Number(p.price) || 0;
  const sale = Number(p.salePrice);
  if (!(sale > 0) || !(price > 0) || sale >= price || !p.saleEnd) return 'none';
  if (p.saleStart && new Date(p.saleStart) > now) return 'scheduled';
  if (new Date(p.saleEnd) <= now) return 'expired';
  return 'active';
};

exports.saleStatus = statusOf;

exports.pricingOf = (p, now = new Date()) => {
  const status = statusOf(p, now);
  const price = Number(p.price) || 0;
  const onSale = status === 'active';
  return {
    saleStatus: status,
    onSale,
    finalPrice: onSale ? Number(p.salePrice) : price,
    discountPercent: onSale ? Math.round((1 - Number(p.salePrice) / price) * 100) : 0,
  };
};

/** للزوار: لا نكشف تفاصيل خصم غير فعّال (مجدول أو منتهٍ) */
exports.publicPricing = (p, now = new Date()) => {
  const info = exports.pricingOf(p, now);
  const out = { ...p, ...info };
  if (!info.onSale) {
    delete out.salePrice;
    delete out.saleStart;
    delete out.saleEnd;
  }
  delete out.saleStatus;
  return out;
};

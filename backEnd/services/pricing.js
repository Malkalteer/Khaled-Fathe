/**
 * حساب سعر المنتج الحالي مع الخصم.
 * يُحسب عند كل طلب، لذلك عندما تنتهي مدة الخصم يعود السعر الأصلي تلقائياً دون أي مهمة مجدولة.
 *
 * مصادر الخصم: خصم المنتج نفسه، وعروض الفئات، وعرض الموقع كله.
 * إذا انطبق أكثر من خصم يأخذ الزبون الأفضل له (السعر الأقل) — الخصومات لا تُجمع فوق بعضها.
 */
const Promotion = require('../models/Promotion');

const statusOf = (p, now = new Date()) => {
  const price = Number(p.price) || 0;
  const sale = Number(p.salePrice);
  if (!(sale > 0) || !(price > 0) || sale >= price || !p.saleEnd) return 'none';
  if (p.saleStart && new Date(p.saleStart) > now) return 'scheduled';
  if (new Date(p.saleEnd) <= now) return 'expired';
  return 'active';
};

exports.saleStatus = statusOf;

/** حالة عرض: active | scheduled | expired | paused */
exports.promoStatus = (promo, now = new Date()) => {
  if (!promo.enabled) return 'paused';
  if (new Date(promo.end) <= now) return 'expired';
  if (promo.start && new Date(promo.start) > now) return 'scheduled';
  return 'active';
};

/** العروض الفعّالة الآن (استعلام واحد لكل طلب) */
exports.activePromotions = (now = new Date()) =>
  Promotion.find({
    enabled: true,
    end: { $gt: now },
    $or: [{ start: null }, { start: { $lte: now } }],
  }).lean();

const idOf = (c) => String((c && c._id) || c);
const categoryIdsOf = (p) => {
  const list = Array.isArray(p.categories) && p.categories.length ? p.categories : [p.category];
  return new Set(list.filter(Boolean).map(idOf));
};

/** السعر بعد نسبة الخصم: الأسعار الصحيحة تبقى صحيحة، والعشرية بخانتين */
const applyPercent = (price, percent) => {
  const v = price * (1 - percent / 100);
  return Number.isInteger(price) ? Math.round(v) : Math.round(v * 100) / 100;
};

/** العروض التي تنطبق على المنتج (الموقع كله أو إحدى فئاته) */
exports.promotionsFor = (p, promotions = []) => {
  const cats = categoryIdsOf(p);
  return promotions.filter((x) => x.scope === 'site' || (x.scope === 'category' && x.category && cats.has(idOf(x.category))));
};

/** أفضل خصم فعّال للمنتج: { salePrice, saleEnd, source } أو null */
const bestDeal = (p, promotions, now) => {
  const price = Number(p.price) || 0;
  if (!(price > 0)) return null;
  const deals = [];
  if (statusOf(p, now) === 'active') deals.push({ salePrice: Number(p.salePrice), saleEnd: new Date(p.saleEnd), source: 'product' });
  for (const promo of exports.promotionsFor(p, promotions)) {
    const salePrice = applyPercent(price, promo.percent);
    if (salePrice > 0 && salePrice < price) deals.push({ salePrice, saleEnd: new Date(promo.end), source: promo.scope });
  }
  // الأقل سعراً، وعند التساوي الأطول مدة
  deals.sort((a, b) => a.salePrice - b.salePrice || b.saleEnd - a.saleEnd);
  return deals[0] || null;
};

exports.pricingOf = (p, now = new Date(), promotions = []) => {
  const status = statusOf(p, now);
  const price = Number(p.price) || 0;
  const deal = bestDeal(p, promotions, now);
  return {
    saleStatus: status,
    onSale: Boolean(deal),
    finalPrice: deal ? deal.salePrice : price,
    discountPercent: deal ? Math.round((1 - deal.salePrice / price) * 100) : 0,
    // مصدر الخصم المطبّق: product | category | site
    ...(deal ? { saleSource: deal.source, effectiveSaleEnd: deal.saleEnd } : {}),
  };
};

/** للزوار: السعر المطبّق فقط، دون كشف تفاصيل خصم غير فعّال (مجدول أو منتهٍ) */
exports.publicPricing = (p, now = new Date(), promotions = []) => {
  const info = exports.pricingOf(p, now, promotions);
  const out = { ...p, ...info };
  if (info.onSale) {
    out.salePrice = info.finalPrice;
    out.saleEnd = info.effectiveSaleEnd;
    if (info.saleSource !== 'product') delete out.saleStart;
  } else {
    delete out.salePrice;
    delete out.saleStart;
    delete out.saleEnd;
  }
  delete out.saleStatus;
  delete out.effectiveSaleEnd;
  return out;
};

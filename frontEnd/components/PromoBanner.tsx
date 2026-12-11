import React from 'react';
import { Percent } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { formatRemaining, useNow } from '../lib/price';
import { categoryPromotion, sitePromotion, useActivePromotions } from '../lib/promotions';

/** شريط العرض: عرض الموقع كله، أو عرض الفئة الحالية إن كان أكبر */
const PromoBanner: React.FC<{ categoryId?: string; className?: string }> = ({ categoryId, className = '' }) => {
  const promos = useActivePromotions();
  const { t } = useI18n();
  const now = useNow(60000, promos.length > 0);
  const site = sitePromotion(promos);
  const cat = categoryId && categoryId !== 'all' ? categoryPromotion(promos, categoryId) : undefined;
  const promo = cat && (!site || cat.percent > site.percent) ? cat : site;
  if (!promo) return null;
  const remaining = new Date(promo.end).getTime() - now;
  if (remaining <= 0) return null;
  return (
    <div className={`flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-2xl bg-gradient-to-l from-red-600 to-rose-500 px-4 py-3 text-center text-white shadow-lg ${className}`} role="status">
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20"><Percent size={18} /></span>
      <strong className="text-base md:text-lg">{t(promo === cat ? 'promo.category' : 'promo.site', { n: promo.percent })}</strong>
      <span className="text-sm text-white/90">{t('price.endsIn', { time: formatRemaining(remaining) })}</span>
    </div>
  );
};

export default PromoBanner;

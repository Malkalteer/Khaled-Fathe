import React from 'react';
import { Timer } from 'lucide-react';
import { formatPrice } from '../lib/format';
import { PriceSource, formatRemaining, priceInfo, splitRemaining, useNow } from '../lib/price';
import { useI18n } from '../lib/i18n';

/** السعر مع الخصم: السعر القديم مشطوب وتحته السعر الجديد */
export const PriceTag: React.FC<{ product: PriceSource; size?: 'sm' | 'lg'; quantity?: number }> = ({ product, size = 'sm', quantity = 1 }) => {
  const live = Boolean(product.onSale && product.saleEnd);
  const now = useNow(size === 'lg' ? 1000 : 60000, live);
  const info = priceInfo(product, now);
  const big = size === 'lg';
  const { t } = useI18n();

  if (!(info.price > 0)) {
    return <div className={big ? 'text-2xl font-bold text-gray-700 dark:text-gray-200' : 'text-base font-bold text-gray-500 dark:text-gray-400'}>{t('price.onRequest')}</div>;
  }

  if (!info.onSale) {
    return <div className={big ? 'text-4xl font-black text-gray-900 dark:text-white' : 'text-xl font-black text-gray-900 dark:text-white'}>{formatPrice(info.price * quantity)}</div>;
  }

  return (
    <div>
      <div className="flex items-center gap-2">
        <del className={`text-gray-400 decoration-red-500 decoration-2 ${big ? 'text-xl' : 'text-sm'}`} aria-label={t('price.before')}>{formatPrice(info.price * quantity)}</del>
        <span className={`rounded-md bg-red-600 font-bold text-white ${big ? 'px-2 py-0.5 text-sm' : 'px-1.5 py-0.5 text-[11px]'}`} dir="ltr">-{info.percent}%</span>
      </div>
      <div className={`font-black text-red-600 dark:text-red-400 ${big ? 'text-4xl' : 'text-xl'}`} aria-label={t('price.after')}>{formatPrice(info.final * quantity)}</div>
      {!big && (
        <div className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-amber-600 dark:text-amber-400">
          <Timer size={12} /> {t('price.endsIn', { time: formatRemaining(info.remainingMs) })}
        </div>
      )}
    </div>
  );
};

/** عداد تنازلي كبير لصفحة المنتج */
export const SaleCountdown: React.FC<{ product: PriceSource }> = ({ product }) => {
  const now = useNow(1000, Boolean(product.onSale && product.saleEnd));
  const info = priceInfo(product, now);
  const { t, locale } = useI18n();
  if (!info.onSale) return null;
  const { d, h, m, s } = splitRemaining(info.remainingMs);
  const box = (value: number, label: string) => (
    <div className="flex min-w-[52px] flex-col items-center rounded-lg bg-white px-2 py-1.5 shadow-sm dark:bg-gray-800">
      <span className="text-lg font-black tabular-nums text-gray-900 dark:text-white">{String(value).padStart(2, '0')}</span>
      <span className="text-[10px] text-gray-500">{label}</span>
    </div>
  );
  return (
    <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 dark:border-red-900 dark:bg-red-950/30">
      <div className="mb-2 flex items-center gap-1.5 text-sm font-bold text-red-700 dark:text-red-300">
        <Timer size={16} /> {t('price.offerEndsIn')}
      </div>
      <div className="flex gap-2" role="timer" aria-label={t('price.endsIn', { time: formatRemaining(info.remainingMs) })}>
        {box(d, t('time.day'))}{box(h, t('time.hour'))}{box(m, t('time.minute'))}{box(s, t('time.second'))}
      </div>
      <p className="mt-2 text-xs text-gray-500">
        {t('price.until')} {new Date(info.endsAt).toLocaleString(locale, { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })}
      </p>
    </div>
  );
};

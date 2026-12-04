import { useEffect, useState } from 'react';

export interface PriceSource {
  price?: number;
  salePrice?: number | null;
  saleEnd?: string | null;
  onSale?: boolean;
}

/** السعر الحالي: يعيد التحقق من انتهاء الخصم بساعة المتصفح (لو بقيت الصفحة مفتوحة) */
export const priceInfo = (p: PriceSource, now = Date.now()) => {
  const price = Number(p.price) || 0;
  const sale = Number(p.salePrice) || 0;
  const end = p.saleEnd ? new Date(p.saleEnd).getTime() : 0;
  const onSale = Boolean(p.onSale ?? true) && sale > 0 && sale < price && end > now;
  return {
    price,
    onSale,
    final: onSale ? sale : price,
    percent: onSale ? Math.round((1 - sale / price) * 100) : 0,
    endsAt: onSale ? end : 0,
    remainingMs: onSale ? end - now : 0,
  };
};

/** ساعة تتحدث كل interval (للعداد التنازلي) */
export const useNow = (intervalMs = 1000, enabled = true) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!enabled) return;
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs, enabled]);
  return now;
};

const plural = (n: number, one: string, two: string, few: string, many: string) =>
  n === 1 ? one : n === 2 ? two : n >= 3 && n <= 10 ? `${n} ${few}` : `${n} ${many}`;

/** «ينتهي خلال يومين و5 ساعات» */
export const formatRemaining = (ms: number) => {
  if (ms <= 0) return 'انتهى';
  const m = Math.floor(ms / 60000);
  const d = Math.floor(m / 1440);
  const h = Math.floor((m % 1440) / 60);
  const min = m % 60;
  if (d > 0) return [plural(d, 'يوم', 'يومين', 'أيام', 'يوماً'), h ? plural(h, 'ساعة', 'ساعتين', 'ساعات', 'ساعة') : ''].filter(Boolean).join(' و');
  if (h > 0) return [plural(h, 'ساعة', 'ساعتين', 'ساعات', 'ساعة'), min ? plural(min, 'دقيقة', 'دقيقتين', 'دقائق', 'دقيقة') : ''].filter(Boolean).join(' و');
  return min > 0 ? plural(min, 'دقيقة', 'دقيقتين', 'دقائق', 'دقيقة') : 'أقل من دقيقة';
};

/** للعداد الكبير: [أيام، ساعات، دقائق، ثوانٍ] */
export const splitRemaining = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
};

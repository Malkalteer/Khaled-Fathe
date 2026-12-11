import { useEffect, useState } from 'react';
import { getLang, Lang } from './i18n';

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

type Units = { d: (n: number) => string; h: (n: number) => string; m: (n: number) => string; join: string; lessMin: string; over: string };
const UNITS: Record<Lang, Units> = {
  ar: {
    d: (n) => plural(n, 'يوم', 'يومين', 'أيام', 'يوماً'), h: (n) => plural(n, 'ساعة', 'ساعتين', 'ساعات', 'ساعة'),
    m: (n) => plural(n, 'دقيقة', 'دقيقتين', 'دقائق', 'دقيقة'), join: ' و', lessMin: 'أقل من دقيقة', over: 'انتهى',
  },
  en: { d: (n) => `${n} ${n === 1 ? 'day' : 'days'}`, h: (n) => `${n} ${n === 1 ? 'hour' : 'hours'}`, m: (n) => `${n} min`, join: ' ', lessMin: 'less than a minute', over: 'ended' },
  de: { d: (n) => `${n} ${n === 1 ? 'Tag' : 'Tagen'}`, h: (n) => `${n} Std.`, m: (n) => `${n} Min.`, join: ' ', lessMin: 'weniger als einer Minute', over: 'beendet' },
  pt: { d: (n) => `${n} ${n === 1 ? 'dia' : 'dias'}`, h: (n) => `${n} ${n === 1 ? 'hora' : 'horas'}`, m: (n) => `${n} min`, join: ' ', lessMin: 'menos de um minuto', over: 'encerrada' },
  tr: { d: (n) => `${n} gün`, h: (n) => `${n} saat`, m: (n) => `${n} dakika`, join: ' ', lessMin: '1 dakikadan az', over: 'sona erdi' },
};

/** «ينتهي خلال يومين و5 ساعات» / «2 days 5 hours» ... حسب لغة الموقع */
export const formatRemaining = (ms: number) => {
  const u = UNITS[getLang()] || UNITS.ar;
  if (ms <= 0) return u.over;
  const total = Math.floor(ms / 60000);
  const d = Math.floor(total / 1440);
  const h = Math.floor((total % 1440) / 60);
  const min = total % 60;
  if (d > 0) return [u.d(d), h ? u.h(h) : ''].filter(Boolean).join(u.join);
  if (h > 0) return [u.h(h), min ? u.m(min) : ''].filter(Boolean).join(u.join);
  return min > 0 ? u.m(min) : u.lessMin;
};

/** للعداد الكبير: [أيام، ساعات، دقائق، ثوانٍ] */
export const splitRemaining = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
};

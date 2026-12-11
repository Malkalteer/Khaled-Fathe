import { useEffect, useState } from 'react';
import { api, Promotion } from '../services/api';

let cache: Promise<Promotion[]> | null = null;

/** العروض الفعّالة الآن (طلب واحد مشترك لكل الصفحة) */
export const useActivePromotions = () => {
  const [list, setList] = useState<Promotion[]>([]);
  useEffect(() => {
    let cancelled = false;
    if (!cache) cache = api.getActivePromotions().catch(() => { cache = null; return []; });
    cache.then((l) => !cancelled && setList(l.filter((p) => new Date(p.end).getTime() > Date.now())));
    return () => {
      cancelled = true;
    };
  }, []);
  return list;
};

const idOf = (c: Promotion['category']) => (c && typeof c === 'object' ? c._id : c || '');

/** أكبر عرض على الموقع كله */
export const sitePromotion = (list: Promotion[]) =>
  list.filter((p) => p.scope === 'site').sort((a, b) => b.percent - a.percent)[0];

/** أكبر عرض على فئة معينة (بدون عرض الموقع) */
export const categoryPromotion = (list: Promotion[], categoryId: string) =>
  list.filter((p) => p.scope === 'category' && idOf(p.category) === categoryId).sort((a, b) => b.percent - a.percent)[0];

/** النسبة الأكبر التي تنطبق على فئة (عرضها أو عرض الموقع) */
export const bestPercentFor = (list: Promotion[], categoryId: string) =>
  Math.max(0, sitePromotion(list)?.percent || 0, categoryPromotion(list, categoryId)?.percent || 0);

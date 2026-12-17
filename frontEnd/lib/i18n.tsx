import React, { createContext, useCallback, useContext, useEffect, useMemo } from 'react';
import { DICTS, Dict } from '../locales';
import { SITE_URL } from './config';

export type Lang = 'ar' | 'en' | 'de' | 'tr' | 'pt';

export const LANGS: { code: Lang; name: string; short: string; dir: 'rtl' | 'ltr'; locale: string }[] = [
  { code: 'ar', name: 'العربية', short: 'AR', dir: 'rtl', locale: 'ar-EG' },
  { code: 'en', name: 'English', short: 'EN', dir: 'ltr', locale: 'en-US' },
  { code: 'de', name: 'Deutsch', short: 'DE', dir: 'ltr', locale: 'de-DE' },
  { code: 'tr', name: 'Türkçe', short: 'TR', dir: 'ltr', locale: 'tr-TR' },
  { code: 'pt', name: 'Português', short: 'PT', dir: 'ltr', locale: 'pt-BR' },
];
export const DEFAULT_LANG: Lang = 'ar';
const PREFIXED = LANGS.filter((l) => l.code !== DEFAULT_LANG).map((l) => l.code);
const STORAGE_KEY = 'lang';

/** اللغة من أول جزء في الرابط: /en/... /de/... /tr/... والعربية بدون بادئة */
export const langFromPath = (pathname = window.location.pathname): Lang => {
  const seg = pathname.split('/')[1] as Lang;
  return PREFIXED.includes(seg) ? seg : DEFAULT_LANG;
};
export const basenameFor = (lang: Lang) => (lang === DEFAULT_LANG ? '' : `/${lang}`);
export const langInfo = (lang: Lang) => LANGS.find((l) => l.code === lang) || LANGS[0];

/** الرابط نفسه بلغة أخرى */
export const pathInLang = (target: Lang, pathname = window.location.pathname) => {
  const current = langFromPath(pathname);
  const rest = current === DEFAULT_LANG ? pathname : pathname.slice(current.length + 1) || '/';
  return `${basenameFor(target)}${rest === '/' && target !== DEFAULT_LANG ? '' : rest}` || '/';
};

const readSaved = (): Lang | null => {
  try {
    const v = localStorage.getItem(STORAGE_KEY) as Lang | null;
    return v && LANGS.some((l) => l.code === v) ? v : null;
  } catch {
    return null;
  }
};

/**
 * عند فتح الموقع بدون بادئة لغة: نحوّل الزائر للغته المحفوظة، أو للغة جواله إن كانت مدعومة.
 * يعيد true إذا تم التحويل (حتى لا نرسم الصفحة مرتين).
 */
export const redirectToPreferredLanguage = (): boolean => {
  const { pathname, search, hash } = window.location;
  // لوحة التحكم بالعربية دائماً: /en/admin → /admin
  if (/^\/(en|de|tr|pt)\/admin(\/|$)/.test(pathname)) {
    window.location.replace(pathname.slice(3) + search + hash);
    return true;
  }
  if (langFromPath(pathname) !== DEFAULT_LANG) return false;
  if (pathname.startsWith('/admin')) return false;
  // محركات البحث (Googlebot يتصفح بالإنجليزية): لا نحوّلها أبداً، وإلا اعتبرت الصفحة الرئيسية تحويلاً إلى /en
  if (/bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegram|preview|lighthouse/i.test(navigator.userAgent)) return false;
  const saved = readSaved();
  let target: Lang | null = saved;
  if (!target) {
    const nav = (navigator.languages || [navigator.language]).map((l) => l.slice(0, 2).toLowerCase());
    const firstKnown = nav.find((l) => LANGS.some((x) => x.code === l)) as Lang | undefined;
    target = firstKnown || DEFAULT_LANG;
  }
  if (target === DEFAULT_LANG) return false;
  window.location.replace(pathInLang(target, pathname) + search + hash);
  return true;
};

/** الرابط الكامل لصفحة بلغة معيّنة (للـ canonical و hreflang وروابط المنتجات) */
export const siteUrl = (path: string, lang: Lang = currentLang) => {
  const p = path === '/' ? '' : path;
  return `${SITE_URL}${basenameFor(lang)}${p}` || `${SITE_URL}/`;
};

export const switchLanguage = (target: Lang) => {
  try {
    localStorage.setItem(STORAGE_KEY, target);
  } catch {
    /* ignore */
  }
  const { pathname, search, hash } = window.location;
  window.location.assign(pathInLang(target, pathname) + search + hash);
};

/* ===== الترجمة ===== */
// اللغة الحالية على مستوى الوحدة (للأماكن خارج React مثل رسائل الخادم)
let currentLang: Lang = langFromPath();
export const getLang = () => currentLang;

const lookup = (dict: Dict, key: string): string | undefined => {
  let node: unknown = dict;
  for (const part of key.split('.')) {
    if (node && typeof node === 'object' && part in (node as Record<string, unknown>)) node = (node as Record<string, unknown>)[part];
    else return undefined;
  }
  return typeof node === 'string' ? node : undefined;
};

export const translate = (lang: Lang, key: string, vars?: Record<string, string | number>) => {
  let s = lookup(DICTS[lang], key) ?? lookup(DICTS[DEFAULT_LANG], key) ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
};
export const t = (key: string, vars?: Record<string, string | number>) => translate(currentLang, key, vars);

/** ترجمة رسائل الخادم (مكتوبة بالعربية) إن وُجدت لها ترجمة */
export const translateServerMessage = (message: string) => {
  if (currentLang === DEFAULT_LANG || !message) return message;
  const table = DICTS[currentLang].server as Record<string, string> | undefined;
  return (table && table[message]) || message;
};

/* ===== محتوى المدير المترجم ===== */
export type I18nMap = Partial<Record<Exclude<Lang, 'ar'>, Record<string, unknown>>>;
type WithI18n = { i18n?: I18nMap | null };
/** يأخذ الحقل باللغة الحالية، وإن لم يُترجم يعود للعربية */
export const localized = <T extends object, K extends keyof T & string>(obj: (T & WithI18n) | null | undefined, field: K, lang: Lang = currentLang): T[K] => {
  if (!obj) return undefined as T[K];
  if (lang !== DEFAULT_LANG) {
    const v = obj.i18n?.[lang as Exclude<Lang, 'ar'>]?.[field];
    if (Array.isArray(v) ? v.length > 0 : typeof v === 'string' ? v.trim() !== '' : v != null) return v as T[K];
  }
  return obj[field];
};

interface Ctx {
  lang: Lang;
  dir: 'rtl' | 'ltr';
  locale: string;
  t: typeof t;
  tl: typeof localized;
  setLang: (l: Lang) => void;
}
const I18nContext = createContext<Ctx | null>(null);

export const I18nProvider: React.FC<{ lang: Lang; children: React.ReactNode }> = ({ lang, children }) => {
  currentLang = lang;
  const info = langInfo(lang);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = info.dir;
  }, [lang, info.dir]);
  const tt = useCallback((key: string, vars?: Record<string, string | number>) => translate(lang, key, vars), [lang]);
  const value = useMemo<Ctx>(() => ({ lang, dir: info.dir, locale: info.locale, t: tt, tl: localized, setLang: switchLanguage }), [lang, info, tt]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export const useI18n = () => {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
};

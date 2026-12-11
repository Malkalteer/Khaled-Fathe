import React, { useState } from 'react';
import { Languages, Loader2, Sparkles } from 'lucide-react';
import { api, TransLang } from '../../services/api';
import { useToast } from '../ui/Toast';

export const TRANS_LANGS: { code: TransLang; label: string; flag: string }[] = [
  { code: 'en', label: 'English', flag: 'EN' },
  { code: 'de', label: 'Deutsch', flag: 'DE' },
  { code: 'tr', label: 'Türkçe', flag: 'TR' },
  { code: 'pt', label: 'Português', flag: 'PT' },
];

export interface TransField {
  /** مفتاح مسطح مثل title أو hero.slides.0.title */
  key: string;
  label: string;
  max?: number;
  multiline?: boolean;
  /** قائمة: كل سطر عنصر (مثل المواصفات) */
  list?: boolean;
}

/** قيم النماذج: لكل لغة خريطة مسطحة من النصوص (القوائم كأسطر) */
export type TransValues = Record<TransLang, Record<string, string>>;
export const emptyTrans = (): TransValues => ({ en: {}, de: {}, tr: {}, pt: {} });

const getPath = (obj: unknown, path: string): unknown =>
  path.split('.').reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined), obj);
const setPath = (obj: Record<string, unknown>, path: string, value: unknown) => {
  const parts = path.split('.');
  let cur: Record<string, unknown> = obj;
  parts.forEach((k, i) => {
    if (i === parts.length - 1) {
      cur[k] = value;
      return;
    }
    if (cur[k] == null) cur[k] = /^\d+$/.test(parts[i + 1]) ? [] : {};
    cur = cur[k] as Record<string, unknown>;
  });
};

/** من الشكل المخزّن { en: { title, details: [...] } } إلى قيم النموذج */
export const transFromStored = (i18n: unknown, fields: TransField[]): TransValues => {
  const out = emptyTrans();
  for (const { code } of TRANS_LANGS) {
    const src = (i18n as Record<string, unknown> | undefined)?.[code];
    for (const f of fields) {
      const v = getPath(src, f.key);
      if (Array.isArray(v)) out[code][f.key] = v.join('\n');
      else if (typeof v === 'string') out[code][f.key] = v;
    }
  }
  return out;
};

/** من قيم النموذج إلى الشكل الذي يحفظه الخادم */
export const transToStored = (values: TransValues, fields: TransField[]) => {
  const out: Record<string, Record<string, unknown>> = {};
  for (const { code } of TRANS_LANGS) {
    const obj: Record<string, unknown> = {};
    for (const f of fields) {
      const v = (values[code][f.key] || '').trim();
      if (!v) continue;
      setPath(obj, f.key, f.list ? v.split('\n').map((l) => l.trim()) : v);
    }
    if (Object.keys(obj).length) out[code] = obj;
  }
  return out;
};

type Status = 'full' | 'partial' | 'none';
const statusOf = (values: Record<string, string>, source: Record<string, string>): Status => {
  const keys = Object.keys(source).filter((k) => source[k]?.trim());
  if (!keys.length) return 'full';
  const done = keys.filter((k) => values[k]?.trim()).length;
  return done === keys.length ? 'full' : done === 0 ? 'none' : 'partial';
};
const DOT: Record<Status, string> = { full: 'bg-emerald-500', partial: 'bg-amber-500', none: 'bg-gray-300 dark:bg-gray-600' };

interface Props {
  fields: TransField[];
  /** النص العربي لكل حقل (القوائم كأسطر) */
  source: Record<string, string>;
  value: TransValues;
  onChange: (next: TransValues) => void;
  title?: string;
}

/**
 * صندوق «الترجمات»: تبويب لكل لغة + زر ترجمة تلقائية للحقول الفارغة.
 * ما يُترك فارغاً يظهر للزائر بالعربية.
 */
const Translations: React.FC<Props> = ({ fields, source, value, onChange, title = 'الترجمات' }) => {
  const [tab, setTab] = useState<TransLang>('en');
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const setField = (lang: TransLang, key: string, text: string) => onChange({ ...value, [lang]: { ...value[lang], [key]: text } });

  const autoTranslate = async () => {
    // نترجم فقط الحقول العربية غير الفارغة التي ليس لها ترجمة في لغة واحدة على الأقل
    const langs = TRANS_LANGS.map((l) => l.code).filter((l) => fields.some((f) => source[f.key]?.trim() && !value[l][f.key]?.trim()));
    if (!langs.length) return toast.info('كل الحقول مترجمة. امسح أي حقل لإعادة ترجمته تلقائياً.');
    const texts = Object.fromEntries(fields.filter((f) => source[f.key]?.trim()).map((f) => [f.key, source[f.key].trim()]));
    setBusy(true);
    try {
      const result = await api.admin.translate(texts, langs);
      const next: TransValues = { en: { ...value.en }, de: { ...value.de }, tr: { ...value.tr }, pt: { ...value.pt } };
      let count = 0;
      for (const lang of langs) {
        for (const [k, v] of Object.entries(result[lang] || {})) {
          if (!next[lang][k]?.trim()) {
            next[lang][k] = v;
            count++;
          }
        }
      }
      onChange(next);
      toast.success(count ? `تمت ترجمة ${count} حقل — راجعها ثم اضغط حفظ` : 'لم يتم إرجاع ترجمات');
    } catch (error) {
      toast.error(error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-xl border border-gray-200 dark:border-gray-700">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-4 py-3 dark:border-gray-800">
        <div className="flex items-center gap-2 font-semibold">
          <Languages size={18} className="text-primary-600" /> {title}
          <span className="text-xs font-normal text-gray-400">(الحقل الفارغ يظهر بالعربية)</span>
        </div>
        <button type="button" onClick={autoTranslate} disabled={busy} className="btn-secondary !py-1.5 text-sm">
          {busy ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} className="text-amber-500" />} ترجمة تلقائية
        </button>
      </div>
      <div className="flex gap-1 px-3 pt-3" role="tablist">
        {TRANS_LANGS.map((l) => {
          const st = statusOf(value[l.code], source);
          return (
            <button
              key={l.code}
              type="button"
              role="tab"
              aria-selected={tab === l.code}
              onClick={() => setTab(l.code)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition ${tab === l.code ? 'bg-primary-600 text-white' : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800'}`}
            >
              <span className={`h-2 w-2 rounded-full ${DOT[st]}`} /> {l.label}
            </button>
          );
        })}
      </div>
      <div className="space-y-3 p-4" dir="ltr" lang={tab}>
        {fields.map((f) => {
          const id = `tr-${tab}-${f.key}`;
          const common = {
            id,
            className: `field ${f.multiline || f.list ? 'min-h-[90px]' : ''}`,
            value: value[tab][f.key] || '',
            maxLength: f.list ? undefined : f.max,
            placeholder: source[f.key] || '',
            onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setField(tab, f.key, e.target.value),
          };
          return (
            <div key={f.key}>
              <label className="field-label text-start" dir="rtl" htmlFor={id}>{f.label}{f.list && <span className="text-xs font-normal text-gray-400"> (كل سطر عنصر)</span>}</label>
              {f.multiline || f.list ? <textarea {...common} /> : <input {...common} />}
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default Translations;

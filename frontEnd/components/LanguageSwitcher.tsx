import React, { useEffect, useRef, useState } from 'react';
import { Check, Globe } from 'lucide-react';
import { LANGS, useI18n } from '../lib/i18n';

/** زر اختيار اللغة: العربية / English / Deutsch / Türkçe / Português */
const LanguageSwitcher: React.FC<{ compact?: boolean; className?: string }> = ({ compact = false, className = '' }) => {
  const { lang, setLang, t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [open]);

  const current = LANGS.find((l) => l.code === lang)!;
  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t('lang.choose')}
        className="flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-2.5 py-2 text-sm font-semibold text-gray-700 transition hover:border-primary-400 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
      >
        <Globe size={17} />
        {!compact && <span className="hidden sm:inline">{current.name}</span>}
        <span className={compact ? '' : 'sm:hidden'}>{current.short}</span>
      </button>
      {open && (
        <ul role="listbox" aria-label={t('lang.choose')} className="absolute end-0 top-full z-50 mt-2 w-44 overflow-hidden rounded-xl border border-gray-200 bg-white py-1 shadow-xl dark:border-gray-700 dark:bg-gray-900">
          {LANGS.map((l) => (
            <li key={l.code}>
              <button
                type="button"
                role="option"
                aria-selected={l.code === lang}
                lang={l.code}
                dir={l.dir}
                onClick={() => { setOpen(false); if (l.code !== lang) setLang(l.code); }}
                className={`flex w-full items-center justify-between gap-2 px-4 py-2.5 text-sm transition hover:bg-gray-50 dark:hover:bg-gray-800 ${l.code === lang ? 'font-bold text-primary-600' : 'text-gray-700 dark:text-gray-200'}`}
              >
                <span>{l.name}</span>
                <span className="flex items-center gap-1.5 text-xs text-gray-400">{l.code === lang && <Check size={14} className="text-primary-600" />}{l.short}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default LanguageSwitcher;

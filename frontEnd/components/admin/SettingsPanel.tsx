import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Globe, Languages, Sparkles, ImageOff, Loader2, MessageCircle, Phone, Plus, RotateCcw, Save, Search, Share2, Store, Trash2, LayoutTemplate, PanelBottom } from 'lucide-react';
import { api } from '../../services/api';
import { DEFAULT_SETTINGS, HeroSlide, SiteSettings } from '../../lib/siteSettings';
import { useSettingsActions } from '../../context/SettingsContext';
import { useConfirm } from '../ui/Dialog';
import { useToast } from '../ui/Toast';
import { PageHeader, SingleImageUpload, Skeleton } from './ui';
import Translations, { TransField, TransValues, TRANS_LANGS, emptyTrans, transFromStored, transToStored } from './Translations';
import type { TranslationStatus } from '../../services/api';

/** حقول الترجمة حسب عدد الشرائح الحالي */
const transFields = (slides: number): TransField[] => [
  { key: 'contact.address', label: 'العنوان', max: 200 },
  { key: 'contact.workingHours', label: 'أوقات العمل', max: 200 },
  ...Array.from({ length: slides }).flatMap((_, i): TransField[] => [
    { key: `hero.slides.${i}.title`, label: `الشريحة ${i + 1}: العنوان`, max: 120 },
    { key: `hero.slides.${i}.subtitle`, label: `الشريحة ${i + 1}: العنوان الفرعي`, max: 120 },
    { key: `hero.slides.${i}.description`, label: `الشريحة ${i + 1}: الوصف`, max: 300, multiline: true },
    { key: `hero.slides.${i}.badge`, label: `الشريحة ${i + 1}: الشارة`, max: 120 },
    { key: `hero.slides.${i}.button1`, label: `الشريحة ${i + 1}: الزر الأول`, max: 120 },
    { key: `hero.slides.${i}.button2`, label: `الشريحة ${i + 1}: الزر الثاني`, max: 120 },
  ]),
  { key: 'store.title', label: 'عنوان قسم المتجر', max: 120 },
  { key: 'store.bestSellersTitle', label: 'عنوان «الأكثر مبيعاً»', max: 120 },
  { key: 'store.separatorText', label: 'الجملة الفاصلة قبل الفئات', max: 300, multiline: true },
  { key: 'footer.about', label: 'نبذة أسفل الصفحة', max: 500, multiline: true },
  { key: 'footer.copyright', label: 'نص حقوق النشر', max: 200 },
  { key: 'seo.title', label: 'عنوان الموقع (Google)', max: 120 },
  { key: 'seo.description', label: 'وصف الموقع (Google)', max: 300, multiline: true },
];

const sourceOf = (f: SiteSettings): Record<string, string> => {
  const out: Record<string, string> = {
    'contact.address': f.contact.address, 'contact.workingHours': f.contact.workingHours,
    'store.title': f.store.title, 'store.bestSellersTitle': f.store.bestSellersTitle, 'store.separatorText': f.store.separatorText,
    'footer.about': f.footer.about, 'footer.copyright': f.footer.copyright, 'seo.title': f.seo.title, 'seo.description': f.seo.description,
  };
  f.hero.slides.forEach((s, i) => {
    for (const k of ['title', 'subtitle', 'description', 'badge', 'button1', 'button2'] as const) out[`hero.slides.${i}.${k}`] = s[k];
  });
  return out;
};

/** عند تحريك/حذف شريحة تنتقل ترجماتها معها. map: الموضع القديم ← الجديد (أو -1 للحذف) */
const remapSlides = (t: TransValues, map: (i: number) => number): TransValues => {
  const out = emptyTrans();
  for (const { code } of TRANS_LANGS) {
    for (const [k, v] of Object.entries(t[code])) {
      const m = /^hero\.slides\.(\d+)\.(.+)$/.exec(k);
      if (!m) { out[code][k] = v; continue; }
      const j = map(Number(m[1]));
      if (j >= 0) out[code][`hero.slides.${j}.${m[2]}`] = v;
    }
  }
  return out;
};

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

const Section: React.FC<{ id: string; title: string; description?: string; icon: React.ReactNode; children: React.ReactNode }> = ({ id, title, description, icon, children }) => (
  <section id={id} className="card scroll-mt-24 p-5 sm:p-6">
    <div className="mb-5 flex items-start gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600 dark:bg-primary-950 dark:text-primary-300">{icon}</div>
      <div>
        <h2 className="text-lg font-bold">{title}</h2>
        {description && <p className="text-sm text-gray-500 dark:text-gray-400">{description}</p>}
      </div>
    </div>
    <div className="grid gap-4 sm:grid-cols-2">{children}</div>
  </section>
);

const Field: React.FC<{
  label: string; value: string; onChange: (v: string) => void; hint?: string; wide?: boolean; multiline?: boolean;
  ltr?: boolean; placeholder?: string; max?: number; type?: string;
}> = ({ label, value, onChange, hint, wide, multiline, ltr, placeholder, max = 120, type = 'text' }) => (
  <div className={wide ? 'sm:col-span-2' : ''}>
    <label className="field-label">{label}</label>
    {multiline ? (
      <textarea className="field min-h-[90px]" value={value} onChange={(e) => onChange(e.target.value)} maxLength={max} placeholder={placeholder} />
    ) : (
      <input className="field" type={type} value={value} onChange={(e) => onChange(e.target.value)} maxLength={max} placeholder={placeholder} dir={ltr ? 'ltr' : undefined} />
    )}
    <div className="mt-1 flex justify-between gap-2 text-xs text-gray-400">
      <span>{hint}</span>
      {multiline && <span>{value.length}/{max}</span>}
    </div>
  </div>
);

const NAV = [
  { id: 's-contact', label: 'التواصل' },
  { id: 's-social', label: 'التواصل الاجتماعي' },
  { id: 's-whatsapp', label: 'رسالة واتساب' },
  { id: 's-hero', label: 'الواجهة الرئيسية' },
  { id: 's-store', label: 'المتجر' },
  { id: 's-footer', label: 'أسفل الصفحة' },
  { id: 's-seo', label: 'محركات البحث' },
  { id: 's-i18n', label: 'اللغات والترجمة' },
];

const SettingsPanel: React.FC = () => {
  const { replace } = useSettingsActions();
  const toast = useToast();
  const confirm = useConfirm();
  const [saved, setSaved] = useState<SiteSettings | null>(null);
  const [form, setForm] = useState<SiteSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [trans, setTrans] = useState<TransValues>(emptyTrans);
  const [savedTrans, setSavedTrans] = useState<TransValues>(emptyTrans);
  const [status, setStatus] = useState<TranslationStatus | null>(null);
  const [bulk, setBulk] = useState(false);
  const [bulkNote, setBulkNote] = useState('');

  const loadSettings = (s: SiteSettings) => {
    setSaved(s);
    setForm(clone(s));
    const t = transFromStored(s.i18n, transFields(6));
    setTrans(t);
    setSavedTrans(t);
  };
  useEffect(() => {
    api.admin.translationStatus().then(setStatus).catch(() => setStatus(null));
  }, []);

  useEffect(() => {
    api.getSettings(true)
      .then(loadSettings)
      .catch((e) => toast.error(e));
  }, [toast]);

  const dirty = useMemo(
    () => Boolean(form && saved && (JSON.stringify(form) !== JSON.stringify(saved) || JSON.stringify(trans) !== JSON.stringify(savedTrans))),
    [form, saved, trans, savedTrans]
  );

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  if (!form) {
    return (
      <div>
        <PageHeader title="إعدادات الموقع" />
        <div className="space-y-4">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-48" />)}</div>
      </div>
    );
  }

  const set = <S extends keyof SiteSettings>(section: S, key: keyof SiteSettings[S], value: string) =>
    setForm((f) => (f ? { ...f, [section]: { ...f[section], [key]: value } } : f));

  const setSlide = (i: number, patch: Partial<HeroSlide>) =>
    setForm((f) => (f ? { ...f, hero: { slides: f.hero.slides.map((s, j) => (j === i ? { ...s, ...patch } : s)) } } : f));

  const moveSlide = (i: number, delta: number) =>
    setForm((f) => {
      if (!f) return f;
      const slides = [...f.hero.slides];
      const j = i + delta;
      if (j < 0 || j >= slides.length) return f;
      [slides[i], slides[j]] = [slides[j], slides[i]];
      setTrans((t) => remapSlides(t, (k) => (k === i ? j : k === j ? i : k)));
      return { ...f, hero: { slides } };
    });

  const removeSlide = (i: number) => {
    setForm((f) => (f ? { ...f, hero: { slides: f.hero.slides.filter((_, j) => j !== i) } } : f));
    setTrans((t) => remapSlides(t, (k) => (k === i ? -1 : k > i ? k - 1 : k)));
  };

  // يترجم كل ما ينقصه ترجمة في الموقع (المنتجات، الفئات، النصوص) على دفعات ويحفظه
  const translateEverything = async () => {
    if (dirty) return toast.info('احفظ تعديلاتك أولاً ثم أعد المحاولة');
    const ok = await confirm({ title: 'ترجمة كل المحتوى تلقائياً؟', message: 'سيُترجم كل نص ليس له ترجمة (المنتجات والفئات ونصوص الموقع) إلى الإنجليزية والألمانية والتركية ويُحفظ مباشرة. الترجمات التي كتبتها بنفسك لن تتغير.', confirmText: 'ابدأ' });
    if (!ok) return;
    setBulk(true);
    const leftOf = (r: TranslationStatus) => r.projects + r.categories + (r.settings ? 1 : 0);
    try {
      let remaining: TranslationStatus | null = null;
      let stalls = 0;
      for (let round = 0; round < 80; round++) {
        setBulkNote('جاري الترجمة...');
        const res = await api.admin.translateMissing();
        remaining = res.remaining;
        setStatus(res.remaining);
        if (!leftOf(res.remaining)) break;
        if (res.daily) {
          toast.error('انتهى الحد اليومي المجاني لـ Gemini. تُرجم ما أمكن، وأكمل الباقي غداً أو فعّل الفوترة في Google AI Studio.');
          break;
        }
        if (res.retryAfter) {
          // الحد المجاني (عدد الطلبات في الدقيقة): ننتظر ثم نكمل تلقائياً
          if (++stalls > 6) break;
          for (let sec = res.retryAfter; sec > 0; sec--) {
            setBulkNote(`حد Gemini المجاني: متابعة بعد ${sec} ثانية...`);
            await new Promise((r) => setTimeout(r, 1000));
          }
          continue;
        }
        stalls = 0;
        if (!res.done.projects && !res.done.categories && !res.done.settings) break;
      }
      const fresh = await api.getSettings(true);
      loadSettings(fresh);
      replace(fresh);
      if (remaining && !leftOf(remaining)) toast.success('تمت ترجمة كل المحتوى');
      else toast.info('تمت ترجمة جزء من المحتوى، اضغط الزر مرة أخرى لإكمال الباقي');
    } catch (error) {
      toast.error(error);
    } finally {
      setBulk(false);
      setBulkNote('');
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      const next = await api.admin.saveSettings({ ...form, i18n: transToStored(trans, transFields(form.hero.slides.length)) as SiteSettings['i18n'] });
      loadSettings(next);
      replace(next);
      api.admin.translationStatus().then(setStatus).catch(() => undefined);
      toast.success('تم حفظ إعدادات الموقع، وظهرت التعديلات للزوار');
    } catch (error) {
      toast.error(error);
    } finally {
      setSaving(false);
    }
  };

  const restoreDefaults = async () => {
    const ok = await confirm({ title: 'استعادة الإعدادات الافتراضية؟', message: 'ستعود كل الحقول إلى محتوى الموقع الأصلي. لن يُحفظ شيء حتى تضغط «حفظ».', confirmText: 'استعادة' });
    if (!ok) return;
    try {
      setForm(clone(await api.admin.settingsDefaults()));
    } catch {
      setForm(clone(DEFAULT_SETTINGS));
    }
  };

  const greetingPreview = `${form.whatsapp.greeting || '...'}\nأرغب في شراء المنتجات التالية:\n\n*1) باب خشب زان محفور*\n- كود المنتج: DOOR-001\n- الكمية: 1\n- السعر: 450 $\n- رابط المنتج:\nhttps://khfdesign.cloud/project/...`;

  return (
    <div className="pb-24">
      <PageHeader
        title="إعدادات الموقع"
        description="أرقام التواصل، البريد، الشرائح والنصوص التي تظهر للزوار. التعديلات تظهر فوراً بعد الحفظ."
        actions={<button onClick={restoreDefaults} className="btn-ghost"><RotateCcw size={16} /> استعادة الافتراضي</button>}
      />

      <nav className="sticky top-[57px] z-10 -mx-4 mb-5 flex gap-2 overflow-x-auto bg-gray-50/90 px-4 py-2 backdrop-blur dark:bg-gray-950/90 sm:-mx-6 sm:px-6" aria-label="أقسام الإعدادات">
        {NAV.map((n) => (
          <a key={n.id} href={`#${n.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(n.id)?.scrollIntoView({ behavior: 'smooth' }); }}
            className="shrink-0 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-sm font-medium text-gray-600 hover:border-primary-400 hover:text-primary-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300">
            {n.label}
          </a>
        ))}
      </nav>

      <div className="space-y-6">
        <Section id="s-contact" title="معلومات التواصل" description="تظهر في أسفل الموقع وصفحة «تواصل معنا» وسياسة الخصوصية، ويستخدمها المساعد الذكي." icon={<Phone size={20} />}>
          <Field label="رقم واتساب *" value={form.contact.whatsapp} onChange={(v) => set('contact', 'whatsapp', v)} ltr hint="بالصيغة الدولية بدون + أو أصفار في البداية، مثل 201143226557. تصل إليه كل طلبات الشراء." placeholder="201143226557" />
          <Field label="رقم الهاتف (كما يظهر للزوار)" value={form.contact.phone} onChange={(v) => set('contact', 'phone', v)} ltr placeholder="+20 114 3226557" />
          <Field label="البريد الإلكتروني" value={form.contact.email} onChange={(v) => set('contact', 'email', v)} ltr type="email" placeholder="name@gmail.com" />
          <Field label="العنوان" value={form.contact.address} onChange={(v) => set('contact', 'address', v)} placeholder="القاهرة، مصر" max={200} />
          <Field label="رابط الموقع على الخريطة (اختياري)" value={form.contact.mapUrl} onChange={(v) => set('contact', 'mapUrl', v)} ltr hint="من Google Maps: مشاركة ← نسخ الرابط" placeholder="https://maps.app.goo.gl/..." max={500} />
          <Field label="أوقات العمل (اختياري)" value={form.contact.workingHours} onChange={(v) => set('contact', 'workingHours', v)} placeholder="يومياً من 10 صباحاً حتى 10 مساءً" max={200} />
        </Section>

        <Section id="s-social" title="حسابات التواصل الاجتماعي" description="الحساب الذي تتركه فارغاً لا تظهر أيقونته." icon={<Share2 size={20} />}>
          <Field label="Instagram" value={form.social.instagram} onChange={(v) => set('social', 'instagram', v)} ltr placeholder="https://instagram.com/..." max={500} />
          <Field label="Facebook" value={form.social.facebook} onChange={(v) => set('social', 'facebook', v)} ltr placeholder="https://facebook.com/..." max={500} />
          <Field label="TikTok" value={form.social.tiktok} onChange={(v) => set('social', 'tiktok', v)} ltr placeholder="https://tiktok.com/@..." max={500} />
          <Field label="YouTube" value={form.social.youtube} onChange={(v) => set('social', 'youtube', v)} ltr placeholder="https://youtube.com/@..." max={500} />
          <Field label="X (تويتر)" value={form.social.x} onChange={(v) => set('social', 'x', v)} ltr placeholder="https://x.com/..." max={500} />
        </Section>

        <Section id="s-whatsapp" title="رسالة واتساب" description="أول سطر في رسائل الشراء والاستفسار التي تصلك من الموقع." icon={<MessageCircle size={20} />}>
          <Field label="التحية" value={form.whatsapp.greeting} onChange={(v) => set('whatsapp', 'greeting', v)} max={200} hint="بدون إيموجي، لأن بعض نسخ واتساب تعرضها كعلامات استفهام." />
          <div>
            <span className="field-label">معاينة</span>
            <pre className="whitespace-pre-wrap rounded-xl bg-[#005c4b] p-3 font-sans text-xs leading-relaxed text-[#e9edef]" dir="rtl">{greetingPreview}</pre>
          </div>
        </Section>

        <section id="s-hero" className="card scroll-mt-24 p-5 sm:p-6">
          <div className="mb-5 flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600 dark:bg-primary-950 dark:text-primary-300"><LayoutTemplate size={20} /></div>
            <div className="flex-1">
              <h2 className="text-lg font-bold">شرائح الواجهة الرئيسية</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">الشرائح المتحركة في أعلى الصفحة الرئيسية (من 1 إلى 6). الشريحة بلا صورة تأخذ الصورة الافتراضية.</p>
            </div>
            <button
              type="button"
              disabled={form.hero.slides.length >= 6}
              onClick={() => setForm((f) => (f ? { ...f, hero: { slides: [...f.hero.slides, { title: 'شريحة جديدة', subtitle: '', description: '', badge: '', image: '', button1: 'تواصل معنا', button2: 'المتجر' }] } } : f))}
              className="btn-secondary shrink-0"
            >
              <Plus size={16} /> شريحة
            </button>
          </div>
          <div className="space-y-4">
            {form.hero.slides.map((slide, i) => (
              <div key={i} className="rounded-xl border border-gray-200 p-4 dark:border-gray-700">
                <div className="mb-3 flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-600 text-sm font-bold text-white">{i + 1}</span>
                  <span className="flex-1 truncate font-semibold">{slide.title || 'بدون عنوان'}</span>
                  <button type="button" onClick={() => moveSlide(i, -1)} disabled={i === 0} className="btn-icon" aria-label="تقديم الشريحة"><ArrowUp size={16} /></button>
                  <button type="button" onClick={() => moveSlide(i, 1)} disabled={i === form.hero.slides.length - 1} className="btn-icon" aria-label="تأخير الشريحة"><ArrowDown size={16} /></button>
                  <button
                    type="button"
                    disabled={form.hero.slides.length <= 1}
                    onClick={() => removeSlide(i)}
                    className="btn-icon hover:!bg-red-50 hover:!text-red-600 dark:hover:!bg-red-950/40" aria-label="حذف الشريحة"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
                <div className="grid gap-4 md:grid-cols-[220px_1fr]">
                  <div>
                    <SingleImageUpload
                      value={slide.image}
                      label="الصورة"
                      hint="PNG شفافة أو صورة أفقية"
                      aspect="aspect-[4/3]"
                      onUpload={async (file) => {
                        try { setSlide(i, { image: await api.admin.uploadImage(file) }); } catch (error) { toast.error(error); }
                      }}
                    />
                    {slide.image && (
                      <button type="button" onClick={() => setSlide(i, { image: '' })} className="mt-2 inline-flex items-center gap-1 text-xs text-gray-500 hover:text-red-600">
                        <ImageOff size={14} /> استخدام الصورة الافتراضية
                      </button>
                    )}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="العنوان *" value={slide.title} onChange={(v) => setSlide(i, { title: v })} />
                    <Field label="العنوان الفرعي" value={slide.subtitle} onChange={(v) => setSlide(i, { subtitle: v })} />
                    <Field label="الوصف" value={slide.description} onChange={(v) => setSlide(i, { description: v })} wide multiline max={300} />
                    <Field label="الشارة على الصورة" value={slide.badge} onChange={(v) => setSlide(i, { badge: v })} placeholder="+500 مشروع" />
                    <div className="grid grid-cols-2 gap-3">
                      <Field label="الزر الأول" value={slide.button1} onChange={(v) => setSlide(i, { button1: v })} hint="← تواصل معنا" />
                      <Field label="الزر الثاني" value={slide.button2} onChange={(v) => setSlide(i, { button2: v })} hint="← المتجر" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <Section id="s-store" title="قسم المتجر" description="العناوين في قسم المتجر في الصفحة الرئيسية." icon={<Store size={20} />}>
          <Field label="عنوان القسم" value={form.store.title} onChange={(v) => set('store', 'title', v)} />
          <Field label="عنوان «الأكثر مبيعاً»" value={form.store.bestSellersTitle} onChange={(v) => set('store', 'bestSellersTitle', v)} />
          <Field label="الجملة الفاصلة قبل الفئات" value={form.store.separatorText} onChange={(v) => set('store', 'separatorText', v)} wide multiline max={300} />
        </Section>

        <Section id="s-footer" title="أسفل الصفحة" icon={<PanelBottom size={20} />}>
          <Field label="نبذة قصيرة" value={form.footer.about} onChange={(v) => set('footer', 'about', v)} wide multiline max={500} />
          <Field label="نص حقوق النشر" value={form.footer.copyright} onChange={(v) => set('footer', 'copyright', v)} wide max={200} hint="تُضاف السنة الحالية تلقائياً" />
        </Section>

        <Section id="s-seo" title="محركات البحث (Google)" description="عنوان ووصف الصفحة الرئيسية في نتائج البحث وعند مشاركة الرابط." icon={<Search size={20} />}>
          <Field label="عنوان الموقع" value={form.seo.title} onChange={(v) => set('seo', 'title', v)} hint="يُفضّل أقل من 60 حرفاً" />
          <div className="sm:row-span-2">
            <span className="field-label">معاينة في Google</span>
            <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-900">
              <div className="flex items-center gap-1 text-xs text-gray-500" dir="ltr"><Globe size={12} /> khfdesign.cloud</div>
              <div className="mt-1 truncate text-lg text-[#1a0dab] dark:text-[#8ab4f8]">{form.seo.title}</div>
              <div className="line-clamp-2 text-sm text-gray-600 dark:text-gray-400">{form.seo.description}</div>
            </div>
          </div>
          <Field label="وصف الموقع" value={form.seo.description} onChange={(v) => set('seo', 'description', v)} multiline max={300} hint="يُفضّل بين 120 و160 حرفاً" />
        </Section>

        <section id="s-i18n" className="card scroll-mt-24 p-5 sm:p-6">
          <div className="mb-5 flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600 dark:bg-primary-950 dark:text-primary-300"><Languages size={20} /></div>
            <div>
              <h2 className="text-lg font-bold">اللغات والترجمة</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                الموقع متاح بالعربية والإنجليزية والألمانية والتركية والبرتغالية (khfdesign.cloud/en و /de و /tr و /pt). أزرار الموقع وقوائمه مترجمة جاهزة،
                أما النصوص التي تكتبها أنت فتُترجم هنا. أي نص بلا ترجمة يظهر بالعربية.
              </p>
            </div>
          </div>

          <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl bg-amber-50 p-4 dark:bg-amber-950/30">
            <div className="flex-1 text-sm">
              <div className="font-semibold">ترجمة كل المحتوى دفعة واحدة</div>
              {status ? (
                <div className="mt-1 text-gray-600 dark:text-gray-300">
                  {status.projects || status.categories || status.settings
                    ? <>بانتظار الترجمة: {status.projects} منتج، {status.categories} فئة{status.settings ? '، ونصوص الموقع' : ''}.</>
                    : 'كل المحتوى مترجم ✓'}
                </div>
              ) : <div className="mt-1 text-gray-500">يستخدم Gemini لترجمة كل ما ينقصه ترجمة، ويمكنك تعديل أي ترجمة لاحقاً.</div>}
            </div>
            <button type="button" onClick={translateEverything} disabled={bulk} className="btn-primary">
              {bulk ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />} {bulk ? bulkNote || 'جاري الترجمة...' : 'ترجمة كل المحتوى'}
            </button>
          </div>

          <Translations title="ترجمة نصوص الموقع" fields={transFields(form.hero.slides.length)} source={sourceOf(form)} value={trans} onChange={setTrans} />
        </section>
      </div>

      {/* شريط الحفظ */}
      <div className={`fixed inset-x-0 bottom-0 z-30 border-t border-gray-200 bg-white/95 backdrop-blur transition-transform dark:border-gray-800 dark:bg-gray-900/95 lg:right-64 ${dirty ? 'translate-y-0' : 'translate-y-full'}`}>
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
          <span className="flex-1 text-sm font-medium text-amber-600 dark:text-amber-400">لديك تغييرات غير محفوظة</span>
          <button onClick={() => { if (saved) { setForm(clone(saved)); setTrans(savedTrans); } }} className="btn-ghost" disabled={saving}>تراجع</button>
          <button onClick={save} disabled={saving} className="btn-primary min-w-[110px]">
            {saving ? <Loader2 size={16} className="animate-spin" /> : <><Save size={16} /> حفظ</>}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsPanel;

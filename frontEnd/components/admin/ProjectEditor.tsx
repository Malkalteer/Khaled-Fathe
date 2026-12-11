import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ImagePlus, Loader2, Star, Trash2 } from 'lucide-react';
import { api, Category, Project, ProjectInput, categoryIdsOf } from '../../services/api';
import { Modal, useConfirm } from '../ui/Dialog';
import { useToast } from '../ui/Toast';
import { Switch } from './ui';
import Translations, { TransField, TransValues, emptyTrans, transFromStored, transToStored } from './Translations';

const TRANS_FIELDS: TransField[] = [
  { key: 'title', label: 'العنوان', max: 150 },
  { key: 'material', label: 'المادة المستخدمة', max: 200 },
  { key: 'details', label: 'مواصفات إضافية', list: true },
  { key: 'description', label: 'الوصف', max: 3000, multiline: true },
];

interface Props {
  open: boolean;
  project: Project | null;
  categories: Category[];
  onClose: () => void;
  onSaved: (project: Project, isNew: boolean) => void;
}

type FormState = {
  title: string;
  code: string;
  categories: string[];
  images: string[];
  price: string;
  saleOn: boolean;
  salePrice: string;
  saleStart: string;
  saleEnd: string;
  material: string;
  dimensions: string;
  details: string;
  description: string;
  hidden: boolean;
  bestSeller: boolean;
};

/** ISO → قيمة حقل datetime-local بتوقيت المتصفح */
export const toLocalInput = (iso?: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
export const fromLocalInput = (value: string) => (value ? new Date(value).toISOString() : null);

export const DURATIONS = [
  { label: '24 ساعة', hours: 24 },
  { label: '3 أيام', hours: 72 },
  { label: 'أسبوع', hours: 168 },
  { label: 'أسبوعين', hours: 336 },
  { label: 'شهر', hours: 720 },
];

const empty: FormState = { title: '', code: '', categories: [], images: [], price: '', saleOn: false, salePrice: '', saleStart: '', saleEnd: '', material: '', dimensions: '', details: '', description: '', hidden: false, bestSeller: false };

const fromProject = (p: Project | null): FormState =>
  p
    ? {
        title: p.title,
        code: p.code || '',
        categories: categoryIdsOf(p),
        images: p.images || [],
        price: p.price ? String(p.price) : '',
        saleOn: Number(p.salePrice) > 0,
        salePrice: Number(p.salePrice) > 0 ? String(p.salePrice) : '',
        saleStart: toLocalInput(p.saleStart),
        saleEnd: toLocalInput(p.saleEnd),
        material: p.material || '',
        dimensions: p.dimensions || '',
        details: (p.details || []).join('\n'),
        description: p.description || '',
        hidden: Boolean(p.hidden),
        bestSeller: Boolean(p.bestSeller),
      }
    : empty;

const ProjectEditor: React.FC<Props> = ({ open, project, categories, onClose, onSaved }) => {
  const [form, setForm] = useState<FormState>(empty);
  const [initial, setInitial] = useState<FormState>(empty);
  const [trans, setTrans] = useState<TransValues>(emptyTrans);
  const [initialTrans, setInitialTrans] = useState<TransValues>(emptyTrans);
  const [uploading, setUploading] = useState(0);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dropActive, setDropActive] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const confirm = useConfirm();

  useEffect(() => {
    if (!open) return;
    const state = fromProject(project);
    setForm(state);
    setInitial(state);
    const tr = transFromStored(project?.i18n, TRANS_FIELDS);
    setTrans(tr);
    setInitialTrans(tr);
    setErrors({});
  }, [open, project]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const dirty = JSON.stringify(form) !== JSON.stringify(initial) || JSON.stringify(trans) !== JSON.stringify(initialTrans);

  const requestClose = async () => {
    if (uploading) return toast.info('انتظر حتى ينتهي رفع الصور');
    if (dirty && !(await confirm({ title: 'تجاهل التعديلات؟', message: 'لديك تغييرات لم تُحفظ.', confirmText: 'تجاهل', danger: true }))) return;
    onClose();
  };

  const uploadFiles = async (files: FileList | File[] | null) => {
    const list = Array.from(files || []).filter((f) => f.type.startsWith('image/'));
    if (list.length === 0) return;
    setUploading((n) => n + list.length);
    await Promise.all(
      list.map(async (file) => {
        try {
          if (file.size > 10 * 1024 * 1024) throw new Error(`${file.name}: الحجم أكبر من 10MB`);
          const url = await api.admin.uploadImage(file);
          setForm((f) => ({ ...f, images: [...f.images, url] }));
          setErrors((e) => ({ ...e, images: undefined }));
        } catch (error) {
          toast.error(error);
        } finally {
          setUploading((n) => n - 1);
        }
      })
    );
  };

  const moveImage = (from: number, to: number) => {
    if (to < 0 || to >= form.images.length || from === to) return;
    const images = [...form.images];
    const [item] = images.splice(from, 1);
    images.splice(to, 0, item);
    set('images', images);
  };

  const validate = () => {
    const next: typeof errors = {};
    if (!form.title.trim()) next.title = 'العنوان مطلوب';
    if (!form.code.trim()) next.code = 'كود المنتج مطلوب';
    else if (!/^[\p{L}\p{N}][\p{L}\p{N}_-]{0,29}$/u.test(form.code.trim())) next.code = 'حروف وأرقام و - فقط (حتى 30 خانة)';
    if (form.categories.length === 0) next.categories = 'اختر فئة واحدة على الأقل';
    if (form.categories.length > 5) next.categories = 'الحد الأقصى 5 فئات';
    if (form.images.length === 0) next.images = 'أضف صورة واحدة على الأقل';
    if (form.price && (Number.isNaN(Number(form.price)) || Number(form.price) < 0)) next.price = 'سعر غير صالح';
    if (form.saleOn) {
      const price = Number(form.price) || 0;
      const sale = Number(form.salePrice);
      if (!(price > 0)) next.salePrice = 'حدد السعر الأصلي أولاً';
      else if (!(sale > 0) || sale >= price) next.salePrice = 'سعر الخصم يجب أن يكون أكبر من صفر وأقل من السعر الأصلي';
      if (!form.saleEnd) next.saleEnd = 'حدد متى ينتهي الخصم';
      else if (form.saleStart && new Date(form.saleEnd) <= new Date(form.saleStart)) next.saleEnd = 'النهاية يجب أن تكون بعد البداية';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (uploading) return toast.info('انتظر حتى ينتهي رفع الصور');
    if (!validate()) return;
    const payload: ProjectInput = {
      title: form.title.trim(),
      code: form.code.trim().toUpperCase(),
      category: form.categories[0],
      categories: form.categories,
      images: form.images,
      price: Number(form.price) || 0,
      salePrice: form.saleOn ? Number(form.salePrice) : null,
      saleStart: form.saleOn ? fromLocalInput(form.saleStart) : null,
      saleEnd: form.saleOn ? fromLocalInput(form.saleEnd) : null,
      material: form.material.trim(),
      dimensions: form.dimensions.trim(),
      details: form.details.split('\n').map((l) => l.trim()).filter(Boolean),
      description: form.description.trim(),
      hidden: form.hidden,
      bestSeller: form.bestSeller,
      i18n: transToStored(trans, TRANS_FIELDS) as Project['i18n'],
    };
    setSaving(true);
    try {
      const saved = project ? await api.admin.updateProject(project._id, payload) : await api.admin.createProject(payload);
      toast.success(project ? 'تم حفظ التعديلات' : 'تمت إضافة العمل');
      onSaved(saved, !project);
    } catch (error) {
      toast.error(error);
    } finally {
      setSaving(false);
    }
  };

  const saleState = (() => {
    if (!form.saleOn || !form.saleEnd) return null;
    const now = Date.now();
    if (form.saleStart && new Date(form.saleStart).getTime() > now) return { label: 'مجدول', className: 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300' };
    if (new Date(form.saleEnd).getTime() <= now) return { label: 'منتهي — يُباع بالسعر الأصلي', className: 'bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-300' };
    return { label: 'فعّال الآن', className: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300' };
  })();

  const fieldError = (key: keyof FormState) => errors[key] && <p className="mt-1 text-xs text-red-500">{errors[key]}</p>;

  return (
    <Modal
      open={open}
      onClose={requestClose}
      side
      title={project ? 'تعديل العمل' : 'إضافة عمل جديد'}
      footer={
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-col gap-2 sm:flex-row sm:gap-5">
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={!form.hidden} onChange={(v) => set('hidden', !v)} label="ظاهر في الموقع" />
              <span>{form.hidden ? 'مخفي عن الزوار' : 'ظاهر في الموقع'}</span>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={form.bestSeller} onChange={(v) => set('bestSeller', v)} label="الأكثر مبيعاً" />
              <span>الأكثر مبيعاً</span>
            </label>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={requestClose} className="btn-secondary">إلغاء</button>
            <button type="button" onClick={() => submit()} disabled={saving || uploading > 0} className="btn-primary min-w-[110px]">
              {saving ? <Loader2 size={16} className="animate-spin" /> : project ? 'حفظ' : 'إضافة'}
            </button>
          </div>
        </div>
      }
    >
      <form onSubmit={submit} className="space-y-6">
        {/* الصور */}
        <section>
          <div className="mb-2 flex items-center justify-between">
            <span className="field-label !mb-0">الصور <span className="text-xs font-normal text-gray-400">(المقاس المثالي: عرض 1080 × ارتفاع 1350 بكسل — الأولى هي الغلاف، اسحب لإعادة الترتيب)</span></span>
            <span className="text-xs text-gray-400">{form.images.length}/20</span>
          </div>
          <div
            className={`grid grid-cols-3 gap-3 rounded-xl p-1 sm:grid-cols-4 ${dropActive ? 'ring-2 ring-primary-500' : ''}`}
            onDragOver={(e) => { if (dragIdx === null) { e.preventDefault(); setDropActive(true); } }}
            onDragLeave={() => setDropActive(false)}
            onDrop={(e) => { if (dragIdx === null) { e.preventDefault(); setDropActive(false); uploadFiles(e.dataTransfer.files); } }}
          >
            {form.images.map((img, idx) => (
              <div
                key={img + idx}
                draggable
                onDragStart={() => setDragIdx(idx)}
                onDragEnd={() => setDragIdx(null)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); e.stopPropagation(); if (dragIdx !== null) moveImage(dragIdx, idx); setDragIdx(null); }}
                className={`group relative aspect-[4/5] cursor-grab overflow-hidden rounded-xl border bg-gray-100 dark:bg-gray-800 ${
                  idx === 0 ? 'border-primary-500 ring-2 ring-primary-500/30' : 'border-gray-200 dark:border-gray-700'
                } ${dragIdx === idx ? 'opacity-40' : ''}`}
              >
                <img src={img} alt="" className="h-full w-full object-cover" draggable={false} />
                {idx === 0 && <span className="absolute right-1.5 top-1.5 rounded-md bg-primary-600 px-1.5 py-0.5 text-[10px] font-bold text-white">الغلاف</span>}
                <div className="absolute inset-x-0 bottom-0 flex justify-center gap-1 bg-gradient-to-t from-black/70 to-transparent p-1.5 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
                  <button type="button" onClick={() => moveImage(idx, idx - 1)} disabled={idx === 0} className="rounded bg-white/90 p-1 text-gray-700 disabled:opacity-40" aria-label="تقديم">
                    <ArrowRight size={14} />
                  </button>
                  {idx !== 0 && (
                    <button type="button" onClick={() => moveImage(idx, 0)} className="rounded bg-white/90 p-1 text-gray-700" aria-label="اجعلها الغلاف" title="اجعلها الغلاف">
                      <Star size={14} />
                    </button>
                  )}
                  <button type="button" onClick={() => moveImage(idx, idx + 1)} disabled={idx === form.images.length - 1} className="rounded bg-white/90 p-1 text-gray-700 disabled:opacity-40" aria-label="تأخير">
                    <ArrowLeft size={14} />
                  </button>
                  <button type="button" onClick={() => set('images', form.images.filter((_, i) => i !== idx))} className="rounded bg-red-600 p-1 text-white" aria-label="حذف الصورة">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
            {Array.from({ length: uploading }).map((_, i) => (
              <div key={`up-${i}`} className="flex aspect-[4/5] items-center justify-center rounded-xl border border-dashed border-primary-400 bg-primary-50 dark:bg-primary-950/30">
                <Loader2 className="animate-spin text-primary-600" />
              </div>
            ))}
            {form.images.length + uploading < 20 && (
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                className="flex aspect-[4/5] flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-gray-300 text-gray-400 transition hover:border-primary-400 hover:text-primary-600 dark:border-gray-700"
              >
                <ImagePlus size={24} />
                <span className="text-xs">إضافة صور</span>
              </button>
            )}
          </div>
          <input ref={fileInput} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { uploadFiles(e.target.files); e.target.value = ''; }} />
          {fieldError('images')}
        </section>

        {/* المعلومات الأساسية */}
        <section className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="field-label" htmlFor="p-title">العنوان *</label>
            <input id="p-title" className="field" value={form.title} onChange={(e) => set('title', e.target.value)} maxLength={150} placeholder="مثال: باب خشب محفور CNC" />
            {fieldError('title')}
          </div>
          <div>
            <label className="field-label" htmlFor="p-code">كود المنتج *</label>
            <input
              id="p-code"
              className="field font-mono uppercase"
              dir="ltr"
              value={form.code}
              onChange={(e) => set('code', e.target.value.replace(/\s+/g, '-'))}
              maxLength={30}
              placeholder="DOOR-001"
            />
            <p className="mt-1 text-xs text-gray-400">يُرسل مع طلبات واتساب، ولا يتكرر بين المنتجات.</p>
            {fieldError('code')}
          </div>
          <div className="sm:col-span-2">
            <span className="field-label">الفئات * <span className="text-xs font-normal text-gray-400">(اختر فئة أو أكثر — الأولى هي الأساسية)</span></span>
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => {
                const index = form.categories.indexOf(c._id);
                const on = index !== -1;
                return (
                  <button
                    key={c._id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => set('categories', on ? form.categories.filter((id) => id !== c._id) : [...form.categories, c._id])}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition ${
                      on ? 'border-primary-600 bg-primary-600 text-white' : 'border-gray-300 text-gray-600 hover:border-primary-400 dark:border-gray-700 dark:text-gray-300'
                    }`}
                  >
                    {on && <span className="flex h-4 w-4 items-center justify-center rounded-full bg-white/25 text-[10px] font-bold">{index + 1}</span>}
                    {c.name}
                  </button>
                );
              })}
            </div>
            {fieldError('categories')}
          </div>
          <div>
            <label className="field-label" htmlFor="p-price">السعر ($)</label>
            <input id="p-price" className="field" type="number" min="0" step="0.01" inputMode="decimal" dir="ltr" value={form.price} onChange={(e) => set('price', e.target.value)} placeholder="اتركه فارغاً = السعر عند الطلب" />
            {fieldError('price')}
          </div>

          {/* ===== الخصم ===== */}
          <div className={`sm:col-span-2 rounded-xl border p-4 transition ${form.saleOn ? 'border-red-200 bg-red-50/60 dark:border-red-900 dark:bg-red-950/20' : 'border-gray-200 dark:border-gray-700'}`}>
            <label className="flex items-center gap-3">
              <Switch checked={form.saleOn} onChange={(v) => setForm((f) => ({ ...f, saleOn: v, ...(v && !f.saleEnd ? { saleEnd: toLocalInput(new Date(Date.now() + 7 * 864e5).toISOString()) } : {}) }))} label="تفعيل خصم" />
              <span className="font-semibold">خصم على هذا المنتج</span>
              {saleState && <span className={`badge ${saleState.className}`}>{saleState.label}</span>}
            </label>

            {form.saleOn && (
              <div className="mt-4 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="field-label" htmlFor="p-sale-pct">نسبة الخصم (%)</label>
                    <input
                      id="p-sale-pct" className="field" type="number" min="1" max="99" dir="ltr" inputMode="numeric"
                      value={Number(form.price) > 0 && Number(form.salePrice) > 0 ? Math.round((1 - Number(form.salePrice) / Number(form.price)) * 100) : ''}
                      onChange={(e) => {
                        const pct = Math.min(99, Math.max(0, Number(e.target.value)));
                        const price = Number(form.price) || 0;
                        set('salePrice', pct > 0 && price > 0 ? String(Math.round(price * (1 - pct / 100) * 100) / 100) : '');
                      }}
                      placeholder="20"
                    />
                  </div>
                  <div>
                    <label className="field-label" htmlFor="p-sale-price">السعر بعد الخصم ($) *</label>
                    <input id="p-sale-price" className="field" type="number" min="0" step="0.01" dir="ltr" inputMode="decimal" value={form.salePrice} onChange={(e) => set('salePrice', e.target.value)} placeholder="360" />
                    {fieldError('salePrice')}
                  </div>
                  <div>
                    <label className="field-label" htmlFor="p-sale-start">يبدأ في <span className="text-xs font-normal text-gray-400">(فارغ = فوراً)</span></label>
                    <input id="p-sale-start" className="field" type="datetime-local" dir="ltr" value={form.saleStart} onChange={(e) => set('saleStart', e.target.value)} />
                  </div>
                  <div>
                    <label className="field-label" htmlFor="p-sale-end">ينتهي في *</label>
                    <input id="p-sale-end" className="field" type="datetime-local" dir="ltr" value={form.saleEnd} onChange={(e) => set('saleEnd', e.target.value)} />
                    {fieldError('saleEnd')}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="text-gray-500">مدة سريعة:</span>
                  {DURATIONS.map((d) => (
                    <button
                      key={d.hours}
                      type="button"
                      onClick={() => {
                        const start = form.saleStart ? new Date(form.saleStart).getTime() : Date.now();
                        set('saleEnd', toLocalInput(new Date(start + d.hours * 3600e3).toISOString()));
                      }}
                      className="rounded-full border border-gray-300 px-3 py-1 hover:border-red-400 hover:text-red-600 dark:border-gray-600"
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
                {Number(form.price) > 0 && Number(form.salePrice) > 0 && Number(form.salePrice) < Number(form.price) && (
                  <p className="rounded-lg bg-white p-3 text-sm text-gray-600 dark:bg-gray-900 dark:text-gray-300">
                    سيظهر للعملاء: <del className="text-gray-400">{form.price} $</del> ← <strong className="text-red-600">{form.salePrice} $</strong>
                    {form.saleEnd && <> حتى {new Date(form.saleEnd).toLocaleString('ar-EG', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })}</>}
                    ، ثم يعود السعر الأصلي تلقائياً.
                  </p>
                )}
              </div>
            )}
          </div>
          <div className="sm:col-span-2">
            <label className="field-label" htmlFor="p-material">المادة المستخدمة</label>
            <input id="p-material" className="field" value={form.material} onChange={(e) => set('material', e.target.value)} maxLength={200} placeholder="MDF / Plywood / رخام / أكريليك" />
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="field-label" htmlFor="p-dim">الأبعاد <span className="text-xs font-normal text-gray-400">(كل سطر قيمة)</span></label>
            <textarea id="p-dim" className="field min-h-[110px]" dir="auto" value={form.dimensions} onChange={(e) => set('dimensions', e.target.value)} maxLength={1000} placeholder={'Width: 95 CM\nHeight: 200 CM'} />
          </div>
          <div>
            <label className="field-label" htmlFor="p-details">مواصفات إضافية <span className="text-xs font-normal text-gray-400">(كل سطر نقطة)</span></label>
            <textarea id="p-details" className="field min-h-[110px]" value={form.details} onChange={(e) => set('details', e.target.value)} placeholder={'دهان مقاوم للماء\nتسليم خلال أسبوع'} />
          </div>
          <div className="sm:col-span-2">
            <label className="field-label" htmlFor="p-desc">الوصف</label>
            <textarea id="p-desc" className="field min-h-[110px]" value={form.description} onChange={(e) => set('description', e.target.value)} maxLength={3000} />
            <div className="mt-1 text-left text-xs text-gray-400">{form.description.length}/3000</div>
          </div>
        </section>

        <Translations
          title="الترجمات (English / Deutsch / Türkçe / Português)"
          fields={TRANS_FIELDS}
          source={{ title: form.title, material: form.material, details: form.details, description: form.description }}
          value={trans}
          onChange={setTrans}
        />
        <button type="submit" className="hidden" />
      </form>
    </Modal>
  );
};

export default ProjectEditor;

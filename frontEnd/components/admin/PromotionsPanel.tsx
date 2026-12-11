import React, { useEffect, useMemo, useState } from 'react';
import { Globe2, FolderTree, Loader2, Pencil, Percent, Plus, Trash2 } from 'lucide-react';
import { api, Category, Promotion, PromotionInput } from '../../services/api';
import { formatRemaining } from '../../lib/price';
import { Modal, useConfirm } from '../ui/Dialog';
import { useToast } from '../ui/Toast';
import { EmptyState, ListSkeleton, PageHeader, Switch } from './ui';
import { DURATIONS, fromLocalInput, toLocalInput } from './ProjectEditor';

const QUICK_PERCENTS = [10, 15, 20, 25, 30, 50];

const STATUS: Record<NonNullable<Promotion['status']>, { label: string; className: string }> = {
  active: { label: 'فعّال الآن', className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' },
  scheduled: { label: 'مجدول', className: 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300' },
  expired: { label: 'منتهي', className: 'bg-gray-200 text-gray-500 dark:bg-gray-700 dark:text-gray-400' },
  paused: { label: 'موقوف', className: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300' },
};

const statusOf = (p: Pick<Promotion, 'enabled' | 'start' | 'end'>, now = Date.now()): NonNullable<Promotion['status']> => {
  if (p.enabled === false) return 'paused';
  if (new Date(p.end).getTime() <= now) return 'expired';
  if (p.start && new Date(p.start).getTime() > now) return 'scheduled';
  return 'active';
};

const fmt = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString('ar-EG', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }) : '';

const categoryIdOf = (p: Promotion): string => {
  const c = p.category;
  if (!c) return '';
  return typeof c === 'string' ? c : c._id;
};

interface FormState {
  scope: 'site' | 'category';
  category: string;
  percent: string;
  start: string;
  end: string;
  note: string;
  enabled: boolean;
}

const emptyForm = (): FormState => ({
  scope: 'site',
  category: '',
  percent: '',
  start: '',
  end: toLocalInput(new Date(Date.now() + 7 * 864e5).toISOString()),
  note: '',
  enabled: true,
});

const ORDER = { active: 0, scheduled: 1, paused: 2, expired: 3 };

const PromotionsPanel: React.FC = () => {
  const [promos, setPromos] = useState<Promotion[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Promotion | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const toast = useToast();
  const confirm = useConfirm();

  useEffect(() => {
    Promise.all([api.admin.promotions(), api.getCategoryList()])
      .then(([list, cats]) => {
        setPromos(list);
        setCategories(cats);
      })
      .catch((e) => toast.error(e))
      .finally(() => setLoading(false));
  }, [toast]);

  const sorted = useMemo(
    () => [...promos].sort((a, b) => ORDER[statusOf(a)] - ORDER[statusOf(b)] || new Date(a.end).getTime() - new Date(b.end).getTime()),
    [promos],
  );

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  const openEditor = (p: Promotion | null) => {
    setEditing(p);
    setForm(p
      ? { scope: p.scope, category: categoryIdOf(p), percent: String(p.percent), start: toLocalInput(p.start), end: toLocalInput(p.end), note: p.note || '', enabled: p.enabled !== false }
      : emptyForm());
    setOpen(true);
  };

  const scopeLabel = (p: Promotion) => {
    if (p.scope === 'site') return 'كل منتجات الموقع';
    const id = categoryIdOf(p);
    const name = (p.category && typeof p.category === 'object' && p.category.name) || categories.find((c) => c._id === id)?.name;
    return `فئة: ${name || 'محذوفة'}`;
  };

  const toInput = (f: FormState): PromotionInput => ({
    scope: f.scope,
    category: f.scope === 'category' ? f.category : null,
    percent: Number(f.percent),
    start: fromLocalInput(f.start),
    end: fromLocalInput(f.end) || '',
    note: f.note.trim(),
    enabled: f.enabled,
  });

  const save = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const percent = Number(form.percent);
    if (!(percent >= 1 && percent <= 90)) return toast.error('نسبة الخصم يجب أن تكون من 1% إلى 90%');
    if (form.scope === 'category' && !form.category) return toast.error('اختر الفئة');
    if (!form.end) return toast.error('حدد متى ينتهي الخصم');
    if (form.start && new Date(form.end) <= new Date(form.start)) return toast.error('النهاية يجب أن تكون بعد البداية');
    setSaving(true);
    try {
      if (editing) {
        const updated = await api.admin.updatePromotion(editing._id, toInput(form));
        setPromos((list) => list.map((p) => (p._id === editing._id ? updated : p)));
        toast.success('تم تحديث العرض');
      } else {
        const created = await api.admin.createPromotion(toInput(form));
        setPromos((list) => [created, ...list]);
        toast.success('تمت إضافة العرض');
      }
      setOpen(false);
    } catch (error) {
      toast.error(error);
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (p: Promotion, enabled: boolean) => {
    const input: PromotionInput = {
      scope: p.scope, category: categoryIdOf(p) || null, percent: p.percent, start: p.start || null, end: p.end, note: p.note || '', enabled,
    };
    try {
      const updated = await api.admin.updatePromotion(p._id, input);
      setPromos((list) => list.map((x) => (x._id === p._id ? updated : x)));
      toast.success(enabled ? 'تم تشغيل العرض' : 'تم إيقاف العرض');
    } catch (error) {
      toast.error(error);
    }
  };

  const remove = async (p: Promotion) => {
    if (!(await confirm({ title: `حذف عرض ${p.percent}% (${scopeLabel(p)})؟`, confirmText: 'حذف', danger: true }))) return;
    try {
      await api.admin.deletePromotion(p._id);
      setPromos((list) => list.filter((x) => x._id !== p._id));
      toast.success('تم حذف العرض');
    } catch (error) {
      toast.error(error);
    }
  };

  const percent = Number(form.percent);
  const example = percent >= 1 && percent <= 90 ? Math.round(100 * (1 - percent / 100)) : null;

  return (
    <div>
      <PageHeader
        title="الخصومات والعروض"
        description="خصم بنسبة مئوية على كل منتجات الموقع أو على كل منتجات فئة معينة، لمدة تحددها. يعود السعر الأصلي تلقائياً عند انتهاء المدة."
        actions={<button onClick={() => openEditor(null)} className="btn-primary"><Plus size={18} /> عرض جديد</button>}
      />

      <p className="mb-4 rounded-xl bg-primary-50 p-3 text-sm text-primary-800 dark:bg-primary-950/40 dark:text-primary-200">
        إذا انطبق على منتج أكثر من خصم (خصمه الخاص، أو عرض فئته، أو عرض الموقع) يحصل الزبون على الخصم الأكبر فقط — الخصومات لا تُجمع.
        المنتجات ذات «السعر عند الطلب» لا يشملها الخصم.
      </p>

      {loading ? (
        <ListSkeleton rows={3} />
      ) : sorted.length === 0 ? (
        <EmptyState
          icon={<Percent size={26} />}
          title="لا توجد عروض بعد"
          description="أنشئ خصماً على كل الموقع (مثلاً 15% لمدة أسبوع) أو على فئة معينة."
          action={<button onClick={() => openEditor(null)} className="btn-primary"><Plus size={18} /> عرض جديد</button>}
        />
      ) : (
        <ul className="space-y-3">
          {sorted.map((p) => {
            const status = statusOf(p);
            const Icon = p.scope === 'site' ? Globe2 : FolderTree;
            return (
              <li key={p._id} className={`card flex flex-wrap items-center gap-4 p-4 ${status === 'expired' ? 'opacity-60' : ''}`}>
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-xl font-extrabold text-red-600 dark:bg-red-950/50 dark:text-red-300" dir="ltr">
                  {p.percent}%
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold"><Icon size={16} className="text-gray-400" /> {scopeLabel(p)}</span>
                    <span className={`badge ${STATUS[status].className}`}>{STATUS[status].label}</span>
                  </div>
                  <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {p.start ? <>من {fmt(p.start)} </> : null}حتى {fmt(p.end)}
                    {status === 'active' && <> · ينتهي خلال {formatRemaining(new Date(p.end).getTime() - Date.now())}</>}
                    {p.note && <> · {p.note}</>}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {status !== 'expired' && <Switch checked={p.enabled !== false} onChange={(v) => toggle(p, v)} label={p.enabled !== false ? 'إيقاف العرض' : 'تشغيل العرض'} />}
                  <button onClick={() => openEditor(p)} className="btn-icon" aria-label="تعديل" title="تعديل"><Pencil size={17} /></button>
                  <button onClick={() => remove(p)} className="btn-icon text-red-500" aria-label="حذف" title="حذف"><Trash2 size={17} /></button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'تعديل العرض' : 'عرض خصم جديد'}
        footer={(
          <>
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary">إلغاء</button>
            <button type="submit" form="promo-form" disabled={saving} className="btn-primary">
              {saving && <Loader2 size={16} className="animate-spin" />} حفظ
            </button>
          </>
        )}
      >
        <form id="promo-form" onSubmit={save} className="space-y-4">
          <fieldset>
            <legend className="field-label">الخصم على</legend>
            <div className="grid grid-cols-2 gap-2">
              {([['site', 'كل الموقع', Globe2], ['category', 'فئة معينة', FolderTree]] as const).map(([value, label, Icon]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => set('scope', value)}
                  aria-pressed={form.scope === value}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                    form.scope === value
                      ? 'border-primary-500 bg-primary-50 text-primary-700 dark:bg-primary-950/50 dark:text-primary-200'
                      : 'border-gray-300 text-gray-600 hover:border-gray-400 dark:border-gray-600 dark:text-gray-300'
                  }`}
                >
                  <Icon size={16} /> {label}
                </button>
              ))}
            </div>
          </fieldset>

          {form.scope === 'category' && (
            <div>
              <label className="field-label" htmlFor="promo-cat">الفئة *</label>
              <select id="promo-cat" className="field" value={form.category} onChange={(e) => set('category', e.target.value)}>
                <option value="">اختر الفئة...</option>
                {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>
          )}

          <div>
            <label className="field-label" htmlFor="promo-percent">نسبة الخصم (%) *</label>
            <input id="promo-percent" className="field" type="number" min="1" max="90" step="1" dir="ltr" inputMode="numeric" value={form.percent} onChange={(e) => set('percent', e.target.value)} placeholder="20" />
            <div className="mt-2 flex flex-wrap gap-2">
              {QUICK_PERCENTS.map((n) => (
                <button key={n} type="button" onClick={() => set('percent', String(n))} className={`rounded-full border px-3 py-1 text-sm ${Number(form.percent) === n ? 'border-red-400 text-red-600' : 'border-gray-300 hover:border-red-400 hover:text-red-600 dark:border-gray-600'}`}>
                  {n}%
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="promo-start">يبدأ في <span className="text-xs font-normal text-gray-400">(فارغ = فوراً)</span></label>
              <input id="promo-start" className="field" type="datetime-local" dir="ltr" value={form.start} onChange={(e) => set('start', e.target.value)} />
            </div>
            <div>
              <label className="field-label" htmlFor="promo-end">ينتهي في *</label>
              <input id="promo-end" className="field" type="datetime-local" dir="ltr" value={form.end} onChange={(e) => set('end', e.target.value)} />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-gray-500">مدة سريعة:</span>
            {DURATIONS.map((d) => (
              <button
                key={d.hours}
                type="button"
                onClick={() => {
                  const start = form.start ? new Date(form.start).getTime() : Date.now();
                  set('end', toLocalInput(new Date(start + d.hours * 3600e3).toISOString()));
                }}
                className="rounded-full border border-gray-300 px-3 py-1 hover:border-red-400 hover:text-red-600 dark:border-gray-600"
              >
                {d.label}
              </button>
            ))}
          </div>

          <div>
            <label className="field-label" htmlFor="promo-note">ملاحظة للإدارة <span className="text-xs font-normal text-gray-400">(اختياري، لا تظهر للزوار)</span></label>
            <input id="promo-note" className="field" maxLength={120} value={form.note} onChange={(e) => set('note', e.target.value)} placeholder="مثال: عروض رمضان" />
          </div>

          <label className="flex items-center gap-3 text-sm">
            <Switch checked={form.enabled} onChange={(v) => set('enabled', v)} label="العرض مفعّل" />
            العرض مفعّل
          </label>

          {example !== null && (
            <p className="rounded-lg bg-gray-50 p-3 text-sm text-gray-600 dark:bg-gray-800 dark:text-gray-300">
              مثال: منتج سعره <span dir="ltr">100 $</span> سيظهر بـ <strong className="text-red-600" dir="ltr">{example} $</strong>
              {' '}في {form.scope === 'site' ? 'كل الموقع' : (categories.find((c) => c._id === form.category)?.name ? `فئة «${categories.find((c) => c._id === form.category)?.name}»` : 'الفئة المختارة')}
              {form.end && <> حتى {fmt(fromLocalInput(form.end))}</>}، ثم يعود السعر الأصلي تلقائياً.
            </p>
          )}
        </form>
      </Modal>
    </div>
  );
};

export default PromotionsPanel;

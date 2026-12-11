import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, FolderTree, GripVertical, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { api, Category, categoryIdsOf } from '../../services/api';
import { Modal, useConfirm } from '../ui/Dialog';
import { useToast } from '../ui/Toast';
import { useAdmin } from './AdminDashboard';
import { EmptyState, PageHeader, SingleImageUpload, Skeleton } from './ui';
import Translations, { TransField, TransValues, emptyTrans, transFromStored, transToStored } from './Translations';

const TRANS_FIELDS: TransField[] = [{ key: 'name', label: 'اسم الفئة', max: 80 }];

const CategoriesPanel: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Category | null>(null);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [image, setImage] = useState('');
  const [trans, setTrans] = useState<TransValues>(emptyTrans);
  const [saving, setSaving] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [params, setParams] = useSearchParams();
  const toast = useToast();
  const confirm = useConfirm();
  const { refreshStats } = useAdmin();

  useEffect(() => {
    Promise.all([api.getCategoryList(), api.admin.projects()])
      .then(([cats, projects]) => {
        setCategories(cats);
        const map: Record<string, number> = {};
        projects.forEach((p) => categoryIdsOf(p).forEach((id) => {
          map[id] = (map[id] || 0) + 1;
        }));
        setCounts(map);
      })
      .catch((e) => toast.error(e))
      .finally(() => setLoading(false));
  }, [toast]);

  const openEditor = (cat: Category | null) => {
    setEditing(cat);
    setName(cat?.name || '');
    setImage(cat?.image || '');
    setTrans(transFromStored(cat?.i18n, TRANS_FIELDS));
    setOpen(true);
  };

  useEffect(() => {
    if (params.get('new') === '1') {
      openEditor(null);
      params.delete('new');
      setParams(params, { replace: true });
    }
  }, [params, setParams]);

  const save = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!name.trim()) return toast.error('اكتب اسم الفئة');
    if (!image) return toast.error('ارفع صورة للفئة');
    setSaving(true);
    try {
      if (editing) {
        const updated = await api.admin.updateCategory({ ...editing, name: name.trim(), image, i18n: transToStored(trans, TRANS_FIELDS) as Category['i18n'] });
        setCategories((list) => list.map((c) => (c._id === editing._id ? updated : c)));
        toast.success('تم تحديث الفئة');
      } else {
        const created = await api.admin.createCategory({ name: name.trim(), image, i18n: transToStored(trans, TRANS_FIELDS) as Category['i18n'] });
        setCategories((list) => [created, ...list]);
        toast.success('تمت إضافة الفئة');
      }
      setOpen(false);
      refreshStats();
    } catch (error) {
      toast.error(error);
    } finally {
      setSaving(false);
    }
  };

  // ---------- الترتيب ----------
  const persistOrder = async (next: Category[]) => {
    const previous = categories;
    setCategories(next);
    try {
      await api.admin.reorderCategories(next.map((c) => c._id));
      toast.success('تم حفظ ترتيب الفئات');
    } catch (error) {
      setCategories(previous);
      toast.error(error);
    }
  };

  const moveTo = (id: string, targetIndex: number) => {
    const from = categories.findIndex((c) => c._id === id);
    if (from === -1 || targetIndex < 0 || targetIndex >= categories.length || from === targetIndex) return;
    const next = [...categories];
    const [item] = next.splice(from, 1);
    next.splice(targetIndex, 0, item);
    persistOrder(next);
  };

  const remove = async (cat: Category) => {
    const count = counts[cat._id] || 0;
    if (count > 0) {
      toast.error(`لا يمكن حذف "${cat.name}" لأنها تحتوي على ${count} عمل. انقل الأعمال لفئة أخرى أولاً.`);
      return;
    }
    if (!(await confirm({ title: `حذف فئة "${cat.name}"؟`, confirmText: 'حذف', danger: true }))) return;
    try {
      await api.admin.deleteCategory(cat._id);
      setCategories((list) => list.filter((c) => c._id !== cat._id));
      toast.success('تم حذف الفئة');
      refreshStats();
    } catch (error) {
      toast.error(error);
    }
  };

  return (
    <div>
      <PageHeader
        title="الفئات"
        description="الفئات تنظّم منتجاتك في المتجر. اسحب البطاقات (أو استخدم الأسهم) لترتيبها كما ستظهر في الموقع."
        actions={<button onClick={() => openEditor(null)} className="btn-primary"><Plus size={16} /> فئة جديدة</button>}
      />

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-48" />)}
        </div>
      ) : categories.length === 0 ? (
        <EmptyState icon={<FolderTree size={26} />} title="لا توجد فئات" description="أضف أول فئة (مثل: أبواب، ديكورات جدارية، لوحات)." action={<button onClick={() => openEditor(null)} className="btn-primary"><Plus size={16} /> إضافة فئة</button>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {categories.map((cat, i) => (
            <div
              key={cat._id}
              draggable
              onDragStart={(e) => { setDragId(cat._id); e.dataTransfer.effectAllowed = 'move'; }}
              onDragEnd={() => { setDragId(null); setOverId(null); }}
              onDragOver={(e) => { if (dragId) { e.preventDefault(); setOverId(cat._id); } }}
              onDrop={(e) => { e.preventDefault(); if (dragId) moveTo(dragId, i); setDragId(null); setOverId(null); }}
              className={`card group relative cursor-grab overflow-hidden transition active:cursor-grabbing ${dragId === cat._id ? 'opacity-40' : ''} ${
                overId === cat._id && dragId !== cat._id ? 'ring-2 ring-primary-500 ring-offset-2 ring-offset-gray-50 dark:ring-offset-gray-950' : ''
              }`}
            >
              <button onClick={() => openEditor(cat)} className="block aspect-[4/5] w-full overflow-hidden bg-gray-100 dark:bg-gray-800" draggable={false}>
                <img src={cat.image} alt={cat.name} loading="lazy" draggable={false} className="h-full w-full object-cover transition group-hover:scale-105" />
              </button>
              <span className="pointer-events-none absolute right-3 top-3 flex h-8 min-w-8 items-center justify-center rounded-full bg-black/60 px-2 text-sm font-bold text-white" title="الترتيب في الموقع">
                {i + 1}
              </span>
              <span className="pointer-events-none absolute left-3 top-3 rounded-lg bg-black/50 p-1.5 text-white opacity-0 transition group-hover:opacity-100">
                <GripVertical size={16} />
              </span>
              <div className="flex items-center gap-1 border-b border-gray-100 px-2 py-1.5 dark:border-gray-800">
                <button onClick={() => moveTo(cat._id, i - 1)} disabled={i === 0} className="btn-icon !h-8 !w-8" aria-label={`تقديم ${cat.name}`} title="تقديم">
                  <ChevronRight size={18} />
                </button>
                <span className="flex-1 text-center text-xs text-gray-400">الترتيب {i + 1} من {categories.length}</span>
                <button onClick={() => moveTo(cat._id, i + 1)} disabled={i === categories.length - 1} className="btn-icon !h-8 !w-8" aria-label={`تأخير ${cat.name}`} title="تأخير">
                  <ChevronLeft size={18} />
                </button>
              </div>
              <div className="flex items-center gap-2 p-4">
                <div className="min-w-0 flex-1">
                  <div className="truncate font-bold">{cat.name}</div>
                  <div className="text-xs text-gray-500">{counts[cat._id] || 0} منتج</div>
                </div>
                <button onClick={() => openEditor(cat)} className="btn-icon" aria-label="تعديل"><Pencil size={16} /></button>
                <button onClick={() => remove(cat)} className="btn-icon hover:!bg-red-50 hover:!text-red-600 dark:hover:!bg-red-950/40" aria-label="حذف"><Trash2 size={16} /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => !saving && setOpen(false)}
        size="sm"
        title={editing ? 'تعديل الفئة' : 'فئة جديدة'}
        footer={
          <div className="flex justify-end gap-2">
            <button onClick={() => setOpen(false)} className="btn-secondary">إلغاء</button>
            <button onClick={() => save()} disabled={saving} className="btn-primary min-w-[90px]">{saving ? <Loader2 size={16} className="animate-spin" /> : 'حفظ'}</button>
          </div>
        }
      >
        <form onSubmit={save} className="space-y-4">
          <div>
            <label className="field-label" htmlFor="cat-name">اسم الفئة</label>
            <input id="cat-name" className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoFocus />
          </div>
          <SingleImageUpload
            value={image}
            label="صورة الفئة"
            hint="المقاس المثالي: عرض 1080 × ارتفاع 1350 بكسل"
            aspect="aspect-[4/5] max-w-[260px] mx-auto"
            onUpload={async (file) => {
              try {
                setImage(await api.admin.uploadImage(file));
              } catch (error) {
                toast.error(error);
              }
            }}
          />
          <Translations fields={TRANS_FIELDS} source={{ name }} value={trans} onChange={setTrans} />
        </form>
      </Modal>
    </div>
  );
};

export default CategoriesPanel;

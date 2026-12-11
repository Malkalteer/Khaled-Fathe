import { apiFetch } from './http';
import type { SiteSettings } from '../lib/siteSettings';
import { localized } from '../lib/i18n';

export type TransLang = 'en' | 'de' | 'tr' | 'pt';
export interface TranslationStatus { projects: number; categories: number; settings: boolean }
export type Translations<F extends string> = Partial<Record<TransLang, Partial<Record<F, string>>>>;

export interface Category {
  _id: string;
  name: string;
  image: string;
  i18n?: Translations<'name'>;
  createdAt?: string;
}

export interface ProductStats {
  averageRating?: number;
  votes?: number;
  favorites?: number;
  userRating?: number | null;
  userFavorite?: boolean;
}

export interface Project extends ProductStats {
  _id: string;
  title: string;
  /** كود المنتج (فريد) */
  code?: string;
  /** الفئة الأساسية */
  category: string | Category;
  /** كل الفئات التي يظهر فيها المنتج */
  categories?: (string | Category)[];
  images: string[];
  description: string;
  price?: number;
  /** الخصم (يحدده المدير) */
  salePrice?: number | null;
  saleStart?: string | null;
  saleEnd?: string | null;
  /** يحسبها الخادم */
  onSale?: boolean;
  finalPrice?: number;
  discountPercent?: number;
  saleStatus?: 'none' | 'scheduled' | 'active' | 'expired';
  /** مصدر الخصم المطبّق: المنتج نفسه أو عرض فئة أو عرض الموقع */
  saleSource?: 'product' | 'category' | 'site';
  material?: string;
  dimensions?: string;
  details?: string[];
  hidden?: boolean;
  bestSeller?: boolean;
  /** ترجمات المحتوى (الإنجليزية/الألمانية/التركية) */
  i18n?: Partial<Record<TransLang, { title?: string; description?: string; material?: string; details?: string[] }>>;
  order?: number;
  createdAt?: string;
}

export type ProjectInput = Omit<Project, '_id' | keyof ProductStats | 'order' | 'createdAt' | 'onSale' | 'finalPrice' | 'discountPercent' | 'saleStatus' | 'saleSource'>;

export interface User {
  id: string;
  username: string;
  email: string;
  phone?: string;
  isAdmin: boolean;
  avatar?: string;
  hasPassword?: boolean;
}

export interface AdminUser {
  _id: string;
  username: string;
  email: string;
  phone?: string;
  isAdmin?: boolean;
  createdAt?: string;
  lockoutUntil?: string | null;
}

export interface Review {
  _id: string;
  username: string;
  rating: number;
  text: string;
  approved?: boolean;
  createdAt: string;
}

export type QuoteStatus = 'new' | 'in_progress' | 'done' | 'rejected';

export interface QuoteRequest {
  _id: string;
  name: string;
  phone: string;
  email?: string;
  message?: string;
  product?: { _id: string; title: string; images?: string[] } | null;
  file?: { url?: string; name?: string; size?: number };
  status: QuoteStatus;
  adminNote?: string;
  /** لغة الموقع التي راسلك منها الزبون */
  lang?: 'ar' | 'en' | 'de' | 'tr' | 'pt';
  createdAt: string;
}

/** عرض خصم بنسبة مئوية على كل الموقع أو على فئة */
export interface Promotion {
  _id: string;
  scope: 'site' | 'category';
  category?: string | Pick<Category, '_id' | 'name'> | null;
  percent: number;
  start?: string | null;
  end: string;
  enabled?: boolean;
  note?: string;
  status?: 'active' | 'scheduled' | 'expired' | 'paused';
}
export type PromotionInput = Omit<Promotion, '_id' | 'status' | 'category'> & { category?: string | null };

export interface AdminStats {
  users: number;
  newUsers: number;
  projects: number;
  hiddenProjects: number;
  categories: number;
  reviews: number;
  pendingReviews: number;
  quotes: number;
  newQuotes: number;
  favorites: number;
  averageReview: number;
  topRated: { _id: string; title: string; image?: string; avg: number; votes: number }[];
  latestQuotes: Pick<QuoteRequest, '_id' | 'name' | 'phone' | 'status' | 'createdAt' | 'file'>[];
  latestReviews: Review[];
}

export const categoryIdOf = (project: Pick<Project, 'category'>): string =>
  !project.category ? '' : typeof project.category === 'string' ? project.category : project.category._id;

const idOf = (c: string | Category | undefined | null) => (!c ? '' : typeof c === 'string' ? c : c._id);

/** كل فئات المنتج (يدعم المنتجات القديمة ذات الفئة الواحدة) */
export const categoryIdsOf = (project: Pick<Project, 'category' | 'categories'>): string[] => {
  const list = project.categories && project.categories.length > 0 ? project.categories.map(idOf) : [idOf(project.category)];
  return [...new Set(list.filter(Boolean))];
};

export const inCategory = (project: Pick<Project, 'category' | 'categories'>, categoryId: string) =>
  categoryIdsOf(project).includes(categoryId);

export const categoryNameOf = (project: Pick<Project, 'category'>, categories: Category[] = []): string => {
  if (project.category && typeof project.category === 'object' && project.category.name) return localized(project.category, 'name');
  const c = categories.find((x) => x._id === categoryIdOf(project));
  return c ? localized(c, 'name') : '';
};

const toPayload = (proj: ProjectInput) => ({
  title: proj.title.trim(),
  code: (proj.code || '').trim().toUpperCase(),
  images: proj.images.filter(Boolean),
  categories: categoryIdsOf(proj),
  description: proj.description || '',
  price: Number(proj.price) || 0,
  material: proj.material || '',
  dimensions: proj.dimensions || '',
  details: (proj.details || []).filter(Boolean),
  hidden: Boolean(proj.hidden),
  bestSeller: Boolean(proj.bestSeller),
  salePrice: Number(proj.salePrice) > 0 ? Number(proj.salePrice) : null,
  saleStart: Number(proj.salePrice) > 0 && proj.saleStart ? proj.saleStart : null,
  saleEnd: Number(proj.salePrice) > 0 ? proj.saleEnd || null : null,
});


export const api = {
  // ---------- Auth ----------
  login: (email: string, password: string) =>
    apiFetch<{ user: User }>('/api/auth/login', { method: 'POST', body: { email, password }, noRefresh: true }),
  register: (data: { username: string; email: string; phone: string; password: string }) =>
    apiFetch<{ user: User }>('/api/auth/register', { method: 'POST', body: data, noRefresh: true }),
  logout: () => apiFetch('/api/auth/logout', { method: 'POST', noRefresh: true }),
  googleLogin: (credential: string) =>
    apiFetch<{ user: User }>('/api/auth/google', { method: 'POST', body: { credential }, noRefresh: true }),
  authConfig: () => apiFetch<{ googleClientId: string | null }>('/api/auth/config', { noRefresh: true }),
  me: () => apiFetch<{ user: User }>('/api/auth/me'),

  // ---------- Content ----------
  getCategoryList: () => apiFetch<Category[]>('/api/categories'),
  getProjects: () => apiFetch<Project[]>('/api/projects'),
  getProject: (id: string) => apiFetch<Project>(`/api/projects/${id}`),

  // ---------- Interactions ----------
  saveInteraction: (productId: string, payload: { rating?: number; favorite?: boolean }) =>
    apiFetch<ProductStats & { productId: string }>(`/api/product-interactions/${productId}`, { method: 'POST', body: payload }),
  getFavorites: () => apiFetch<Project[]>('/api/product-interactions/favorites'),

  // ---------- Reviews ----------
  getReviews: async () => (await apiFetch<{ reviews: Review[] }>('/api/reviews')).reviews,
  addReview: (rating: number, text: string) =>
    apiFetch<{ message: string; review: Review }>('/api/reviews', { method: 'POST', body: { rating, text } }),

  // ---------- Settings ----------
  /** fresh=true يتجاوز ذاكرة المتصفح المؤقتة (بعد الحفظ أو الترجمة من لوحة التحكم) */
  getSettings: (fresh = false) => apiFetch<SiteSettings>('/api/settings', { noRefresh: true, ...(fresh ? { cache: 'no-cache' as RequestCache } : {}) }),

  // ---------- Promotions ----------
  /** العروض الفعّالة الآن (شريط العروض وبطاقات الفئات) */
  getActivePromotions: () => apiFetch<Promotion[]>('/api/promotions/active', { noRefresh: true }),

  // ---------- Chat ----------
  chat: (messages: { role: 'user' | 'model'; text: string }[], lang?: string) =>
    apiFetch<{ text: string }>('/api/chat', { method: 'POST', body: { messages, ...(lang && lang !== 'ar' ? { lang } : {}) } }),

  // ---------- Quotes ----------
  sendQuote: (form: FormData) => apiFetch<{ message: string }>('/api/quotes', { method: 'POST', body: form }),

  // ---------- Admin ----------
  admin: {
    stats: () => apiFetch<AdminStats>('/api/admin/stats'),
    /** ترجمة تلقائية عبر Gemini (لا تحفظ شيئاً) */
    translate: (texts: Record<string, string>, langs: TransLang[] = ['en', 'de', 'tr', 'pt']) =>
      apiFetch<Partial<Record<TransLang, Record<string, string>>>>('/api/admin/translate', { method: 'POST', body: { texts, langs } }),
    translationStatus: () => apiFetch<TranslationStatus>('/api/admin/translate/status'),
    translateMissing: () =>
      apiFetch<{ done: { settings: boolean; categories: number; projects: number }; remaining: TranslationStatus; retryAfter?: number; daily?: boolean }>('/api/admin/translate/missing', { method: 'POST' }),
    projects: () => apiFetch<Project[]>('/api/projects/admin'),
    createProject: (proj: ProjectInput) => apiFetch<Project>('/api/projects', { method: 'POST', body: toPayload(proj) }),
    updateProject: (id: string, proj: ProjectInput) =>
      apiFetch<Project>(`/api/projects/${id}`, { method: 'PUT', body: toPayload(proj) }),
    setProjectHidden: (id: string, hidden: boolean) =>
      apiFetch<Project>(`/api/projects/${id}/visibility`, { method: 'PATCH', body: { hidden } }),
    setProjectBestSeller: (id: string, bestSeller: boolean) =>
      apiFetch<Project>(`/api/projects/${id}/best-seller`, { method: 'PATCH', body: { bestSeller } }),
    reorderProjects: (ids: string[]) => apiFetch('/api/projects/reorder', { method: 'PUT', body: { ids } }),
    deleteProject: (id: string) => apiFetch(`/api/projects/${id}`, { method: 'DELETE' }),

    createCategory: (cat: Omit<Category, '_id'>) => apiFetch<Category>('/api/categories', { method: 'POST', body: cat }),
    updateCategory: (cat: Category) =>
      apiFetch<Category>(`/api/categories/${cat._id}`, { method: 'PUT', body: { name: cat.name, image: cat.image, i18n: cat.i18n || {} } }),
    deleteCategory: (id: string) => apiFetch(`/api/categories/${id}`, { method: 'DELETE' }),
    reorderCategories: (ids: string[]) => apiFetch('/api/categories/reorder', { method: 'PUT', body: { ids } }),

    uploadImage: async (file: File) => {
      const form = new FormData();
      form.append('image', file);
      const data = await apiFetch<{ url: string }>('/api/upload', { method: 'POST', body: form });
      if (!data.url) throw new Error('لم يُرجع الخادم رابط الصورة');
      return data.url;
    },

    promotions: () => apiFetch<Promotion[]>('/api/promotions'),
    createPromotion: (p: PromotionInput) => apiFetch<Promotion>('/api/promotions', { method: 'POST', body: p }),
    updatePromotion: (id: string, p: PromotionInput) => apiFetch<Promotion>(`/api/promotions/${id}`, { method: 'PUT', body: p }),
    deletePromotion: (id: string) => apiFetch(`/api/promotions/${id}`, { method: 'DELETE' }),

    saveSettings: (settings: SiteSettings) => apiFetch<SiteSettings>('/api/settings', { method: 'PUT', body: settings }),
    settingsDefaults: () => apiFetch<SiteSettings>('/api/settings/defaults'),

    users: async () => (await apiFetch<{ users: AdminUser[] }>('/api/auth/users')).users,
    deleteUser: (id: string) => apiFetch(`/api/auth/users/${id}`, { method: 'DELETE' }),

    reviews: async () => (await apiFetch<{ reviews: Review[] }>('/api/reviews/admin')).reviews,
    setReviewApproved: (id: string, approved: boolean) =>
      apiFetch(`/api/reviews/${id}`, { method: 'PATCH', body: { approved } }),
    deleteReview: (id: string) => apiFetch(`/api/reviews/${id}`, { method: 'DELETE' }),

    quotes: async () => (await apiFetch<{ quotes: QuoteRequest[] }>('/api/quotes')).quotes,
    updateQuote: (id: string, data: { status: QuoteStatus; adminNote?: string }) =>
      apiFetch<{ quote: QuoteRequest }>(`/api/quotes/${id}`, { method: 'PATCH', body: data }),
    deleteQuote: (id: string) => apiFetch(`/api/quotes/${id}`, { method: 'DELETE' }),
  },
};

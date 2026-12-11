import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  ArrowRight, BadgeCheck, Check, ChevronLeft, ChevronRight, Copy, Expand, Flame, MessageCircle, Minus, Plus, Share2, ShoppingBag, ShoppingCart, Sparkles, Zap,
} from 'lucide-react';
import { api, Category, Project, categoryIdsOf, categoryNameOf } from '../services/api';
import SimilarProducts from './SimilarProducts';
import Lightbox from './Lightbox';
import { useCart } from '../context/CartContext';
import { ProductRating } from './ProductRating';
import { useToast } from './ui/Toast';
import { getGreeting, productUrl, whatsappLink } from '../lib/whatsapp';
import { formatPrice } from '../lib/format';
import { PriceTag, SaleCountdown } from './PriceTag';
import { priceInfo, useNow } from '../lib/price';
import { useI18n, siteUrl, langInfo } from '../lib/i18n';
import LangAlternates from './LangAlternates';

/* ---------------- معرض الصور ---------------- */
const Gallery: React.FC<{ images: string[]; title: string; badge?: React.ReactNode }> = ({ images, title, badge }) => {
  const { t, dir } = useI18n();
  const [index, setIndex] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const strip = useRef<HTMLDivElement>(null);

  useEffect(() => setIndex(0), [images]);

  // الجوال: مزامنة رقم الصورة مع السحب
  const onScroll = () => {
    const el = strip.current;
    if (!el) return;
    const i = Math.round(Math.abs(el.scrollLeft) / el.clientWidth);
    if (i !== index) setIndex(i);
  };
  const scrollTo = (i: number) => {
    const el = strip.current;
    if (el) el.scrollTo({ left: (dir === 'rtl' ? -1 : 1) * i * el.clientWidth, behavior: 'smooth' });
    setIndex(i);
  };

  if (images.length === 0) {
    return <div className="flex aspect-[4/5] items-center justify-center rounded-3xl bg-gray-100 text-gray-400 dark:bg-gray-800">{t('product.noImage')}</div>;
  }

  return (
    <div>
      {/* الجوال: صور تُسحب بالإصبع */}
      <div className="relative lg:hidden">
        <div ref={strip} onScroll={onScroll} className="flex aspect-[4/5] snap-x snap-mandatory overflow-x-auto bg-gray-100 dark:bg-gray-800 sm:rounded-3xl" style={{ scrollbarWidth: 'none' }}>
          {images.map((img, i) => (
            <button key={img + i} onClick={() => { setIndex(i); setLightbox(true); }} className="h-full w-full shrink-0 snap-center" aria-label={t('product.zoomImage', { n: i + 1 })}>
              <img src={img} alt={t('gallery.imageN', { title, n: i + 1 })} loading={i === 0 ? 'eager' : 'lazy'} className="h-full w-full object-cover" draggable={false} />
            </button>
          ))}
        </div>
        {badge && <div className="pointer-events-none absolute start-4 top-4">{badge}</div>}
        {images.length > 1 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center gap-1.5">
            {images.map((_, i) => (
              <span key={i} className={`h-1.5 rounded-full shadow transition-all ${i === index ? 'w-6 bg-white' : 'w-1.5 bg-white/60'}`} />
            ))}
          </div>
        )}
        <span className="pointer-events-none absolute bottom-3 end-3 rounded-full bg-black/50 px-2.5 py-1 text-xs tabular-nums text-white" dir="ltr">{index + 1} / {images.length}</span>
      </div>

      {/* الشاشات الكبيرة: صورة رئيسية مع تكبير عند المرور + مصغرات */}
      <div className="hidden lg:block">
        <div
          className="group relative aspect-[4/5] cursor-zoom-in overflow-hidden rounded-3xl bg-gray-100 dark:bg-gray-800"
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
          }}
          onMouseLeave={() => setZoom(null)}
          onClick={() => setLightbox(true)}
        >
          {/* الحركة على الغلاف والتكبير على الصورة، حتى لا تلغي إحداهما الأخرى */}
          <div key={index} className="h-full w-full animate-image-in">
            <img
              src={images[index]}
              alt={t('gallery.imageN', { title, n: index + 1 })}
              className="h-full w-full object-cover transition-transform duration-200"
              style={zoom ? { transform: 'scale(1.8)', transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
              draggable={false}
            />
          </div>
          {badge && <div className="pointer-events-none absolute start-4 top-4">{badge}</div>}
          <span className="pointer-events-none absolute bottom-4 end-4 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-xs text-white opacity-0 transition group-hover:opacity-100">
            <Expand size={14} /> {t('product.fullscreenHint')}
          </span>
          {images.length > 1 && (
            <>
              <button onClick={(e) => { e.stopPropagation(); setIndex((index - 1 + images.length) % images.length); }} className="absolute start-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-800 opacity-0 shadow-lg transition group-hover:opacity-100" aria-label={t('common.previous')}><ChevronRight className="ltr:rotate-180" /></button>
              <button onClick={(e) => { e.stopPropagation(); setIndex((index + 1) % images.length); }} className="absolute end-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-800 opacity-0 shadow-lg transition group-hover:opacity-100" aria-label={t('common.next')}><ChevronLeft className="ltr:rotate-180" /></button>
            </>
          )}
        </div>
        {images.length > 1 && (
          <div className="mt-4 grid grid-cols-5 gap-3">
            {images.map((img, i) => (
              <button
                key={img + i}
                onClick={() => setIndex(i)}
                onMouseEnter={() => setIndex(i)}
                className={`aspect-[4/5] overflow-hidden rounded-xl transition ${i === index ? 'ring-2 ring-primary-500 ring-offset-2 ring-offset-white dark:ring-offset-gray-950' : 'opacity-60 hover:opacity-100'}`}
                aria-label={t('product.showImage', { n: i + 1 })}
              >
                <img src={img} alt="" loading="lazy" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      {lightbox && <Lightbox images={images} index={index} title={title} onClose={() => setLightbox(false)} onChange={(i) => { setIndex(i); if (window.innerWidth < 1024) scrollTo(i); }} />}
    </div>
  );
};

/* ---------------- عداد الكمية ---------------- */
const Quantity: React.FC<{ value: number; onChange: (v: number) => void }> = ({ value, onChange }) => {
  const { t } = useI18n();
  return (
  <div className="inline-flex h-12 items-center rounded-xl border border-gray-200 dark:border-gray-700" role="group" aria-label={t('product.quantity')}>
    <button onClick={() => onChange(Math.min(99, value + 1))} className="flex h-full w-11 items-center justify-center text-gray-600 hover:text-primary-600 dark:text-gray-300" aria-label={t('product.increase')}><Plus size={16} /></button>
    <span className="w-8 text-center font-bold tabular-nums" aria-live="polite">{value}</span>
    <button onClick={() => onChange(Math.max(1, value - 1))} disabled={value <= 1} className="flex h-full w-11 items-center justify-center text-gray-600 hover:text-primary-600 disabled:opacity-30 dark:text-gray-300" aria-label={t('product.decrease')}><Minus size={16} /></button>
  </div>
  );
};

/* ---------------- الصفحة ---------------- */
const ProductPage: React.FC = () => {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const { t, tl, lang } = useI18n();
  const { addToCart, cart, setIsCartOpen } = useCart();
  const [project, setProject] = useState<Project | null>(null);
  const [related, setRelated] = useState<Project[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [copied, setCopied] = useState(false);
  // تحديث كل دقيقة حتى يعود السعر الأصلي تلقائياً عند انتهاء الخصم والصفحة مفتوحة
  const nowTick = useNow(30000);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setQty(1);
    window.scrollTo(0, 0);
    Promise.all([api.getProject(id), api.getProjects().catch(() => [] as Project[])])
      .then(([p, all]) => {
        if (cancelled) return;
        setProject(p);
        // منتجات تشترك مع هذا المنتج في فئة واحدة على الأقل، الأكثر اشتراكاً ثم الأعلى تقييماً
        const mine = categoryIdsOf(p);
        setRelated(
          all
            .filter((x) => x._id !== p._id)
            .map((x) => ({ x, shared: categoryIdsOf(x).filter((cid) => mine.includes(cid)).length }))
            .filter(({ shared }) => shared > 0)
            .sort((a, b) => b.shared - a.shared || (b.x.averageRating ?? 0) - (a.x.averageRating ?? 0))
            .slice(0, 12)
            .map(({ x }) => x)
        );
        setError('');
      })
      .catch((e) => !cancelled && setError(e.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [id]);

  const images = useMemo(() => (project?.images?.length ? project.images : []), [project]);
  const categories = useMemo(
    () => (project?.categories || []).filter((c): c is Category => typeof c === 'object' && Boolean(c)),
    [project]
  );
  const categoryName = project ? categoryNameOf(project) : '';
  const dimensionLines = useMemo(() => (project?.dimensions || '').split('\n').map((l) => l.trim()).filter(Boolean), [project?.dimensions]);
  const cartCount = cart.reduce((n, i) => n + i.quantity, 0);

  if (loading) {
    return (
      <div className="min-h-screen bg-white dark:bg-gray-950">
        <div className="mx-auto grid max-w-6xl gap-10 p-4 lg:grid-cols-2 lg:p-8">
          <div className="aspect-[4/5] animate-pulse rounded-3xl bg-gray-200 dark:bg-gray-800" />
          <div className="space-y-4 pt-4">
            <div className="h-5 w-24 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
            <div className="h-9 w-3/4 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
            <div className="h-8 w-32 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
            <div className="h-24 w-full animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-gray-50 px-6 text-center dark:bg-dark-bg">
        <p className="text-xl font-bold text-gray-800 dark:text-gray-100">{error || t('product.notFound')}</p>
        <Link to="/#portfolio" className="btn-primary">{t('product.browseStore')}</Link>
      </div>
    );
  }

  const title = tl(project, 'title') as string;
  const description = (tl(project, 'description') as string) || '';
  const material = tl(project, 'material') as string | undefined;
  const details = (tl(project, 'details') as string[] | undefined) || [];
  const pageUrl = siteUrl(`/project/${project._id}`);
  const hasPrice = Number(project.price) > 0;
  const sale = priceInfo(project, nowTick);
  const cartItem = { _id: project._id, title, titleAr: project.title, categoryAr: categories[0]?.name, code: project.code, image: images[0] || '', category: categoryName, price: project.price, salePrice: project.onSale ? project.salePrice : null, saleEnd: project.onSale ? project.saleEnd : null, averageRating: project.averageRating };
  const buy = () => addToCart(cartItem, { open: true, quantity: qty });
  const add = () => addToCart(cartItem, { quantity: qty });

  const share = async () => {
    const url = pageUrl;
    try {
      if (navigator.share) await navigator.share({ title, url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success(t('product.linkCopied'));
      }
    } catch {
      /* ألغى المستخدم المشاركة */
    }
  };

  const copyCode = async () => {
    if (!project.code) return;
    try {
      await navigator.clipboard.writeText(project.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      /* ignore */
    }
  };

  const askLink = whatsappLink(
    `${getGreeting()}\nلدي استفسار عن المنتج: ${project.title}${project.code ? `\nكود المنتج: ${project.code}` : ''}\nرابط المنتج:\n${productUrl(project._id)}${lang !== 'ar' ? `\nلغة الزبون: ${langInfo(lang).name}` : ''}\n\n`
  );

  const specs: { label: string; value: React.ReactNode }[] = [
    ...(project.code ? [{ label: t('product.code'), value: <span className="font-mono" dir="ltr">{project.code}</span> }] : []),
    ...(material ? [{ label: t('product.material'), value: material }] : []),
    ...(dimensionLines.length ? [{ label: t('product.dimensions'), value: <div dir="ltr" className="rtl:text-right">{dimensionLines.map((l, i) => <div key={i}>{l}</div>)}</div> }] : []),
    ...(categories.length ? [{ label: categories.length > 1 ? t('product.categories') : t('product.category'), value: categories.map((c) => tl(c, 'name')).join(t('common.listSep')) }] : []),
  ];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: title,
    image: images,
    description: description || title,
    category: categoryName || undefined,
    material: material || undefined,
    sku: project.code || undefined,
    url: pageUrl,
    brand: { '@type': 'Brand', name: 'KHF Designs' },
    ...(project.votes ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: project.averageRating, reviewCount: project.votes } } : {}),
    ...(hasPrice ? { offers: { '@type': 'Offer', price: sale.final, priceCurrency: 'USD', availability: 'https://schema.org/InStock', ...(sale.onSale ? { priceValidUntil: new Date(sale.endsAt).toISOString().slice(0, 10) } : {}) } } : {}),
  };

  const bestSellerBadge = project.bestSeller || sale.onSale ? (
    <div className="flex flex-col items-start gap-1.5">
      {sale.onSale && <span className="rounded-full bg-red-600 px-3 py-1 text-sm font-bold text-white shadow">{t('price.discount')} <span dir="ltr">{sale.percent}%</span></span>}
      {project.bestSeller && <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-3 py-1 text-xs font-bold text-white shadow"><Flame size={13} /> {t('product.bestSeller')}</span>}
    </div>
  ) : undefined;

  return (
    <div className="min-h-screen bg-white pb-28 dark:bg-gray-950 lg:pb-16">
      <Helmet>
        <title>{`${title} | KHF Designs`}</title>
        <meta name="description" content={(description || t('product.metaDescription', { title })).slice(0, 160)} />
        <link rel="canonical" href={pageUrl} />
        <meta property="og:type" content="product" />
        <meta property="og:title" content={`${title} | KHF Designs`} />
        <meta property="og:description" content={description.slice(0, 200)} />
        <meta property="og:url" content={pageUrl} />
        {images[0] && <meta property="og:image" content={images[0]} />}
        <meta name="twitter:card" content="summary_large_image" />
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      </Helmet>
      <LangAlternates path={`/project/${project._id}`} />

      {/* الشريط العلوي */}
      <header className="sticky top-0 z-30 border-b border-gray-100 bg-white/85 backdrop-blur dark:border-gray-800 dark:bg-gray-950/85">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-3 sm:px-6">
          <button onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))} className="btn-icon" aria-label={t('common.back')}><ArrowRight size={20} className="ltr:rotate-180" /></button>
          <Link to="/" className="text-lg font-bold text-gray-900 dark:text-white">KHF <span className="text-xs text-primary-500">DESIGNS</span></Link>
          <nav className="ms-4 hidden min-w-0 flex-1 items-center gap-2 text-sm text-gray-500 dark:text-gray-400 md:flex" aria-label={t('product.breadcrumb')}>
            <Link to="/#portfolio" className="hover:text-primary-600">{t('nav.store')}</Link>
            {categories[0] && <><span>/</span><Link to={`/portfolio/${categories[0]._id}`} className="hover:text-primary-600">{tl(categories[0], 'name')}</Link></>}
            <span>/</span>
            <span className="truncate text-gray-800 dark:text-gray-200">{title}</span>
          </nav>
          <div className="ms-auto flex items-center gap-1">
            <button onClick={share} className="btn-icon" aria-label={t('product.share')}><Share2 size={19} /></button>
            <button onClick={() => setIsCartOpen(true)} className="btn-icon relative" aria-label={t('nav.openCart')}>
              <ShoppingCart size={20} />
              {cartCount > 0 && <span className="absolute -end-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{cartCount}</span>}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl sm:px-6 lg:pt-8">
        <div className="grid gap-6 lg:grid-cols-2 lg:gap-12">
          {/* الصور (ثابتة أثناء التمرير على الشاشات الكبيرة) */}
          <div className="lg:sticky lg:top-24 lg:self-start">
            <Gallery images={images} title={title} badge={bestSellerBadge} />
          </div>

          {/* التفاصيل */}
          <div className="px-4 sm:px-0">
            {categories.length > 0 && (
              <div className="mb-3 flex flex-wrap gap-1.5">
                {categories.map((c) => (
                  <Link key={c._id} to={`/portfolio/${c._id}`} className="rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-700 transition hover:bg-primary-100 dark:bg-primary-950 dark:text-primary-300">
                    {tl(c, 'name')}
                  </Link>
                ))}
              </div>
            )}

            <h1 className="text-2xl font-bold leading-snug text-gray-900 dark:text-white sm:text-3xl">{title}</h1>

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-500 dark:text-gray-400">
              {project.code && (
                <button onClick={copyCode} className="inline-flex items-center gap-1.5 hover:text-primary-600" title={t('product.copyCode')}>
                  {t('product.code')}: <span className="font-mono font-semibold text-gray-700 dark:text-gray-200" dir="ltr">{project.code}</span>
                  {copied ? <Check size={14} className="text-emerald-500" /> : <Copy size={13} />}
                </button>
              )}
            </div>

            <div className="mt-1"><ProductRating productId={project._id} compact initial={project} /></div>

            {/* السعر */}
            <div className="mt-6 rounded-2xl bg-gray-50 p-5 dark:bg-gray-900">
              <div className="text-sm text-gray-500 dark:text-gray-400">{t('product.price')}</div>
              <div className="mt-1"><PriceTag product={project} size="lg" /></div>
              <SaleCountdown product={project} />
              {!hasPrice && <p className="mt-1 text-sm text-gray-500">{t('product.priceOnRequestHint')}</p>}

              {/* الأزرار — الشاشات الكبيرة */}
              <div className="mt-5 hidden flex-wrap items-center gap-3 lg:flex">
                <Quantity value={qty} onChange={setQty} />
                <button onClick={buy} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-primary-600 text-lg font-bold text-white shadow-lg shadow-primary-600/25 transition hover:bg-primary-700">
                  <ShoppingBag size={20} /> {t('product.buy')}
                </button>
                <button onClick={add} className="flex h-12 items-center justify-center gap-2 rounded-xl border border-primary-600 px-5 font-semibold text-primary-600 transition hover:bg-primary-50 dark:text-primary-400 dark:hover:bg-primary-950/40">
                  <ShoppingCart size={18} /> {t('product.addToCart')}
                </button>
              </div>

              {/* الكمية — الجوال */}
              <div className="mt-4 flex items-center justify-between lg:hidden">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-300">{t('product.quantity')}</span>
                <Quantity value={qty} onChange={setQty} />
              </div>
            </div>

            {/* مميزات */}
            <ul className="mt-5 grid grid-cols-3 gap-2 text-center text-[11px] leading-snug sm:gap-3 sm:text-sm">
              {[
                { icon: Sparkles, text: t('product.featureCnc') },
                { icon: Zap, text: t('product.featureFaster') },
                { icon: BadgeCheck, text: t('product.featureQuality') },
              ].map(({ icon: Icon, text }) => (
                <li key={text} className="flex flex-col items-center gap-1.5 rounded-xl border border-gray-100 px-2 py-3 text-gray-600 dark:border-gray-800 dark:text-gray-300">
                  <Icon size={20} className="text-primary-600" /> {text}
                </li>
              ))}
            </ul>

            {/* المواصفات */}
            {specs.length > 0 && (
              <section className="mt-8">
                <h2 className="mb-3 text-lg font-bold text-gray-900 dark:text-white">{t('product.specs')}</h2>
                <dl className="overflow-hidden rounded-2xl border border-gray-100 dark:border-gray-800">
                  {specs.map((s, i) => (
                    <div key={s.label} className={`grid grid-cols-[120px_1fr] gap-4 px-4 py-3 text-sm ${i % 2 ? 'bg-white dark:bg-gray-950' : 'bg-gray-50 dark:bg-gray-900'}`}>
                      <dt className="text-gray-500 dark:text-gray-400">{s.label}</dt>
                      <dd className="font-semibold text-gray-900 dark:text-white">{s.value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}

            {(description || details.length > 0) && (
              <section className="mt-8">
                <h2 className="mb-3 text-lg font-bold text-gray-900 dark:text-white">{t('product.about')}</h2>
                {description && <p className="whitespace-pre-line leading-loose text-gray-600 dark:text-gray-300">{description}</p>}
                {details.length > 0 && (
                  <ul className="mt-4 space-y-2">
                    {details.map((d, i) => (
                      <li key={i} className="flex items-start gap-2 text-gray-700 dark:text-gray-300">
                        <Check size={18} className="mt-0.5 shrink-0 text-emerald-500" /> {d}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}

            <a href={askLink} target="_blank" rel="noopener noreferrer" className="mt-8 flex items-center justify-between gap-3 rounded-2xl border border-green-200 bg-green-50 p-4 text-green-800 transition hover:bg-green-100 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300">
              <span className="flex items-center gap-3">
                <MessageCircle size={22} />
                <span>
                  <span className="block font-bold">{t('product.questionTitle')}</span>
                  <span className="text-sm opacity-80">{t('product.questionText')}</span>
                </span>
              </span>
              <ChevronLeft size={20} className="ltr:rotate-180" />
            </a>
          </div>
        </div>

        <div className="px-4 sm:px-0">
          <SimilarProducts products={related} />
        </div>
      </main>

      {/* شريط الشراء الثابت — الجوال */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur dark:border-gray-800 dark:bg-gray-950/95 lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <div className="min-w-0">
            <div className="text-[11px] text-gray-500">
              {sale.onSale ? <span className="font-bold text-red-600" dir="ltr">-{sale.percent}%</span> : qty > 1 ? `${qty} × ${t('product.price')}` : t('product.price')}
            </div>
            <div className={`truncate font-black text-gray-900 dark:text-white ${hasPrice ? 'text-xl' : 'text-sm'}`}>
              {hasPrice ? formatPrice(sale.final * qty) : t('price.onRequest')}
            </div>
          </div>
          <button onClick={add} className="ms-auto flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-primary-600 text-primary-600 dark:text-primary-400" aria-label={t('product.addToCart')}>
            <ShoppingCart size={20} />
          </button>
          <button onClick={buy} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-primary-600 text-base font-bold text-white shadow-lg shadow-primary-600/25 sm:max-w-[220px]">
            <ShoppingBag size={19} /> {t('product.buy')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductPage;

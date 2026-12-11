// يطابق DEFAULTS في backEnd/services/settings.js — يُستخدم إلى أن تصل الإعدادات من الخادم
export interface HeroSlide {
  title: string;
  subtitle: string;
  description: string;
  badge: string;
  image: string;
  button1: string;
  button2: string;
}

export type TransLang = 'en' | 'de' | 'tr' | 'pt';
/** ترجمات النصوص التي يكتبها المدير (ما لم يُترجم يظهر بالعربية) */
export interface SettingsTranslation {
  contact?: { address?: string; workingHours?: string };
  hero?: { slides?: Partial<Omit<HeroSlide, 'image'>>[] };
  store?: Partial<SiteSettings['store']>;
  footer?: Partial<SiteSettings['footer']>;
  seo?: Partial<SiteSettings['seo']>;
}

export interface SiteSettings {
  contact: { whatsapp: string; phone: string; email: string; address: string; mapUrl: string; workingHours: string };
  social: { instagram: string; facebook: string; tiktok: string; youtube: string; x: string };
  whatsapp: { greeting: string };
  hero: { slides: HeroSlide[] };
  store: { title: string; bestSellersTitle: string; separatorText: string };
  footer: { about: string; copyright: string };
  seo: { title: string; description: string };
  i18n?: Partial<Record<TransLang, SettingsTranslation>>;
}

export const DEFAULT_SETTINGS: SiteSettings = {
  contact: { whatsapp: '201143226557', phone: '+20 114 3226557', email: 'Bob49885@gmail.com', address: 'القاهرة، مصر', mapUrl: '', workingHours: '' },
  social: { instagram: 'https://www.instagram.com/khaledbob29', facebook: 'https://www.facebook.com/share/17yRgJ3aap/', tiktok: '', youtube: '', x: '' },
  whatsapp: { greeting: 'مرحبا باش مهندس خالد' },
  hero: {
    slides: [
      { title: 'KHF Designs', subtitle: 'التصميم الهندسي الدقيق', description: 'رسومات هندسية دقيقة وتفصيلية باستخدام أحدث التقنيات', badge: '10 سنوات خبرة', image: '', button1: 'تواصل معنا', button2: 'المتجر' },
      { title: 'الجودة العالية', subtitle: 'معايير صناعية عالمية', description: 'نلتزم بأعلى معايير الجودة في كل مشروع', badge: '+500 مشروع', image: '', button1: 'تواصل معنا', button2: 'تسوّق الآن' },
      { title: 'الدقة والإتقان', subtitle: 'كل تفصيل مهم', description: 'نهتم بأصغر التفاصيل لتحقيق النتيجة المثالية', badge: '100% رضا العملاء', image: '', button1: 'تواصل معنا', button2: 'تصفّح المتجر' },
      { title: 'الابتكار المستمر', subtitle: 'تقنيات حديثة ومتطورة', description: 'نستخدم أحدث برامج وتقنيات التصميم الهندسي', badge: 'أحدث البرامج', image: '', button1: 'تواصل معنا', button2: 'زر المتجر' },
    ],
  },
  store: { title: 'المتجر', bestSellersTitle: 'الأكثر مبيعاً', separatorText: 'جولة في أحدث مشاريعنا الهندسية. اضغط على أي فئة للانتقال لصفحة المنتجات الخاصة بها.' },
  footer: {
    about: 'تصاميم استثنائية لحياة عصرية. نسعى دائماً لتحقيق التوازن بين الجمال والوظيفة في كل مساحة نلمسها.',
    copyright: 'KHF DESIGNS للتصميم الداخلي. جميع الحقوق محفوظة.',
  },
  seo: {
    title: 'المهندس خالد | تصميم وديكور',
    description: 'المهندس خالد - تصميم هندسي وتنفيذ CNC للخشب والرخام والأكريليك، ديكورات وأثاث بدقة عالية. اطلب عرض سعر الآن.',
  },
};

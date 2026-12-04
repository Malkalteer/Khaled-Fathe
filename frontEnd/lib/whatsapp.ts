import { SITE_URL, WHATSAPP_NUMBER } from './config';
import { DEFAULT_SETTINGS } from './siteSettings';
import { formatPrice } from './format';
import { priceInfo } from './price';

// رقم واتساب والتحية يأتيان من «إعدادات الموقع» في لوحة التحكم
const runtime = {
  number: DEFAULT_SETTINGS.contact.whatsapp || WHATSAPP_NUMBER,
  greeting: DEFAULT_SETTINGS.whatsapp.greeting,
};

export const setWhatsappRuntime = (number?: string, greeting?: string) => {
  const digits = (number || '').replace(/\D/g, '');
  if (digits) runtime.number = digits;
  if (greeting && greeting.trim()) runtime.greeting = greeting.trim();
};

export const whatsappNumber = () => runtime.number;
export const getGreeting = () => runtime.greeting;

export const whatsappLink = (message: string) =>
  `https://wa.me/${runtime.number}${message ? `?text=${encodeURIComponent(message)}` : ''}`;

export const productUrl = (id: string) => `${SITE_URL}/project/${id}`;


/**
 * يحذف الإيموجي والرموز الخاصة: بعض نسخ واتساب (خصوصاً على الكمبيوتر)
 * تعرضها كعلامات استفهام «?» داخل الرسالة.
 */
export const plainText = (value: string) =>
  value
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FE0F}\u{200D}\u{2B00}-\u{2BFF}\u{1F1E6}-\u{1F1FF}]/gu, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();

interface OrderLine {
  _id: string;
  title: string;
  code?: string;
  category?: string;
  quantity: number;
  price?: number;
  salePrice?: number | null;
  saleEnd?: string | null;
}

/** رسالة طلب الشراء من السلة: نص عادي، ولكل منتج رابط يفتح صفحته في الموقع */
export const buildOrderMessage = (items: OrderLine[], total: number) => {
  const hasUnpriced = items.some((i) => !(Number(i.price) > 0));
  const lines: string[] = [plainText(getGreeting()), 'أرغب في شراء المنتجات التالية:', ''];
  items.forEach((item, index) => {
    lines.push(`*${index + 1}) ${plainText(item.title)}*`);
    if (item.code) lines.push(`- كود المنتج: ${plainText(item.code)}`);
    if (item.category) lines.push(`- القسم: ${plainText(item.category)}`);
    lines.push(`- الكمية: ${item.quantity}`);
    const p = priceInfo(item);
    lines.push(p.onSale ? `- السعر: ${formatPrice(p.final)} بدلا من ${formatPrice(p.price)} (خصم ${p.percent}%)` : `- السعر: ${formatPrice(item.price)}`);
    lines.push('- رابط المنتج:');
    lines.push(productUrl(item._id));
    lines.push('');
  });
  if (total > 0) lines.push(`*الإجمالي: ${formatPrice(total)}*${hasUnpriced ? ' + منتجات سعرها عند الطلب' : ''}`, '');
  lines.push('أرجو تأكيد الطلب وطريقة الدفع والتوصيل.', 'شكرا لك');
  return lines.join('\n');
};

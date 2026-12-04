import { SITE_URL, WHATSAPP_NUMBER } from './config';
import { formatPrice } from './format';

export const whatsappLink = (message: string) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

export const productUrl = (id: string) => `${SITE_URL}/project/${id}`;

export const GREETING = 'مرحبا باش مهندس خالد';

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
}

/** رسالة طلب الشراء من السلة: نص عادي، ولكل منتج رابط يفتح صفحته في الموقع */
export const buildOrderMessage = (items: OrderLine[], total: number) => {
  const hasUnpriced = items.some((i) => !(Number(i.price) > 0));
  const lines: string[] = [GREETING, 'أرغب في شراء المنتجات التالية:', ''];
  items.forEach((item, index) => {
    lines.push(`*${index + 1}) ${plainText(item.title)}*`);
    if (item.code) lines.push(`- كود المنتج: ${plainText(item.code)}`);
    if (item.category) lines.push(`- القسم: ${plainText(item.category)}`);
    lines.push(`- الكمية: ${item.quantity}`);
    lines.push(`- السعر: ${formatPrice(item.price)}`);
    lines.push('- رابط المنتج:');
    lines.push(productUrl(item._id));
    lines.push('');
  });
  if (total > 0) lines.push(`*الإجمالي: ${formatPrice(total)}*${hasUnpriced ? ' + منتجات سعرها عند الطلب' : ''}`, '');
  lines.push('أرجو تأكيد الطلب وطريقة الدفع والتوصيل.', 'شكرا لك');
  return lines.join('\n');
};

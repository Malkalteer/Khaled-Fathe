import ar from './ar';
import en from './en';
import de from './de';
import tr from './tr';
import pt from './pt';

type Shape<T> = { [K in keyof T]: T[K] extends string ? string : Shape<T[K]> };
/** بنية القاموس مأخوذة من العربية؛ server: ترجمة رسائل الخادم (المكتوبة بالعربية) */
export type Dict = Shape<typeof ar> & { server?: Record<string, string> };

export const DICTS: Record<'ar' | 'en' | 'de' | 'tr' | 'pt', Dict> = { ar, en, de, tr, pt };

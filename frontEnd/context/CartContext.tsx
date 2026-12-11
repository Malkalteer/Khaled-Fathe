import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useToast } from '../components/ui/Toast';
import { priceInfo } from '../lib/price';
import { t } from '../lib/i18n';

export interface CartItem {
  _id: string;
  title: string;
  /** الاسم بالعربية (للرسالة التي تصل للمدير) */
  titleAr?: string;
  categoryAr?: string;
  code?: string;
  image: string;
  category?: string;
  price?: number;
  /** سعر الخصم وتاريخ انتهائه (إن وُجد) */
  salePrice?: number | null;
  saleEnd?: string | null;
  averageRating?: number;
  userFavorite?: boolean;
  quantity: number;
}

interface CartContextValue {
  cart: CartItem[];
  /** open=true: يفتح السلة مباشرة (زر «شراء»)، وإلا تظهر رسالة صغيرة فقط */
  addToCart: (item: Omit<CartItem, 'quantity'>, options?: { open?: boolean; quantity?: number }) => void;
  total: number;
  removeFromCart: (id: string) => void;
  updateQuantity: (id: string, delta: number) => void;
  clearCart: () => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
}

const STORAGE_KEY = 'khaled_cart';
const CartContext = createContext<CartContextValue | null>(null);

const readCart = (): CartItem[] => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    // دعم الصيغة القديمة (id / name / imgUrl)
    return Array.isArray(saved)
      ? saved
          .map((i: any) => ({
            _id: i._id || i.id,
            title: i.title || i.name || '',
            code: typeof i.code === 'string' ? i.code : undefined,
            titleAr: typeof i.titleAr === 'string' ? i.titleAr : undefined,
            categoryAr: typeof i.categoryAr === 'string' ? i.categoryAr : undefined,
            image: i.image || i.imgUrl || i.img || '',
            category: typeof i.category === 'string' ? i.category : undefined,
            price: Number(i.price) || 0,
            salePrice: Number(i.salePrice) > 0 ? Number(i.salePrice) : null,
            saleEnd: typeof i.saleEnd === 'string' ? i.saleEnd : null,
            averageRating: i.averageRating,
            userFavorite: i.userFavorite,
            quantity: Math.max(1, Number(i.quantity) || 1),
          }))
          .filter((i: CartItem) => i._id)
      : [];
  } catch {
    return [];
  }
};

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cart, setCart] = useState<CartItem[]>(readCart);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const toast = useToast();

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch {
      /* ignore */
    }
  }, [cart]);

  const addToCart = useCallback((item: Omit<CartItem, 'quantity'>, options: { open?: boolean; quantity?: number } = {}) => {
    const qty = Math.max(1, Math.min(99, Math.round(options.quantity || 1)));
    setCart((prev) => {
      const exists = prev.find((i) => i._id === item._id);
      if (exists) {
        // في الشراء المباشر بدون كمية محددة لا نزيد الكمية إذا كان المنتج موجوداً أصلاً في السلة
        if (options.open && !options.quantity) return prev;
        return prev.map((i) => (i._id === item._id ? { ...i, ...item, quantity: Math.min(99, i.quantity + qty) } : i));
      }
      return [...prev, { ...item, quantity: qty }];
    });
    if (options.open) setIsCartOpen(true);
    else toast.success(qty > 1 ? t('cart.addedQty', { n: qty, title: item.title }) : t('cart.added', { title: item.title }));
  }, [toast]);

  const removeFromCart = useCallback((id: string) => setCart((prev) => prev.filter((i) => i._id !== id)), []);

  const updateQuantity = useCallback((id: string, delta: number) => {
    setCart((prev) =>
      prev.flatMap((i) => {
        if (i._id !== id) return [i];
        const quantity = i.quantity + delta;
        return quantity > 0 ? [{ ...i, quantity }] : [];
      })
    );
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  // السعر الفعلي (بعد الخصم إن كان ما زال سارياً)
  const total = useMemo(() => cart.reduce((sum, i) => sum + priceInfo(i).final * i.quantity, 0), [cart]);

  const value = useMemo(
    () => ({ cart, addToCart, removeFromCart, updateQuantity, clearCart, isCartOpen, setIsCartOpen, total }),
    [cart, addToCart, removeFromCart, updateQuantity, clearCart, isCartOpen, total]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
};

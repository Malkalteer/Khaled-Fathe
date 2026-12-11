import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { t, getLang, langInfo } from '../lib/i18n';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

interface Props {
  images: string[];
  index: number;
  title: string;
  onClose: () => void;
  onChange: (index: number) => void;
}

/** عارض الصور بملء الشاشة: أسهم، سحب بالإصبع، Esc للإغلاق */
const Lightbox: React.FC<Props> = ({ images, index, title, onClose, onChange }) => {
  const touchX = useRef<number | null>(null);
  const go = (delta: number) => onChange((index + delta + images.length) % images.length);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      // في الواجهة العربية: السهم الأيسر = التالي
      const rtl = langInfo(getLang()).dir === 'rtl';
      if (e.key === 'ArrowLeft') go(rtl ? 1 : -1);
      if (e.key === 'ArrowRight') go(rtl ? -1 : 1);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  });

  // يُرسم مباشرة داخل body حتى لا يتأثر بأي عنصر sticky أو transform في الصفحة
  return createPortal(
    <div className="fixed inset-0 z-[95] flex flex-col bg-black/95 animate-fade-in" role="dialog" aria-modal="true" aria-label={t('gallery.imagesOf', { title })}>
      <div className="flex items-center justify-between p-4 text-white">
        <span className="text-sm tabular-nums text-white/70" dir="ltr">{index + 1} / {images.length}</span>
        <button onClick={onClose} className="rounded-full bg-white/10 p-2.5 hover:bg-white/20" aria-label={t('common.close')}>
          <X size={22} />
        </button>
      </div>
      <div
        className="relative flex min-h-0 flex-1 items-center justify-center px-2 pb-4"
        onClick={(e) => e.target === e.currentTarget && onClose()}
        onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => {
          if (touchX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          if (Math.abs(dx) > 50) go((dx > 0 ? 1 : -1) * (langInfo(getLang()).dir === 'rtl' ? 1 : -1));
          touchX.current = null;
        }}
      >
        <img key={index} src={images[index]} alt={t('gallery.imageN', { title, n: index + 1 })} className="max-h-full max-w-full select-none object-contain animate-image-in" draggable={false} />
        {images.length > 1 && (
          <>
            <button onClick={() => go(-1)} className="absolute start-3 hidden h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:flex" aria-label="الصورة السابقة"><ChevronRight /></button>
            <button onClick={() => go(1)} className="absolute end-3 hidden h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:flex" aria-label="الصورة التالية"><ChevronLeft /></button>
          </>
        )}
      </div>
      {images.length > 1 && (
        <div className="flex justify-center gap-2 overflow-x-auto px-4 pb-5">
          {images.map((img, i) => (
            <button key={img + i} onClick={() => onChange(i)} className={`h-16 w-[52px] shrink-0 overflow-hidden rounded-lg transition ${i === index ? 'ring-2 ring-white' : 'opacity-50 hover:opacity-90'}`} aria-label={`الصورة ${i + 1}`}>
              <img src={img} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>,
    document.body
  );
};

export default Lightbox;

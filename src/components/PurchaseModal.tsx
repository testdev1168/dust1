import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, X } from 'lucide-react';
import type { Product } from '../data/airQuality';
import { MaskIllustration } from './MaskIllustration';

interface PurchaseModalProps {
  product: Product | null;
  onClose: () => void;
}

export function PurchaseModal({ product, onClose }: PurchaseModalProps) {
  useEffect(() => {
    if (!product) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [product, onClose]);

  if (!product) return null;
  const query = encodeURIComponent(product.query);

  return (
    <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.section className="purchase-modal glass-card" role="dialog" aria-modal="true" aria-labelledby="purchase-title" initial={{ opacity: 0, y: 60, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 50, scale: 0.97 }} transition={{ type: 'spring', stiffness: 380, damping: 32 }} onClick={(event) => event.stopPropagation()}>
        <button type="button" className="modal-close icon-button" onClick={onClose} aria-label="닫기"><X size={19} /></button>
        <MaskIllustration className="modal-mask" variant={product.id === 'kf94' ? 'KF94' : 'KF80'} />
        <span className="eyebrow">최저가 비교</span>
        <h2 id="purchase-title">{product.name} <small>({product.count}매)</small></h2>
        <p className="modal-price">₩{product.price.toLocaleString('ko-KR')} <span>장당 ₩{product.unitPrice}</span></p>
        <div className="purchase-links">
          <a href={`https://www.coupang.com/np/search?q=${query}`} target="_blank" rel="noreferrer" className="purchase-link coupang">
            <span>쿠팡</span><ArrowUpRight size={18} />
          </a>
          <a href={`https://search.shopping.naver.com/search/all?query=${query}`} target="_blank" rel="noreferrer" className="purchase-link naver">
            <span>네이버</span><ArrowUpRight size={18} />
          </a>
        </div>
      </motion.section>
    </motion.div>
  );
}

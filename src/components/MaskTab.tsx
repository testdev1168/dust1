import { motion } from 'framer-motion';
import { ArrowRight, Bell, Minus, Plus, TriangleAlert } from 'lucide-react';
import { PRODUCTS, type Product, type Recommendation } from '../data/airQuality';
import { MaskIllustration } from './MaskIllustration';

interface MaskTabProps {
  inventory: number;
  onInventoryChange: (value: number) => void;
  recommendation: Recommendation;
  onBuy: (product: Product) => void;
  onNotifications: () => void;
}

export function MaskTab({ inventory, onInventoryChange, recommendation, onBuy, onNotifications }: MaskTabProps) {
  return (
    <section className="tab-page mask-tab">
      <header className="tab-header">
        <h1>마스크</h1>
        <button type="button" className="icon-button notification-button" onClick={onNotifications} aria-label="알림 설정"><Bell size={19} /><i /></button>
      </header>
      <div className="filter-chip">전체 · 성인용 · 아동용</div>

      <section className="inventory-card glass-card">
        <div className="card-title"><span>내 마스크 재고</span>{inventory <= 3 && <TriangleAlert size={15} className="warning-icon" />}</div>
        <div className="inventory-content">
          <MaskIllustration className="inventory-mask" variant={recommendation.mask ?? 'KF94'} />
          <div className="inventory-info">
            <strong>{inventory}<small> / 10개</small></strong>
            <div className="inventory-gauge"><motion.i animate={{ width: `${inventory * 10}%` }} transition={{ type: 'spring', stiffness: 240, damping: 25 }} /></div>
            <span className={inventory <= 3 ? 'low-stock' : ''}>{inventory <= 3 ? 'KF94 마스크 부족' : '재고 충분'}</span>
          </div>
          <div className="inventory-actions">
            <motion.button whileTap={{ scale: 0.88 }} type="button" onClick={() => onInventoryChange(Math.max(0, inventory - 1))} disabled={inventory === 0} aria-label="재고 감소"><Minus size={19} /></motion.button>
            <motion.button whileTap={{ scale: 0.88 }} type="button" onClick={() => onInventoryChange(Math.min(10, inventory + 1))} disabled={inventory === 10} aria-label="재고 증가"><Plus size={19} /></motion.button>
          </div>
        </div>
      </section>

      <div className="section-heading"><h2>추천 상품</h2><span>{recommendation.mask ?? '환기 O'}</span></div>
      <section className="product-grid">
        {PRODUCTS.map((product) => {
          const recommended = recommendation.mask?.toLowerCase() === product.id;
          return (
            <motion.article layout key={product.id} className={`product-card glass-card ${recommended ? 'recommended' : ''}`}>
              {recommended && <span className="recommend-chip">추천</span>}
              <div className="product-visual"><MaskIllustration variant={product.id === 'kf94' ? 'KF94' : 'KF80'} /><i /></div>
              <h3>{product.name} <small>({product.count}매)</small></h3>
              <strong className="product-price">₩{product.price.toLocaleString('ko-KR')}</strong>
              <span className="unit-price">장당 {product.unitPrice}원</span>
              <button type="button" className="metal-button" onClick={() => onBuy(product)}>최저가 <ArrowRight size={15} /></button>
            </motion.article>
          );
        })}
      </section>

      <button type="button" className="promo-card glass-card" onClick={() => onBuy(PRODUCTS[0])}>
        <span className="promo-icons"><MaskIllustration /><MaskIllustration /></span>
        <strong>미세먼지 특가 · 정기배송</strong>
        <span>자세히 보기 <ArrowRight size={13} /></span>
      </button>
    </section>
  );
}

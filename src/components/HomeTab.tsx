import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AppWindow, ArrowRight, Bell, ChevronDown, MapPin, PersonStanding, TriangleAlert, VenetianMask, Wind, type LucideIcon } from 'lucide-react';
import { AIR_LEVEL_CONFIG, PRODUCTS, type AirLevel, type HomeLocation, type Product, type Recommendation } from '../data/airQuality';
import { AirChart } from './AirChart';
import { MaskIllustration } from './MaskIllustration';
import { ThemeSwitcher } from './ThemeSwitcher';

interface HomeTabProps {
  location: HomeLocation;
  locations: HomeLocation[];
  value: number;
  level: AirLevel;
  recommendation: Recommendation;
  inventory: number;
  forecast: { label: string; value: number }[];
  onPreviewChange: (level: AirLevel) => void;
  onAuto: () => void;
  onLocationChange: (id: string) => void;
  onBuy: (product: Product) => void;
  onNotifications: () => void;
}

function ActivityCard({ icon: Icon, label, enabled }: { icon: LucideIcon; label: string; enabled: boolean }) {
  return (
    <motion.div className="activity-card glass-card" whileTap={{ scale: 0.97 }}>
      <i className={`status-dot ${enabled ? 'positive' : 'negative'}`} />
      <Icon size={31} strokeWidth={1.45} />
      <span>{label}</span>
    </motion.div>
  );
}

export function HomeTab({
  location,
  locations,
  value,
  level,
  recommendation,
  inventory,
  forecast,
  onPreviewChange,
  onAuto,
  onLocationChange,
  onBuy,
  onNotifications,
}: HomeTabProps) {
  const [locationOpen, setLocationOpen] = useState(false);
  const product = PRODUCTS.find((item) => item.id === (recommendation.mask === 'KF80' ? 'kf80' : 'kf94')) ?? PRODUCTS[0];
  const config = AIR_LEVEL_CONFIG[level];
  const exerciseLabel = recommendation.exercise ? '운동 O' : recommendation.outdoor ? '운동 X' : '외출 X';

  return (
    <section className="tab-page home-tab">
      <header className="tab-header home-header">
        <div className="location-switcher">
          <button type="button" className="location-button" onClick={() => setLocationOpen((current) => !current)} aria-expanded={locationOpen}>
            <MapPin size={18} strokeWidth={1.7} />
            <span>{location.name}</span>
            <ChevronDown size={13} className={locationOpen ? 'rotate-180' : ''} />
          </button>
          <AnimatePresence>
            {locationOpen && (
              <motion.div className="location-menu glass-card" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                {locations.map((item) => (
                  <button type="button" key={item.id} className={item.id === location.id ? 'selected' : ''} onClick={() => { onLocationChange(item.id); setLocationOpen(false); }}>
                    <MapPin size={14} /><span>{item.name}</span><small>{item.value}</small>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <div className="header-actions">
          <ThemeSwitcher value={level} onChange={onPreviewChange} onAuto={onAuto} />
          <button type="button" className="icon-button notification-button" onClick={onNotifications} aria-label="알림 설정">
            <Bell size={19} strokeWidth={1.7} /><i />
          </button>
        </div>
      </header>

      <section className="hero" aria-label={`현재 미세먼지 ${value}`}>
        <div className="hero-label" style={{ color: config.color }}><span>PM2.5</span><i style={{ background: config.color }} />{config.label}</div>
        <motion.div key={`${location.id}-${value}`} className="hero-number" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>{value}</motion.div>
        <div className="hero-unit">㎍/m³</div>
        <div className="air-scale" aria-hidden="true">
          <div className="scale-segments"><i /><i /><i /><i /></div>
          <span className="scale-marker" style={{ left: `${Math.min(100, Math.max(0, value))}%` }}><i style={{ background: config.color, boxShadow: `0 0 14px ${config.color}` }} /></span>
          <div className="scale-labels"><span style={{ left: '0%' }}>0</span><span style={{ left: '15%' }}>15</span><span style={{ left: '35%' }}>35</span><span style={{ left: '75%' }}>75</span></div>
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={recommendation.mask ?? 'clear'} className="mask-badge" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}>
            {recommendation.mask ? <VenetianMask size={17} /> : <Wind size={17} />}
            <strong>{recommendation.mask ? `${recommendation.mask} ${level === 'bad' || level === 'very-bad' ? '필수' : '추천'}` : '환기 O'}</strong>
          </motion.div>
        </AnimatePresence>
      </section>

      <section className="home-bento">
        <div className="chart-card glass-card">
          <div className="card-title"><span>시간별 예보</span><small>PM2.5</small></div>
          <AirChart data={forecast} />
        </div>
        <ActivityCard icon={AppWindow} label={recommendation.ventilation ? '환기 O' : '환기 X'} enabled={recommendation.ventilation} />
        <ActivityCard icon={PersonStanding} label={exerciseLabel} enabled={recommendation.exercise} />
      </section>

      {recommendation.mask ? (
        <section className="commerce-card glass-card">
          <MaskIllustration className="commerce-mask" variant={recommendation.mask} />
          <div className="commerce-info">
            <strong>{recommendation.mask} 마스크</strong>
            <div className="mini-gauge"><i style={{ width: `${inventory * 10}%` }} /></div>
            <span className={inventory <= 3 ? 'low-stock' : ''}><TriangleAlert size={12} />재고 {inventory}/10</span>
          </div>
          <button type="button" className="metal-button" onClick={() => onBuy(product)}>최저가 <ArrowRight size={16} /></button>
        </section>
      ) : (
        <section className="clear-card glass-card"><Wind size={25} /><strong>환기 O</strong><span>외출 O</span></section>
      )}
    </section>
  );
}

import { useMemo, useState, type CSSProperties, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, SlidersHorizontal, VenetianMask } from 'lucide-react';
import { AIR_LEVEL_CONFIG, getAirLevel, getForecastValue, getRecommendation, type RegionAirQuality, type UserType } from '../data/airQuality';

const LAND_PATH = 'M150 74L172 62L194 74L211 70L230 92L246 116L254 142L275 164L282 192L296 218L286 244L299 271L290 300L300 326L282 348L272 378L250 396L232 422L205 438L181 434L161 454L137 448L116 432L88 428L72 407L82 384L66 365L80 341L70 316L88 294L82 266L99 244L94 218L111 198L107 172L126 151L124 124L142 108Z';
const NORTH_PATH = 'M105 0H288L282 42L254 62L230 92L211 70L194 74L172 62L150 74L124 64L107 42Z';

export function MapTab({ regions, userType }: { regions: RegionAirQuality[]; userType: UserType }) {
  const [selectedId, setSelectedId] = useState('seoul');
  const [hour, setHour] = useState(0);
  const [query, setQuery] = useState('');
  const [wind, setWind] = useState(true);
  const forecastRegions = useMemo(() => regions.map((region) => ({ ...region, currentValue: getForecastValue(region, hour) })), [regions, hour]);
  const selected = forecastRegions.find((region) => region.id === selectedId) ?? forecastRegions[0];
  const results = query.trim() ? regions.filter((region) => region.name.includes(query.trim())) : [];

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    if (results[0]) {
      setSelectedId(results[0].id);
      setQuery('');
    }
  };

  if (!selected) return null;
  const recommendation = getRecommendation(selected.currentValue, userType);
  const selectedColor = AIR_LEVEL_CONFIG[getAirLevel(selected.currentValue)].color;

  return (
    <section className="tab-page map-tab">
      <header className="map-header">
        <form className="map-search glass-card" onSubmit={submitSearch}>
          <Search size={18} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="지역 검색" aria-label="지역 검색" />
          {query && <button type="button" className="search-clear" onClick={() => setQuery('')} aria-label="검색 지우기">×</button>}
        </form>
        <button type="button" className={`icon-button glass-card ${wind ? 'active' : ''}`} onClick={() => setWind((current) => !current)} aria-label="바람 표시" aria-pressed={wind}><SlidersHorizontal size={19} /></button>
        <AnimatePresence>
          {results.length > 0 && (
            <motion.div className="search-results glass-card" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
              {results.map((region) => <button type="button" key={region.id} onClick={() => { setSelectedId(region.id); setQuery(''); }}><span>{region.name}</span><small>{getForecastValue(region, hour)}</small></button>)}
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <div className="map-canvas">
        <svg className="korea-map" viewBox="0 0 360 520" preserveAspectRatio="none" role="img" aria-label="전국 미세먼지 지도">
          <defs>
            <linearGradient id="land-gradient" x1="0" y1="0" x2="1" y2="1">
              <stop stopColor="#3B3D3D" stopOpacity=".72" />
              <stop offset="1" stopColor="#1D2224" stopOpacity=".9" />
            </linearGradient>
            <filter id="map-blur" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="14" /></filter>
            <filter id="marker-glow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="4" result="blur" /><feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
            {forecastRegions.map((region) => {
              const color = AIR_LEVEL_CONFIG[getAirLevel(region.currentValue)].color;
              return <radialGradient id={`heat-${region.id}`} key={region.id}><stop offset="0%" stopColor={color} stopOpacity=".82" /><stop offset="45%" stopColor={color} stopOpacity=".34" /><stop offset="100%" stopColor={color} stopOpacity="0" /></radialGradient>;
            })}
          </defs>
          <path d={NORTH_PATH} fill="#24282A" fillOpacity=".42" stroke="#777" strokeOpacity=".16" />
          <path d={LAND_PATH} fill="url(#land-gradient)" stroke="#8B8D8C" strokeOpacity=".38" strokeWidth="1.2" />
          <g className="map-borders" fill="none" stroke="#A4A6A4" strokeOpacity=".18" strokeWidth=".8">
            <path d="M126 151L161 168L194 154L230 172L282 192M107 172L148 202L184 194L224 218L286 244M99 244L140 250L176 236L218 262L290 300M88 294L132 306L164 282L208 304L282 348M80 341L126 342L164 330L208 352L272 378M116 432L148 392L181 434M148 392L164 330L208 304L238 326L250 396M184 194L164 236L164 282M224 218L208 262L208 304" />
            <path d="M142 108L161 168L148 202L140 250L132 306L126 342L148 392M230 92L224 142L224 218L218 262L238 326" />
          </g>
          <g filter="url(#map-blur)">
            {forecastRegions.map((region) => <circle key={region.id} cx={region.x} cy={region.y} r={region.id === 'jeju' ? 38 : 62} fill={`url(#heat-${region.id})`} />)}
          </g>
          <path d="M112 466C126 454 151 456 163 468C151 482 126 486 112 466Z" fill="#303536" stroke="#888" strokeOpacity=".35" />
          {wind && (
            <g className="wind-streams" fill="none" stroke="var(--accent)" strokeWidth="1.2" strokeLinecap="round">
              {Array.from({ length: 12 }, (_, index) => {
                const y = 120 + index * 27;
                return <path key={index} d={`M-50 ${y} C70 ${y - 24}, 190 ${y + 22}, 410 ${y - 8}`} style={{ animationDelay: `${-index * 0.7}s` }} />;
              })}
            </g>
          )}
        </svg>

        {forecastRegions.map((region) => {
          const color = AIR_LEVEL_CONFIG[getAirLevel(region.currentValue)].color;
          return (
            <button
              type="button"
              key={region.id}
              className={`map-marker ${selected.id === region.id ? 'selected' : ''}`}
              style={{ left: `${(region.x / 360) * 100}%`, top: `${(region.y / 520) * 100}%` }}
              onClick={() => setSelectedId(region.id)}
              aria-label={`${region.name} ${region.currentValue}`}
            >
              <i style={{ background: color, boxShadow: `0 0 12px ${color}` }} />
              <span><strong>{region.name}</strong><small style={{ color }}>{region.currentValue}</small></span>
            </button>
          );
        })}

        <AnimatePresence mode="wait">
          <motion.div
            key={`${selected.id}-${hour}`}
            className="map-popup glass-card"
            style={{ left: `${Math.min(72, Math.max(28, (selected.x / 360) * 100))}%`, top: `${(selected.y / 520) * 100}%` }}
            initial={{ opacity: 0, y: 8, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
          >
            <span><strong>{selected.name}</strong><small>{selected.currentValue}</small></span>
            <i style={{ background: selectedColor }} />
            <span className="popup-mask"><VenetianMask size={13} />{recommendation.mask ?? '환기 O'}</span>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="forecast-slider glass-card">
        <div className="card-title"><span>시간별 예보</span><small>{hour === 0 ? '지금' : `+${hour}h`}</small></div>
        <input type="range" min="0" max="24" step="3" value={hour} onChange={(event) => setHour(Number(event.target.value))} aria-label="예보 시간" style={{ '--range-progress': `${(hour / 24) * 100}%` } as CSSProperties} />
        <div className="slider-labels">{[0, 3, 6, 12, 18, 24].map((item) => <span key={item} className={hour === item ? 'active' : ''}>{item === 0 ? '지금' : `+${item}h`}</span>)}</div>
      </div>
    </section>
  );
}

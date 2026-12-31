import { useMemo, useState, type CSSProperties, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MapPin, Search, SlidersHorizontal, VenetianMask } from 'lucide-react';
import { AIR_LEVEL_CONFIG, getAirLevel, getForecastValue, getRecommendation, type RegionAirQuality, type UserType } from '../data/airQuality';
import { MAP_VIEW, SOUTH_KOREA_COUNTIES, SOUTH_KOREA_PROVINCES } from '../data/koreaGeo';
import { NORTH_KOREA_PATH } from '../data/koreaPeninsulaNorth';

const pseudoRandom = (seed: number) => {
  const raw = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return raw - Math.floor(raw);
};

const WIND_STREAKS = Array.from({ length: 30 }, (_, index) => ({
  x: -60 + pseudoRandom(index + 1) * 470,
  y: 30 + pseudoRandom(index + 7) * 470,
  length: 14 + pseudoRandom(index + 13) * 54,
  opacity: 0.2 + pseudoRandom(index + 19) * 0.55,
  duration: 7 + pseudoRandom(index + 29) * 7,
  delay: -pseudoRandom(index + 37) * 14,
}));

const HEAT_RADIUS: Record<string, number> = { jeju: 54, chuncheon: 70 };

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
        <svg className="korea-map" viewBox={`0 0 ${MAP_VIEW.width} ${MAP_VIEW.height}`} preserveAspectRatio="none" role="img" aria-label="전국 미세먼지 지도">
          <defs>
            <linearGradient id="land-gradient" x1="0" y1="0" x2="0.35" y2="1">
              <stop stopColor="#4A5154" stopOpacity=".82" />
              <stop offset=".46" stopColor="#2E3538" stopOpacity=".9" />
              <stop offset="1" stopColor="#191F22" stopOpacity=".96" />
            </linearGradient>
            <linearGradient id="context-gradient" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#2A3033" stopOpacity=".5" />
              <stop offset="1" stopColor="#171C1F" stopOpacity=".62" />
            </linearGradient>
            <filter id="heat-soft" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="11" /></filter>
            <filter id="map-blur" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="16" /></filter>
            <filter id="marker-glow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="4" result="blur" /><feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
            <filter id="terrain-relief" x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence type="fractalNoise" baseFrequency="0.019" numOctaves="5" seed="9" result="noise" />
              <feDiffuseLighting in="noise" lightingColor="#B9C2BE" surfaceScale="2.6" diffuseConstant="1">
                <feDistantLight azimuth="318" elevation="56" />
              </feDiffuseLighting>
            </filter>
            <clipPath id="land-clip">
              <path d={NORTH_KOREA_PATH} />
              {SOUTH_KOREA_PROVINCES.map((province) => <path key={province.name} d={province.path} />)}
            </clipPath>
            {forecastRegions.map((region) => {
              const color = AIR_LEVEL_CONFIG[getAirLevel(region.currentValue)].color;
              return <radialGradient id={`heat-${region.id}`} key={region.id}><stop offset="0%" stopColor={color} stopOpacity=".62" /><stop offset="42%" stopColor={color} stopOpacity=".26" /><stop offset="100%" stopColor={color} stopOpacity="0" /></radialGradient>;
            })}
          </defs>

          <path className="map-context" d={NORTH_KOREA_PATH} fill="url(#context-gradient)" stroke="#8E9497" strokeOpacity=".2" strokeWidth=".7" />
          <g className="map-land">
            {SOUTH_KOREA_PROVINCES.map((province) => (
              <path key={province.name} d={province.path} fill="url(#land-gradient)" stroke="#9AA1A0" strokeOpacity=".34" strokeWidth=".65" strokeLinejoin="round" />
            ))}
          </g>
          <g className="map-terrain" clipPath="url(#land-clip)" aria-hidden="true">
            <rect x="-20" y="-20" width={MAP_VIEW.width + 40} height={MAP_VIEW.height + 40} filter="url(#terrain-relief)" />
          </g>
          <path className="map-counties" d={SOUTH_KOREA_COUNTIES} />

          <g className="map-heat" filter="url(#heat-soft)">
            {forecastRegions.map((region) => (
              <circle key={region.id} cx={region.x} cy={region.y} r={HEAT_RADIUS[region.id] ?? 92} fill={`url(#heat-${region.id})`} />
            ))}
          </g>

          {wind && (
            <g className="map-wind" aria-hidden="true">
              {WIND_STREAKS.map((streak, index) => (
                <line
                  key={index}
                  className="wind-streak"
                  x1={streak.x}
                  y1={streak.y}
                  x2={streak.x + streak.length}
                  y2={streak.y - streak.length * 0.36}
                  style={{ animationDuration: `${streak.duration}s`, animationDelay: `${streak.delay}s`, '--wind-opacity': streak.opacity } as CSSProperties}
                />
              ))}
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
              style={{ left: `${(region.x / MAP_VIEW.width) * 100}%`, top: `${(region.y / MAP_VIEW.height) * 100}%` }}
              onClick={() => setSelectedId(region.id)}
              aria-label={`${region.name} ${region.currentValue}`}
            >
              <span className="marker-head"><i style={{ background: color, boxShadow: `0 0 12px ${color}` }} /><strong>{region.name}</strong></span>
              <small style={{ color }}>{region.currentValue}</small>
            </button>
          );
        })}

        <AnimatePresence mode="wait">
          <motion.div
            key={`${selected.id}-${hour}`}
            className="map-popup glass-card"
            style={{ left: `${Math.min(72, Math.max(28, (selected.x / MAP_VIEW.width) * 100))}%`, top: `${(selected.y / MAP_VIEW.height) * 100}%` }}
            initial={{ opacity: 0, y: 8, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
          >
            <span className="popup-head"><MapPin size={11} strokeWidth={2} />{selected.name}</span>
            <span className="popup-body"><b style={{ color: selectedColor }}>{selected.currentValue}</b><em>·</em><span className="popup-mask"><VenetianMask size={12} />{recommendation.mask ?? '환기 O'}</span></span>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="forecast-slider glass-card">
        <div className="card-title"><span>시간별 대기 이동 예측</span><small>{hour === 0 ? '지금' : `+${hour}h`}</small></div>
        <input type="range" min="0" max="24" step="3" value={hour} onChange={(event) => setHour(Number(event.target.value))} aria-label="예보 시간" style={{ '--range-progress': `${(hour / 24) * 100}%` } as CSSProperties} />
        <div className="slider-labels">{[0, 3, 6, 12, 18, 24].map((item) => <span key={item} className={hour === item ? 'active' : ''}>{item === 0 ? '지금' : `+${item}h`}</span>)}</div>
      </div>
    </section>
  );
}

import { useMemo, useState, type CSSProperties, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MapPin, Search, SlidersHorizontal, VenetianMask } from 'lucide-react';
import { AIR_LEVEL_CONFIG, getAirLevel, getForecastValue, getRecommendation, type RegionAirQuality, type UserType } from '../data/airQuality';
import { MAP_TRANSFORM_ATTR, MAP_VIEW, NORTH_KOREA_PATH, SOUTH_KOREA_PROVINCES, toMapView } from '../data/koreaGeo';

const SLIDER_STOPS = [0, 3, 6, 12, 18, 24];

function getMapColor(value: number): string {
  const level = getAirLevel(value);
  return level === 'very-bad' ? '#FB923C' : AIR_LEVEL_CONFIG[level].color;
}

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
  const selectedColor = getMapColor(selected.currentValue);
  const selectedPoint = toMapView(selected.x, selected.y);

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
            <linearGradient id="land-gradient" x1="0" y1="0" x2="1" y2="1">
              <stop stopColor="#303536" stopOpacity=".78" />
              <stop offset="1" stopColor="#171C1E" stopOpacity=".94" />
            </linearGradient>
            <filter id="land-texture" x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence type="fractalNoise" baseFrequency=".065 .12" numOctaves="3" seed="12" result="noise" />
              <feColorMatrix in="noise" type="saturate" values="0" result="mono" />
              <feComponentTransfer in="mono" result="faint">
                <feFuncA type="linear" slope=".2" />
              </feComponentTransfer>
              <feComposite in="faint" in2="SourceGraphic" operator="in" result="texture" />
              <feBlend in="SourceGraphic" in2="texture" mode="soft-light" />
            </filter>
            <filter id="map-blur" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="6" /></filter>
            {forecastRegions.map((region) => {
              const color = getMapColor(region.currentValue);
              return <radialGradient id={`heat-${region.id}`} key={region.id}><stop offset="0%" stopColor={color} stopOpacity=".72" /><stop offset="38%" stopColor={color} stopOpacity=".22" /><stop offset="100%" stopColor={color} stopOpacity="0" /></radialGradient>;
            })}
          </defs>
          <g transform={MAP_TRANSFORM_ATTR}>
            <path d={NORTH_KOREA_PATH} fill="url(#land-gradient)" fillOpacity=".48" opacity=".52" stroke="#777" strokeOpacity=".14" strokeWidth=".5" filter="url(#land-texture)" />
            <g className="map-land">
              <g filter="url(#land-texture)">
                {SOUTH_KOREA_PROVINCES.map((province) => (
                  <path key={province.name} d={province.path} fill="url(#land-gradient)" stroke="#8B9494" strokeOpacity=".32" strokeWidth=".5" strokeLinejoin="round" />
                ))}
              </g>
            </g>
          </g>
          <g transform={MAP_TRANSFORM_ATTR}>
            <g filter="url(#map-blur)" opacity=".48">
              {forecastRegions.map((region) => <circle key={region.id} cx={region.x} cy={region.y} r={region.id === 'jeju' ? 20 : 32} fill={`url(#heat-${region.id})`} />)}
            </g>
            <g opacity=".34">
              {forecastRegions.map((region) => <circle key={region.id} cx={region.x} cy={region.y} r={region.id === 'jeju' ? 10 : 16} fill={`url(#heat-${region.id})`} />)}
            </g>
          </g>
          {wind && (
            <g className="wind-streams" fill="none" stroke="#D99A55" strokeWidth=".65" strokeLinecap="round">
              {Array.from({ length: 14 }, (_, index) => {
                const y = 160 + index * 20;
                const endX = 210 + (index % 5) * 18;
                return <path key={index} d={`M ${-45 + (index % 4) * 14} ${y} C 35 ${y - 30}, 135 ${y + 16}, ${endX} ${y - 24}`} style={{ animationDelay: `${-index * 0.37}s`, animationDuration: `${5 + (index % 4) * 0.7}s`, strokeOpacity: 0.12 + (index % 3) * 0.04 }} />;
              })}
            </g>
          )}
        </svg>

        {forecastRegions.map((region) => {
          const color = getMapColor(region.currentValue);
          const point = toMapView(region.x, region.y);
          return (
            <button
              type="button"
              key={region.id}
              className={`map-marker ${selected.id === region.id ? 'selected' : ''}`}
              style={{ left: `${(point.x / MAP_VIEW.width) * 100}%`, top: `${(point.y / MAP_VIEW.height) * 100}%` }}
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
            data-region={selected.id}
            style={{ left: `${Math.min(82, Math.max(18, (selectedPoint.x / MAP_VIEW.width) * 100))}%`, top: `${(selectedPoint.y / MAP_VIEW.height) * 100}%`, borderColor: `${selectedColor}55` }}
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
        <div className="slider-labels">{SLIDER_STOPS.map((item) => <span key={item} className={hour === item ? 'active' : ''} style={{ left: `${(item / 24) * 100}%`, transform: item === 0 ? 'none' : item === 24 ? 'translateX(-100%)' : 'translateX(-50%)' }}>{item === 0 ? '지금' : `+${item}h`}</span>)}</div>
      </div>
    </section>
  );
}

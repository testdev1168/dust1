import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MapPin, Search, SlidersHorizontal, VenetianMask } from 'lucide-react';
import { AIR_LEVEL_CONFIG, getAirLevel, getForecastValue, getRecommendation, type AirLevel, type RegionAirQuality, type UserType } from '../data/airQuality';
import { NORTH_KOREA_PATH, SOUTH_KOREA_PROVINCES, createMapBox, toPercent } from '../data/koreaGeo';

const FALLBACK_ASPECT = 0.53;

const HEAT_COLOR: Record<AirLevel, string> = {
  good: '#38BDF8',
  moderate: '#34D399',
  bad: '#F59E0B',
  'very-bad': '#F97316',
};

const heatOpacity = (level: AirLevel) => (level === 'very-bad' ? .9 : level === 'bad' ? .52 : .42);
const heatRadius = (value: number) => 12 + value * 0.5;

const RAY_ANGLES = Array.from({ length: 11 }, (_, index) => 146 + index * 13.5);

const WIND_STREAKS = Array.from({ length: 10 }, (_, index) => {
  const y = 288 + index * 6.2;
  const x = 100 + (index % 4) * 9;
  return { d: `M${x} ${y} Q${x + 22} ${y - 11} ${x + 46} ${y - 3}`, delay: -index * 0.58 };
});

export function MapTab({ regions, userType }: { regions: RegionAirQuality[]; userType: UserType }) {
  const [selectedId, setSelectedId] = useState('seoul');
  const [hour, setHour] = useState(0);
  const [query, setQuery] = useState('');
  const [wind, setWind] = useState(true);
  const [aspect, setAspect] = useState(FALLBACK_ASPECT);
  const canvasRef = useRef<HTMLDivElement>(null);

  const forecastRegions = useMemo(() => regions.map((region) => ({ ...region, currentValue: getForecastValue(region, hour) })), [regions, hour]);
  const selected = forecastRegions.find((region) => region.id === selectedId) ?? forecastRegions[0];
  const results = query.trim() ? regions.filter((region) => region.name.includes(query.trim())) : [];
  const box = useMemo(() => createMapBox(aspect), [aspect]);

  useEffect(() => {
    const element = canvasRef.current;
    if (!element) return;
    const measure = () => {
      const { width, height } = element.getBoundingClientRect();
      if (width > 0 && height > 0) setAspect(width / height);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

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
  const hottest = forecastRegions.reduce((peak, region) => (region.currentValue > peak.currentValue ? region : peak), forecastRegions[0]);
  const rayColor = HEAT_COLOR[getAirLevel(hottest.currentValue)];

  return (
    <section className="tab-page map-tab">
      <div className="map-canvas" ref={canvasRef}>
        <svg className="korea-map" viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`} preserveAspectRatio="none" role="img" aria-label="전국 미세먼지 지도">
          <defs>
            <linearGradient id="land-gradient" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#3A4144" stopOpacity=".92" />
              <stop offset=".55" stopColor="#2C3336" stopOpacity=".96" />
              <stop offset="1" stopColor="#232A2D" stopOpacity="1" />
            </linearGradient>
            <linearGradient id="heat-ray" x1="0" y1="0" x2="1" y2="0">
              <stop stopColor={rayColor} stopOpacity=".55" />
              <stop offset=".6" stopColor={rayColor} stopOpacity=".14" />
              <stop offset="1" stopColor={rayColor} stopOpacity="0" />
            </linearGradient>
            <filter id="map-soften" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="5" /></filter>
            {forecastRegions.map((region) => {
              const level = getAirLevel(region.currentValue);
              const opacity = heatOpacity(level);
              return (
                <radialGradient id={`heat-${region.id}`} key={region.id}>
                  <stop offset="0%" stopColor={HEAT_COLOR[level]} stopOpacity={opacity} />
                  <stop offset="30%" stopColor={HEAT_COLOR[level]} stopOpacity={opacity * .4} />
                  <stop offset="68%" stopColor={HEAT_COLOR[level]} stopOpacity={opacity * .11} />
                  <stop offset="100%" stopColor={HEAT_COLOR[level]} stopOpacity="0" />
                </radialGradient>
              );
            })}
          </defs>
          <path d={NORTH_KOREA_PATH} fill="#1E2427" fillOpacity=".85" stroke="#78838A" strokeOpacity=".18" strokeWidth=".8" />
          <g className="map-land">
            {SOUTH_KOREA_PROVINCES.map((province) => (
              <path key={province.name} d={province.path} fill="url(#land-gradient)" stroke="#8E979B" strokeOpacity=".34" strokeWidth=".7" strokeLinejoin="round" />
            ))}
          </g>
          <g filter="url(#map-soften)">
            {forecastRegions.map((region) => (
              <circle key={region.id} cx={region.x} cy={region.y} r={heatRadius(region.currentValue)} fill={`url(#heat-${region.id})`} />
            ))}
          </g>
          <g className="heat-rays" filter="url(#map-soften)">
            <g transform={`translate(${hottest.x} ${hottest.y})`}>
              {RAY_ANGLES.map((angle, index) => {
                const length = 64 + (index % 3) * 16;
                return <path key={angle} d={`M0 0 L${length} ${-length * .085} L${length} ${length * .085} Z`} transform={`rotate(${angle})`} fill="url(#heat-ray)" />;
              })}
            </g>
          </g>
          <circle cx={hottest.x} cy={hottest.y} r="6" fill="#FFF3E0" fillOpacity=".55" filter="url(#map-soften)" />
          <g className="map-borders" fill="none">
            {SOUTH_KOREA_PROVINCES.map((province) => (
              <path key={province.name} d={province.path} stroke="#AAB2B6" strokeOpacity=".26" strokeWidth=".55" strokeLinejoin="round" />
            ))}
          </g>
          {wind && (
            <g className="wind-streams" fill="none" stroke="#DCE3E6" strokeWidth="1.1" strokeLinecap="round">
              {WIND_STREAKS.map(({ d, delay }) => <path key={d} d={d} style={{ animationDelay: `${delay}s` }} />)}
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
              style={toPercent(region, box)}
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
            style={{ left: `clamp(26%, ${toPercent(selected, box).left}, 74%)`, top: toPercent(selected, box).top }}
            initial={{ opacity: 0, y: 8, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
          >
            <span className="popup-head"><MapPin size={11} strokeWidth={2} />{selected.name}</span>
            <span className="popup-body"><b style={{ color: selectedColor }}>{selected.currentValue}</b><em>·</em><span className="popup-mask"><VenetianMask size={12} />{recommendation.mask ?? '환기 O'}</span></span>
          </motion.div>
        </AnimatePresence>
      </div>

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

      <div className="forecast-slider glass-card">
        <div className="card-title"><span>시간별 대기 이동 예측</span><small>{hour === 0 ? '지금' : `+${hour}h`}</small></div>
        <input type="range" min="0" max="24" step="3" value={hour} onChange={(event) => setHour(Number(event.target.value))} aria-label="예보 시간" style={{ '--range-progress': `${(hour / 24) * 100}%` } as CSSProperties} />
        <div className="slider-labels">{[0, 3, 6, 12, 18, 24].map((item) => <span key={item} className={hour === item ? 'active' : ''}>{item === 0 ? '지금' : `+${item}h`}</span>)}</div>
      </div>
    </section>
  );
}

import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MapPin, Search, SlidersHorizontal, VenetianMask } from 'lucide-react';
import { AIR_LEVEL_CONFIG, getAirLevel, getForecastValue, getRecommendation, type RegionAirQuality, type UserType } from '../data/airQuality';
import { SOUTH_KOREA_COUNTIES, SOUTH_KOREA_PROVINCES } from '../data/koreaGeo';
import { createMapBox, toPercent } from '../data/koreaView';
import { NORTH_KOREA_PATH } from '../data/koreaPeninsulaNorth';

const FALLBACK_ASPECT = 0.53;

const HEAT_RADIUS_SHARE: Record<string, number> = {
  seoul: 0.21,
  incheon: 0.18,
  chuncheon: 0.14,
  daejeon: 0.15,
  gwangju: 0.15,
  daegu: 0.15,
  busan: 0.16,
  jeju: 0.1,
};

const RAY_ANGLES = Array.from({ length: 11 }, (_, index) => 146 + index * 13.5);

const WIND_STREAKS = Array.from({ length: 16 }, (_, index) => {
  const column = index % 4;
  const row = Math.floor(index / 4);
  return {
    x: 0.02 + column * 0.075,
    y: 0.32 + row * 0.13 + column * 0.035,
    length: 0.26 + ((index * 7) % 5) * 0.024,
    bend: 0.03 + ((index * 3) % 4) * 0.012,
    duration: 8 + ((index * 11) % 6),
    delay: -((index * 13) % 12),
  };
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

  const box = useMemo(() => createMapBox(aspect), [aspect]);
  const terrainScale = 360 / box.width;
  const streaks = useMemo(() => WIND_STREAKS.map((streak) => ({
    ...streak,
    d: `M${box.x + streak.x * box.width} ${box.y + streak.y * box.height}Q${box.x + (streak.x + streak.length * 0.55) * box.width} ${box.y + (streak.y - streak.bend * 2) * box.height} ${box.x + (streak.x + streak.length) * box.width} ${box.y + (streak.y - streak.bend) * box.height}`,
  })), [box]);
  const windDash = `${Math.round(box.width * 0.13)} ${Math.round(box.width * 0.1)}`;
  const windDashOffset = -Math.round(box.width * 0.23);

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
  const hottestColor = AIR_LEVEL_CONFIG[getAirLevel(hottest.currentValue)].color;

  return (
    <section className="tab-page map-tab">
      <div className="map-canvas" ref={canvasRef}>
        <svg className="korea-map" viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`} role="img" aria-label="전국 미세먼지 지도">
          <defs>
            <linearGradient id="land-gradient" x1="0" y1="0" x2="0.3" y2="1">
              <stop stopColor="#3B444B" stopOpacity=".82" />
              <stop offset=".48" stopColor="#232B30" stopOpacity=".9" />
              <stop offset="1" stopColor="#151B1F" stopOpacity=".95" />
            </linearGradient>
            <linearGradient id="context-gradient" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#1C2327" stopOpacity=".34" />
              <stop offset="1" stopColor="#10161A" stopOpacity=".46" />
            </linearGradient>
            <linearGradient id="heat-ray" x1="0" y1="0" x2="1" y2="0">
              <stop stopColor={hottestColor} stopOpacity=".5" />
              <stop offset=".6" stopColor={hottestColor} stopOpacity=".12" />
              <stop offset="1" stopColor={hottestColor} stopOpacity="0" />
            </linearGradient>
            <filter id="heat-soft" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation={box.width * 0.055} /></filter>
            <filter id="wind-soft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation={box.width * 0.006} /></filter>
            <filter id="marker-glow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation={box.width * 0.02} result="blur" /><feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
            <filter id="terrain-relief" x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence type="fractalNoise" baseFrequency={0.013 * terrainScale} numOctaves="4" seed="9" result="noise" />
              <feDiffuseLighting in="noise" lightingColor="#C6CFCA" surfaceScale={3.6 * (box.width / 360)} diffuseConstant="1">
                <feDistantLight azimuth="322" elevation="52" />
              </feDiffuseLighting>
            </filter>
            <clipPath id="land-clip">
              <path d={NORTH_KOREA_PATH} />
              {SOUTH_KOREA_PROVINCES.map((province) => <path key={province.name} d={province.path} />)}
            </clipPath>
            {forecastRegions.map((region) => {
              const color = AIR_LEVEL_CONFIG[getAirLevel(region.currentValue)].color;
              return (
                <radialGradient id={`heat-${region.id}`} key={region.id}>
                  <stop offset="0%" stopColor={color} stopOpacity=".58" />
                  <stop offset="34%" stopColor={color} stopOpacity=".26" />
                  <stop offset="72%" stopColor={color} stopOpacity=".07" />
                  <stop offset="100%" stopColor={color} stopOpacity="0" />
                </radialGradient>
              );
            })}
          </defs>

          <path className="map-context" d={NORTH_KOREA_PATH} fill="url(#context-gradient)" stroke="#9AA1A0" strokeOpacity=".14" strokeWidth={box.width * 0.003} />
          <g className="map-land">
            {SOUTH_KOREA_PROVINCES.map((province) => (
              <path key={province.name} d={province.path} fill="url(#land-gradient)" stroke="#9EA5A4" strokeOpacity=".3" strokeWidth={box.width * 0.0032} strokeLinejoin="round" />
            ))}
          </g>
          <g className="map-terrain" clipPath="url(#land-clip)" aria-hidden="true">
            <rect x={box.x} y={box.y} width={box.width} height={box.height} filter="url(#terrain-relief)" />
          </g>
          <path className="map-counties" d={SOUTH_KOREA_COUNTIES} strokeWidth={box.width * 0.0022} />

          <g className="map-heat" filter="url(#heat-soft)">
            {forecastRegions.map((region) => (
              <circle key={region.id} cx={region.x} cy={region.y} r={(HEAT_RADIUS_SHARE[region.id] ?? 0.2) * box.width} fill={`url(#heat-${region.id})`} />
            ))}
          </g>

          <g className="heat-rays" filter="url(#heat-soft)">
            <g transform={`translate(${hottest.x} ${hottest.y})`}>
              {RAY_ANGLES.map((angle, index) => {
                const length = box.width * (0.24 + (index % 3) * 0.06);
                return <path key={angle} d={`M0 0L${length} ${-length * 0.085}L${length} ${length * 0.085}Z`} transform={`rotate(${angle})`} fill="url(#heat-ray)" />;
              })}
            </g>
          </g>

          {wind && (
            <g className="wind-streams" fill="none" stroke="#E4EAEC" strokeWidth={box.width * 0.005} strokeLinecap="round" filter="url(#wind-soft)" aria-hidden="true">
              {streaks.map((streak, index) => (
                <path
                  key={index}
                  d={streak.d}
                  style={{ animationDuration: `${streak.duration}s`, animationDelay: `${streak.delay}s`, '--wind-dash': windDash, '--wind-dash-offset': `${windDashOffset}` } as CSSProperties}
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

import { useMemo, useState, type CSSProperties, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MapPin, Search, SlidersHorizontal, VenetianMask } from 'lucide-react';
import { AIR_LEVEL_CONFIG, getAirLevel, getForecastValue, getRecommendation, type RegionAirQuality, type UserType } from '../data/airQuality';
import { MAP_TRANSFORM_ATTR, MAP_VIEW, NORTH_KOREA_PATH, SOUTH_KOREA_PROVINCES, toMapView } from '../data/koreaGeo';

const SLIDER_STOPS = [0, 3, 6, 12, 18, 24];

function getMapColor(value: number): string {
  const level = getAirLevel(value);
  if (level === 'very-bad') return '#FB923C';
  if (value >= 60) return '#F87171';
  if (level === 'bad') return '#FBBF24';
  return AIR_LEVEL_CONFIG[level].color;
}

function getHeatColors(value: number): [string, string, string] {
  const level = getAirLevel(value);
  if (level === 'very-bad') return ['#FFE0B2', '#FB923C', '#EF4444'];
  if (value >= 60) return ['#FDE68A', '#F59E0B', '#EF4444'];
  if (level === 'bad') return ['#FEF3C7', '#FBBF24', '#D97706'];
  if (level === 'moderate') return ['#D1FAE5', '#34D399', '#059669'];
  return ['#E0F2FE', '#38BDF8', '#0284C7'];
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
            <linearGradient id="land-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop stopColor="#384242" stopOpacity=".96" />
              <stop offset=".45" stopColor="#273032" stopOpacity=".98" />
              <stop offset="1" stopColor="#171E20" stopOpacity=".98" />
            </linearGradient>
            <linearGradient id="north-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop stopColor="#2E3839" stopOpacity=".66" />
              <stop offset="1" stopColor="#172022" stopOpacity=".38" />
            </linearGradient>
            <filter id="land-relief" x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
              <feTurbulence type="fractalNoise" baseFrequency=".08 .14" numOctaves="4" seed="12" result="noise" />
              <feDiffuseLighting in="noise" lightingColor="#7E8888" surfaceScale="1.25" diffuseConstant=".85" result="light">
                <feDistantLight azimuth="225" elevation="42" />
              </feDiffuseLighting>
              <feComposite in="light" in2="SourceGraphic" operator="in" result="relief" />
              <feBlend in="SourceGraphic" in2="relief" mode="soft-light" result="lit" />
              <feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="4" result="grain" />
              <feColorMatrix in="grain" type="saturate" values="0" result="mono" />
              <feComponentTransfer in="mono" result="faint">
                <feFuncA type="linear" slope=".1" />
              </feComponentTransfer>
              <feComposite in="faint" in2="SourceGraphic" operator="in" result="grain-clip" />
              <feBlend in="lit" in2="grain-clip" mode="soft-light" />
            </filter>
            <filter id="heat-blur" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="12" /></filter>
            <filter id="heat-core" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="3.5" /></filter>
            {forecastRegions.map((region) => {
              const [core, middle, outer] = getHeatColors(region.currentValue);
              return (
                <radialGradient id={`heat-${region.id}`} key={region.id}>
                  <stop offset="0%" stopColor={core} stopOpacity=".95" />
                  <stop offset="25%" stopColor={middle} stopOpacity=".72" />
                  <stop offset="55%" stopColor={outer} stopOpacity=".34" />
                  <stop offset="100%" stopColor={outer} stopOpacity="0" />
                </radialGradient>
              );
            })}
          </defs>
          <g transform={MAP_TRANSFORM_ATTR}>
            <path d={NORTH_KOREA_PATH} fill="url(#north-gradient)" opacity=".46" stroke="#89918F" strokeOpacity=".2" strokeWidth=".45" vectorEffect="non-scaling-stroke" filter="url(#land-relief)" />
            <g className="map-land">
              <g filter="url(#land-relief)">
                {SOUTH_KOREA_PROVINCES.map((province) => (
                  <path key={province.name} d={province.path} fill="url(#land-gradient)" stroke="#A7B0AE" strokeOpacity=".38" strokeWidth=".55" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                ))}
              </g>
            </g>
          </g>
          <g transform={MAP_TRANSFORM_ATTR} className="heat-layer">
            <g filter="url(#heat-blur)" opacity=".78">
              {forecastRegions.map((region) => {
                const intense = region.currentValue >= 60;
                const rx = region.id === 'jeju' ? 26 : intense ? 76 : 50;
                const ry = region.id === 'jeju' ? 17 : intense ? 54 : 36;
                return <ellipse key={region.id} cx={region.x} cy={region.y} rx={rx} ry={ry} fill={`url(#heat-${region.id})`} transform={`rotate(-14 ${region.x} ${region.y})`} />;
              })}
            </g>
            <g filter="url(#heat-core)" opacity=".5">
              {forecastRegions.map((region) => {
                const radius = region.id === 'jeju' ? 10 : region.currentValue >= 60 ? 24 : 16;
                return <circle key={region.id} cx={region.x} cy={region.y} r={radius} fill={`url(#heat-${region.id})`} />;
              })}
            </g>
          </g>
          {wind && (
            <g className="wind-streams" fill="none" stroke="#E8A25D" strokeWidth=".55" strokeLinecap="round">
              {Array.from({ length: 20 }, (_, index) => {
                const y = 150 + (index % 11) * 20;
                const startX = -35 + (index % 4) * 16;
                const endX = 160 + (index % 5) * 20;
                return <path key={index} d={`M ${startX} ${y} C 30 ${y - 20}, 95 ${y + 14}, ${endX} ${y - 16}`} style={{ animationDelay: `${-index * 0.31}s`, animationDuration: `${5 + (index % 4) * 0.7}s`, strokeOpacity: 0.12 + (index % 3) * 0.04 }} />;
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
              data-region={region.id}
              style={{ left: `${(point.x / MAP_VIEW.width) * 100}%`, top: `${(point.y / MAP_VIEW.height) * 100}%` }}
              onClick={() => setSelectedId(region.id)}
              aria-label={`${region.name} ${region.currentValue}`}
            >
              <span className="marker-head">
                <i style={{ background: color, boxShadow: `0 0 8px ${color}` }} />
                <span className="marker-copy"><strong>{region.name}</strong><small style={{ color }}>{region.currentValue}</small></span>
              </span>
            </button>
          );
        })}

        <AnimatePresence mode="wait">
          <motion.div
            key={`${selected.id}-${hour}`}
            className="map-popup glass-card"
            data-region={selected.id}
            style={{ left: `${Math.min(82, Math.max(18, (selectedPoint.x / MAP_VIEW.width) * 100))}%`, top: `${(selectedPoint.y / MAP_VIEW.height) * 100}%`, borderColor: `${selectedColor}45` }}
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

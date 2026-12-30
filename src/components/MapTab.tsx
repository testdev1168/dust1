import { useMemo, useState, type CSSProperties, type FormEvent } from 'react';
import { AnimatePresence, motion, type MotionStyle } from 'framer-motion';
import { Search, VenetianMask, Wind } from 'lucide-react';
import { AIR_LEVEL_CONFIG, getAirLevel, getForecastValue, getRecommendation, type RegionAirQuality, type UserType } from '../data/airQuality';

type Coordinate = [number, number];

const MAP_WIDTH = 360;
const MAP_HEIGHT = 540;
const MARKER_OFFSETS: Record<string, { x: number; y: number }> = {
  seoul: { x: 22, y: -18 },
  incheon: { x: -24, y: 16 },
  chuncheon: { x: 30, y: -26 },
  daejeon: { x: -20, y: 14 },
  gwangju: { x: -22, y: 12 },
  daegu: { x: 20, y: -16 },
  busan: { x: 18, y: 18 },
  jeju: { x: 20, y: 0 },
};

const project = ([longitude, latitude]: Coordinate) => ({
  x: 70 + (longitude - 126) * 70,
  y: 50 + (38.6 - latitude) * 100,
});

const createSvgPath = (coordinates: Coordinate[], close = false) => {
  const commands = coordinates.map((coordinate, index) => {
    const point = project(coordinate);
    return `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
  });
  return `${commands.join(' ')}${close ? ' Z' : ''}`;
};

const LAND_PATH = createSvgPath([
  [126.75, 37.78], [127.05, 37.72], [127.35, 37.78], [127.65, 37.92],
  [127.95, 38.02], [128.25, 38.2], [128.45, 38.32], [128.55, 38.05],
  [128.65, 37.82], [128.85, 37.55], [129.05, 37.25], [129.2, 36.95],
  [129.35, 36.65], [129.3, 36.35], [129.2, 36.05], [129.25, 35.75],
  [129.1, 35.45], [129.05, 35.2], [128.85, 35.05], [128.55, 34.95],
  [128.35, 34.85], [128.05, 34.9], [127.85, 34.72], [127.55, 34.68],
  [127.35, 34.82], [127.1, 34.65], [126.85, 34.72], [126.6, 34.55],
  [126.35, 34.6], [126.2, 34.85], [126.35, 35.05], [126.2, 35.25],
  [126.35, 35.48], [126.15, 35.65], [126.3, 35.9], [126.15, 36.15],
  [126.35, 36.35], [126.25, 36.6], [126.45, 36.8], [126.3, 37.05],
  [126.5, 37.2], [126.4, 37.45], [126.6, 37.6],
], true);

const NORTH_PATH = createSvgPath([
  [126.75, 37.78], [127.35, 37.78], [127.95, 38.02], [128.45, 38.32],
  [128.7, 38.85], [128.2, 39.15], [127.4, 39.25], [126.6, 39.05],
  [126.1, 38.65], [126.3, 38.15],
], true);

const PROVINCE_BOUNDARIES = [
  [[126.95, 37.95], [127.25, 37.75], [127.55, 37.7], [127.85, 37.85], [128.15, 37.95]],
  [[126.75, 37.65], [127.05, 37.55], [127.35, 37.6], [127.65, 37.7]],
  [[127.55, 37.7], [127.75, 37.35], [127.95, 37.05], [128.25, 36.85]],
  [[126.65, 37.25], [126.95, 37.1], [127.25, 36.95], [127.55, 36.9]],
  [[127.25, 36.95], [127.45, 36.65], [127.65, 36.35]],
  [[127.95, 37.05], [128.25, 36.65], [128.45, 36.35], [128.65, 36.05]],
  [[126.35, 36.35], [126.75, 36.2], [127.15, 36.1], [127.45, 36.05]],
  [[127.45, 36.05], [127.65, 35.85], [127.85, 35.65]],
  [[127.85, 35.65], [128.15, 35.55], [128.45, 35.45]],
  [[127.55, 34.68], [127.85, 35.05], [128.15, 35.25], [128.45, 35.45]],
  [[126.35, 35.48], [126.75, 35.55], [127.15, 35.65], [127.55, 35.75], [127.85, 35.65]],
  [[128.45, 36.35], [128.55, 36], [128.75, 35.75], [128.85, 35.45]],
].map((coordinates) => createSvgPath(coordinates as Coordinate[]));

const PROVINCE_LABELS: { name: string; coordinate: Coordinate }[] = [
  { name: '강원', coordinate: [127.85, 37.65] },
  { name: '수도권', coordinate: [127.45, 37.25] },
  { name: '충청', coordinate: [127.35, 36.55] },
  { name: '영남', coordinate: [128.45, 35.95] },
  { name: '호남', coordinate: [126.95, 35.35] },
];

const JEJU_PATH = 'M112 486L124 478L143 480L154 488L146 498L128 502L114 497Z';
const ISLAND_PATHS = [
  'M82 402L88 398L93 403L89 409L83 408Z',
  'M73 423L79 419L84 424L80 430L74 429Z',
  'M98 438L104 434L109 439L105 444L99 443Z',
  'M321 246L326 242L330 247L327 253L322 252Z',
  'M334 266L337 264L340 267L338 271L334 270Z',
];
const WIND_PATHS = Array.from({ length: 9 }, (_, index) => {
  const y = 116 + index * 42;
  return `M-30 ${y}C70 ${y - 30} 160 ${y + 28} 390 ${y - 12}`;
});

const getMarkerPosition = (region: RegionAirQuality) => {
  const offset = MARKER_OFFSETS[region.id] ?? { x: 0, y: 0 };
  return { x: region.x + offset.x, y: region.y + offset.y };
};

const getRegionColor = (value: number) => AIR_LEVEL_CONFIG[getAirLevel(value)].color;
const getHeatRadius = (region: RegionAirQuality & { currentValue: number }, active: boolean) => (region.id === 'jeju' ? 40 : 48 + Math.min(28, region.currentValue * 0.32)) + (active ? 10 : 0);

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
  const selectedConfig = AIR_LEVEL_CONFIG[getAirLevel(selected.currentValue)];
  const selectedColor = selectedConfig.color;
  const selectedMarker = getMarkerPosition(selected);
  const popupLeft = Math.min(76, Math.max(24, (selectedMarker.x / MAP_WIDTH) * 100));
  const popupTop = (selectedMarker.y / MAP_HEIGHT) * 100;
  const popupBelow = selectedMarker.y < 170;

  return (
    <section className="tab-page map-tab">
      <header className="map-header">
        <form className="map-search glass-card" onSubmit={submitSearch}>
          <Search size={18} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="지역 검색" aria-label="지역 검색" />
          {query && <button type="button" className="search-clear" onClick={() => setQuery('')} aria-label="검색 지우기">×</button>}
        </form>
        <button type="button" className={`icon-button glass-card ${wind ? 'active' : ''}`} onClick={() => setWind((current) => !current)} aria-label="바람 표시" aria-pressed={wind}><Wind size={19} /></button>
        <AnimatePresence>
          {results.length > 0 && (
            <motion.div className="search-results glass-card" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
              {results.map((region) => <button type="button" key={region.id} onClick={() => { setSelectedId(region.id); setQuery(''); }}><span>{region.name}</span><small>{getForecastValue(region, hour)}</small></button>)}
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <div className="map-canvas">
        <svg className="korea-map" viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} preserveAspectRatio="none" role="img" aria-label="전국 미세먼지 지도">
          <defs>
            <linearGradient id="land-gradient" x1="0" y1="0" x2="1" y2="1">
              <stop stopColor="#354147" stopOpacity=".96" />
              <stop offset=".52" stopColor="#202c32" stopOpacity=".98" />
              <stop offset="1" stopColor="#111a20" />
            </linearGradient>
            <linearGradient id="land-sheen" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#FFFFFF" stopOpacity=".09" />
              <stop offset=".45" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="1" stopColor="#000000" stopOpacity=".2" />
            </linearGradient>
            <linearGradient id="wind-gradient" x1="0" y1="0" x2="1" y2="0">
              <stop stopColor="var(--accent)" stopOpacity="0" />
              <stop offset=".45" stopColor="var(--accent)" stopOpacity=".8" />
              <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
            </linearGradient>
            <pattern id="map-grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M32 0H0V32" fill="none" stroke="#FFFFFF" strokeOpacity=".035" strokeWidth=".6" />
            </pattern>
            <filter id="land-shadow" x="-30%" y="-30%" width="160%" height="180%">
              <feDropShadow dx="0" dy="12" stdDeviation="12" floodColor="#000000" floodOpacity=".42" />
            </filter>
            <filter id="heat-blur" x="-80%" y="-80%" width="260%" height="260%">
              <feGaussianBlur stdDeviation="7" />
            </filter>
            <filter id="point-glow" x="-200%" y="-200%" width="500%" height="500%">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
            <clipPath id="land-clip"><path d={LAND_PATH} /><path d={JEJU_PATH} /></clipPath>
            {forecastRegions.map((region) => {
              const color = getRegionColor(region.currentValue);
              return (
                <radialGradient id={`heat-${region.id}`} key={region.id}>
                  <stop offset="0%" stopColor={color} stopOpacity=".92" />
                  <stop offset="28%" stopColor={color} stopOpacity=".58" />
                  <stop offset="64%" stopColor={color} stopOpacity=".2" />
                  <stop offset="100%" stopColor={color} stopOpacity="0" />
                </radialGradient>
              );
            })}
          </defs>

          <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="url(#map-grid)" />
          <g className="map-contours">
            <path d={LAND_PATH} transform="translate(180 270) scale(1.04) translate(-180 -270)" />
            <path d={LAND_PATH} transform="translate(180 270) scale(1.08) translate(-180 -270)" />
          </g>
          <path d={NORTH_PATH} className="north-land" />
          <path d={LAND_PATH} fill="#10181D" filter="url(#land-shadow)" />
          <path d={LAND_PATH} fill="url(#land-gradient)" />
          <path d={LAND_PATH} fill="url(#land-sheen)" />
          <path d={JEJU_PATH} fill="url(#land-gradient)" />
          <g className="map-islands">{ISLAND_PATHS.map((path) => <path key={path} d={path} />)}</g>

          <g clipPath="url(#land-clip)">
            <g className="heat-layer" filter="url(#heat-blur)">
              {forecastRegions.map((region) => {
                const active = selected.id === region.id;
                return <circle key={region.id} className={`heat-cell ${active ? 'active' : ''}`} cx={region.x} cy={region.y} r={getHeatRadius(region, active)} fill={`url(#heat-${region.id})`} />;
              })}
            </g>
            <g className="heat-contours">
              {forecastRegions.map((region) => {
                const active = selected.id === region.id;
                const radius = getHeatRadius(region, active);
                const color = getRegionColor(region.currentValue);
                return <g key={region.id} className={active ? 'active' : ''}><circle cx={region.x} cy={region.y} r={radius * 0.42} stroke={color} /><circle cx={region.x} cy={region.y} r={radius * 0.68} stroke={color} /></g>;
              })}
            </g>
            <circle className="heat-selected-ring" cx={selected.x} cy={selected.y} r={selected.id === 'jeju' ? 28 : 42} stroke={selectedColor} />
            <g className="province-borders">{PROVINCE_BOUNDARIES.map((path) => <path key={path} d={path} />)}</g>
          </g>

          <path d={LAND_PATH} className="land-outline" />
          <path d={JEJU_PATH} className="land-outline" />
          <g className="map-province-labels">
            {PROVINCE_LABELS.map((label) => {
              const point = project(label.coordinate);
              return <text key={label.name} x={point.x} y={point.y} textAnchor="middle">{label.name}</text>;
            })}
            <text x="130" y="516" textAnchor="middle">제주</text>
          </g>

          {wind && (
            <g className="wind-streams">
              {WIND_PATHS.map((path, index) => <path key={path} d={path} style={{ animationDelay: `${-index * 0.65}s`, animationDuration: `${4.5 + (index % 3)}s` }} />)}
            </g>
          )}

          <g className="marker-leaders">
            {forecastRegions.map((region) => {
              const point = getMarkerPosition(region);
              const color = getRegionColor(region.currentValue);
              const active = selected.id === region.id;
              return (
                <g key={region.id} className={active ? 'active' : ''}>
                  <line x1={region.x} y1={region.y} x2={point.x} y2={point.y} stroke={color} />
                  <circle cx={region.x} cy={region.y} r={active ? 3.2 : 2.2} fill={color} />
                </g>
              );
            })}
          </g>
        </svg>

        <div className="map-legend glass-card" aria-label="미세먼지 등급">
          <div className="map-legend-title"><span>PM2.5</span><small>등급</small></div>
          <div className="map-legend-bar">{Object.values(AIR_LEVEL_CONFIG).map((config) => <i key={config.label} style={{ background: config.color }} />)}</div>
          <div className="map-legend-labels">{Object.values(AIR_LEVEL_CONFIG).map((config) => <span key={config.label}><i style={{ background: config.color }} />{config.label}</span>)}</div>
        </div>
        <div className="map-compass" aria-hidden="true"><span>N</span><svg viewBox="0 0 24 24"><path d="M12 3L17 19L12 15L7 19Z" fill="currentColor" /></svg></div>

        {forecastRegions.map((region) => {
          const point = getMarkerPosition(region);
          const color = getRegionColor(region.currentValue);
          const active = selected.id === region.id;
          return (
            <button
              type="button"
              key={region.id}
              className={`map-marker ${active ? 'selected' : ''}`}
              style={{ left: `${(point.x / MAP_WIDTH) * 100}%`, top: `${(point.y / MAP_HEIGHT) * 100}%`, '--marker-color': color } as CSSProperties}
              onClick={() => setSelectedId(region.id)}
              aria-label={`${region.name} ${region.currentValue}`}
              aria-pressed={active}
            >
              <i />
              <span><strong>{region.name}</strong><small>{region.currentValue}</small></span>
            </button>
          );
        })}

        <AnimatePresence mode="wait">
          <motion.div
            key={`${selected.id}-${hour}`}
            className={`map-popup glass-card ${popupBelow ? 'below' : ''}`}
            style={{ left: `${popupLeft}%`, top: `${popupTop}%`, '--popup-color': selectedColor } as MotionStyle}
            initial={{ opacity: 0, y: 8, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
            role="status"
            aria-live="polite"
          >
            <span className="popup-region"><strong>{selected.name}</strong><small>{selectedConfig.label}</small></span>
            <span className="popup-value">{selected.currentValue}<small>PM2.5</small></span>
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

import { useId } from 'react';

interface AirChartProps {
  data: { label: string; value: number }[];
}

export function AirChart({ data }: AirChartProps) {
  const gradientId = `chart-${useId().replace(/:/g, '')}`;
  const values = data.map((item) => item.value);
  const minimum = Math.min(...values);
  const maximum = Math.max(...values);
  const range = maximum - minimum || 1;
  const points = data.map((item, index) => ({
    x: 14 + index * (232 / (data.length - 1)),
    y: 24 + ((maximum - item.value) / range) * 78,
    ...item,
  }));
  const linePath = points.reduce((path, point, index) => {
    if (index === 0) return `M ${point.x} ${point.y}`;
    const previous = points[index - 1];
    const middle = (previous.x + point.x) / 2;
    return `${path} C ${middle} ${previous.y}, ${middle} ${point.y}, ${point.x} ${point.y}`;
  }, '');
  const active = points[1] ?? points[0];
  const areaPath = `${linePath} L ${points[points.length - 1].x} 112 L ${points[0].x} 112 Z`;

  return (
    <svg className="air-chart" viewBox="0 0 260 146" role="img" aria-label="시간별 미세먼지 그래프">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity=".42" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
        </linearGradient>
        <filter id={`${gradientId}-glow`} x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      {[34, 65, 96].map((y) => <line key={y} x1="12" x2="248" y1={y} y2={y} stroke="white" strokeOpacity=".07" strokeDasharray="3 5" />)}
      <path d={areaPath} fill={`url(#${gradientId})`} />
      <path d={linePath} fill="none" stroke="var(--accent)" strokeWidth="2.4" strokeLinecap="round" filter={`url(#${gradientId}-glow)`} />
      {active && (
        <g>
          <circle cx={active.x} cy={active.y} r="4.5" fill="var(--accent)" stroke="white" strokeWidth="1.5" filter={`url(#${gradientId}-glow)`} />
          <text x={active.x} y={Math.max(13, active.y - 12)} textAnchor="middle" className="chart-value">{active.value}</text>
        </g>
      )}
      {points.map((point) => <text key={point.label} x={point.x} y="139" textAnchor="middle" className="chart-label">{point.label}</text>)}
    </svg>
  );
}

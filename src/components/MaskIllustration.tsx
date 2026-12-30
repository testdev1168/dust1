import { useId } from 'react';

interface MaskIllustrationProps {
  className?: string;
  variant?: 'KF94' | 'KF80';
}

export function MaskIllustration({ className, variant = 'KF94' }: MaskIllustrationProps) {
  const id = useId().replace(/:/g, '');
  const bodyId = `body-${id}`;
  const shadeId = `shade-${id}`;
  const bodyPath = variant === 'KF94'
    ? 'M38 45C55 24 105 24 122 45L114 96C98 122 58 122 42 96Z'
    : 'M36 48C58 28 102 26 124 50L108 100C88 120 54 114 40 94Z';

  return (
    <svg className={className} viewBox="0 0 160 140" fill="none" role="img" aria-label={`${variant} 마스크`}>
      <defs>
        <linearGradient id={bodyId} x1="45" y1="30" x2="110" y2="118" gradientUnits="userSpaceOnUse">
          <stop stopColor="white" />
          <stop offset="0.45" stopColor="#E7E7E5" />
          <stop offset="1" stopColor="#8E9092" />
        </linearGradient>
        <linearGradient id={shadeId} x1="80" y1="45" x2="80" y2="112" gradientUnits="userSpaceOnUse">
          <stop stopColor="white" stopOpacity=".7" />
          <stop offset="1" stopColor="#55585C" stopOpacity=".25" />
        </linearGradient>
      </defs>
      <ellipse cx="80" cy="119" rx="48" ry="9" fill="black" fillOpacity=".35" />
      <path d="M43 51C12 30 4 91 39 103" stroke="#D8D9D7" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M117 51C148 30 156 91 121 103" stroke="#F4F4F1" strokeWidth="3.5" strokeLinecap="round" />
      <path d={bodyPath} fill={`url(#${bodyId})`} stroke="white" strokeOpacity=".65" strokeWidth="1.2" />
      <path d={bodyPath} fill={`url(#${shadeId})`} />
      <path d="M45 61C65 55 98 55 117 61M43 75C64 69 99 69 115 75M44 89C64 84 96 84 112 89M51 102C68 98 91 98 105 102" stroke="#777B7E" strokeOpacity=".48" strokeWidth="2" strokeLinecap="round" />
      <path d="M55 39C70 33 91 33 105 39" stroke="white" strokeOpacity=".8" strokeWidth="2" strokeLinecap="round" />
      <path d="M122 48C139 40 148 55 143 70C140 80 133 88 123 91" stroke="white" strokeOpacity=".8" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

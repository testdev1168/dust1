import { useMemo, type CSSProperties } from 'react';
import type { AirLevel } from '../data/airQuality';

const PARTICLE_COUNT: Record<AirLevel, number> = {
  good: 0,
  moderate: 9,
  bad: 18,
  'very-bad': 30,
};

export function ParticleBackground({ level }: { level: AirLevel }) {
  const particles = useMemo(() => Array.from({ length: PARTICLE_COUNT[level] }, (_, index) => {
    const seed = (index + 1) * 47;
    return {
      left: `${(seed * 17) % 100}%`,
      top: `${(seed * 29) % 100}%`,
      size: 2 + (seed % 5),
      delay: `${-(seed % 13)}s`,
      duration: `${9 + (seed % 11)}s`,
      drift: `${-30 + (seed % 70)}px`,
      opacity: 0.18 + (seed % 5) * 0.1,
    };
  }), [level]);

  return (
    <div className="particle-background" aria-hidden="true">
      {particles.map((particle, index) => (
        <span
          key={`${level}-${index}`}
          className="particle"
          style={{
            left: particle.left,
            top: particle.top,
            width: particle.size,
            height: particle.size,
            opacity: particle.opacity,
            animationDelay: particle.delay,
            animationDuration: particle.duration,
            '--particle-drift': particle.drift,
          } as CSSProperties}
        />
      ))}
    </div>
  );
}

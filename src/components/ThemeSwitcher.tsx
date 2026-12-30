import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, RotateCcw } from 'lucide-react';
import { AIR_LEVEL_CONFIG, type AirLevel } from '../data/airQuality';

interface ThemeSwitcherProps {
  value: AirLevel;
  onChange: (level: AirLevel) => void;
  onAuto: () => void;
}

const LEVELS = Object.keys(AIR_LEVEL_CONFIG) as AirLevel[];

export function ThemeSwitcher({ value, onChange, onAuto }: ThemeSwitcherProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="theme-switcher">
      <button className="icon-button theme-trigger" type="button" onClick={() => setOpen((current) => !current)} aria-label="대기질 테마 전환" aria-expanded={open}>
        <span className="theme-dots" aria-hidden="true">
          {LEVELS.map((level) => <i key={level} style={{ background: AIR_LEVEL_CONFIG[level].color }} />)}
        </span>
        <ChevronDown size={12} className={open ? 'rotate-180' : ''} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div className="theme-menu glass-card" initial={{ opacity: 0, y: -8, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.96 }} transition={{ duration: 0.18 }}>
            {LEVELS.map((level) => (
              <button
                type="button"
                key={level}
                className={`theme-option ${value === level ? 'selected' : ''}`}
                onClick={() => {
                  onChange(level);
                  setOpen(false);
                }}
              >
                <i style={{ background: AIR_LEVEL_CONFIG[level].color, boxShadow: `0 0 12px ${AIR_LEVEL_CONFIG[level].color}` }} />
                <span>{AIR_LEVEL_CONFIG[level].label}</span>
                <small>{level === 'good' ? '0–15' : level === 'moderate' ? '16–35' : level === 'bad' ? '36–75' : '76+'}</small>
              </button>
            ))}
            <button type="button" className="theme-auto" onClick={() => { onAuto(); setOpen(false); }}>
              <RotateCcw size={13} /> 자동
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

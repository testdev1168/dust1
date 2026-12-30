import { motion } from 'framer-motion';
import { Home, LineChart, UserRound, VenetianMask, type LucideIcon } from 'lucide-react';
import type { TabId } from '../types';

const ITEMS: { id: TabId; label: string; icon: LucideIcon }[] = [
  { id: 'home', label: '홈', icon: Home },
  { id: 'map', label: '지도', icon: LineChart },
  { id: 'mask', label: '마스크', icon: VenetianMask },
  { id: 'my', label: '마이', icon: UserRound },
];

export function BottomNav({ active, onChange }: { active: TabId; onChange: (tab: TabId) => void }) {
  return (
    <nav className="bottom-nav glass-card" aria-label="주요 메뉴">
      {ITEMS.map((item) => {
        const Icon = item.icon;
        const selected = active === item.id;
        return (
          <button key={item.id} type="button" className={`nav-item ${selected ? 'active' : ''}`} onClick={() => onChange(item.id)} aria-label={item.label} aria-current={selected ? 'page' : undefined}>
            {selected && <motion.span layoutId="active-nav" className="nav-active" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
            <Icon size={25} strokeWidth={selected ? 2.2 : 1.6} />
          </button>
        );
      })}
    </nav>
  );
}

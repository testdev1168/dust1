import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { ChevronRight, LogIn, LogOut, MapPin, PackageOpen, Plus, Settings2, UserRound, type LucideIcon } from 'lucide-react';
import { AIR_LEVEL_CONFIG, getAirLevel, type HomeLocation, type UserType } from '../data/airQuality';
import type { NotificationPermissionState } from '../lib/notifications';
import type { NotificationSettings } from '../types';

interface MyTabProps {
  userType: UserType;
  onUserTypeChange: (type: UserType) => void;
  notifications: NotificationSettings;
  onNotificationChange: (key: keyof NotificationSettings) => void;
  locations: HomeLocation[];
  onSelectLocation: (id: string) => void;
  onAddLocation: (name: string) => void;
  permission: NotificationPermissionState;
  onRequestPermission: () => void;
}

const USER_TYPES: { id: UserType; label: string }[] = [
  { id: 'general', label: '일반' },
  { id: 'sensitive', label: '비염·민감군' },
  { id: 'runner', label: '야외 러닝' },
];

const NOTICE_ITEMS: { key: keyof NotificationSettings; label: string; icon: LucideIcon }[] = [
  { key: 'commute', label: '출근 08:00', icon: LogIn },
  { key: 'leave', label: '퇴근 18:00', icon: LogOut },
  { key: 'stock', label: '재고 부족', icon: PackageOpen },
];

const PERMISSION_LABELS: Partial<Record<NotificationPermissionState, string>> = {
  default: '권한 필요',
  denied: '알림 차단됨',
  unsupported: '미지원',
};

export function MyTab({ userType, onUserTypeChange, notifications, onNotificationChange, locations, onSelectLocation, onAddLocation, permission, onRequestPermission }: MyTabProps) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const permissionLabel = PERMISSION_LABELS[permission];

  const toggleNotice = (key: keyof NotificationSettings) => {
    const enabling = !notifications[key];
    onNotificationChange(key);
    if (enabling && permission === 'default') onRequestPermission();
  };

  const addLocation = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    onAddLocation(name.trim());
    setName('');
    setAdding(false);
  };

  return (
    <section className="tab-page my-tab">
      <header className="tab-header">
        <h1>마이</h1>
        <button type="button" className="icon-button" onClick={() => document.getElementById('notification-settings')?.scrollIntoView({ behavior: 'smooth', block: 'center' })} aria-label="알림 설정으로 이동"><Settings2 size={19} /></button>
      </header>

      <section className="profile-card glass-card">
        <div className="profile-avatar"><UserRound size={29} strokeWidth={1.4} /></div>
        <div><strong>사용자</strong><span>내 정보 관리</span></div>
        <ChevronRight size={17} />
      </section>

      <section className="settings-card glass-card user-type-card">
        <div className="card-title"><span>내 유형</span></div>
        <div className="user-type-chips">
          {USER_TYPES.map((type) => (
            <button type="button" key={type.id} className={userType === type.id ? 'selected' : ''} onClick={() => onUserTypeChange(type.id)} aria-pressed={userType === type.id}>
              <i />{type.label}
            </button>
          ))}
        </div>
      </section>

      <section className="settings-card glass-card notice-card" id="notification-settings">
        <div className="card-title"><span>알림 설정</span>{permissionLabel && <em className="notice-chip">{permissionLabel}</em>}</div>
        <div className="notice-list">
          {NOTICE_ITEMS.map((item) => {
            const Icon = item.icon;
            const enabled = notifications[item.key];
            return (
              <div className="notice-row" key={item.key}>
                <Icon size={19} strokeWidth={1.5} /><span>{item.label}</span>
                <button type="button" role="switch" aria-checked={enabled} aria-label={item.label} className={`toggle ${enabled ? 'enabled' : ''}`} onClick={() => toggleNotice(item.key)}><motion.i layout transition={{ type: 'spring', stiffness: 500, damping: 32 }} /></button>
              </div>
            );
          })}
        </div>
      </section>

      <section className="settings-card glass-card favorites-card">
        <div className="card-title"><span>관심 지역</span><Plus size={15} /></div>
        <div className="favorite-list">
          {locations.map((location) => {
            const config = AIR_LEVEL_CONFIG[getAirLevel(location.value)];
            return (
              <button type="button" key={location.id} onClick={() => onSelectLocation(location.id)}>
                <MapPin size={18} strokeWidth={1.5} /><strong>{location.name}</strong>
                <span><i style={{ background: config.color, boxShadow: `0 0 10px ${config.color}` }} /><b style={{ color: config.color }}>{location.value}</b><small>㎍/m³</small><em style={{ color: config.color }}>{config.label}</em></span>
              </button>
            );
          })}
        </div>
        {adding ? (
          <form className="add-location-form" onSubmit={addLocation}>
            <input autoFocus value={name} onChange={(event) => setName(event.target.value)} placeholder="지역 입력" maxLength={12} aria-label="추가할 지역명" />
            <button type="submit" aria-label="지역 추가"><Plus size={17} /></button>
            <button type="button" onClick={() => setAdding(false)} aria-label="지역 추가 취소">×</button>
          </form>
        ) : (
          <button type="button" className="add-location-button" onClick={() => setAdding(true)} aria-label="관심 지역 추가"><Plus size={17} /></button>
        )}
      </section>
    </section>
  );
}

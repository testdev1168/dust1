import { loadAirQuality } from './airkorea';
import type { AirQualityResult } from './airkoreaParse';
import { project } from './koreaGeo';

export type { AirQualityResult } from './airkoreaParse';

export type AirLevel = 'good' | 'moderate' | 'bad' | 'very-bad';
export type UserType = 'general' | 'sensitive' | 'runner';

export interface RegionAirQuality {
  id: string;
  name: string;
  value: number;
  x: number;
  y: number;
}

export interface HomeLocation {
  id: string;
  name: string;
  value: number;
  regionId?: string;
}

export interface Product {
  id: 'kf94' | 'kf80';
  name: string;
  count: number;
  price: number;
  unitPrice: number;
  query: string;
}

export interface Recommendation {
  level: AirLevel;
  label: string;
  mask: 'KF80' | 'KF94' | null;
  ventilation: boolean;
  exercise: boolean;
  outdoor: boolean;
}

export const AIR_LEVEL_CONFIG: Record<AirLevel, { label: string; color: string; background: string }> = {
  good: { label: '좋음', color: '#38BDF8', background: '#0B132B' },
  moderate: { label: '보통', color: '#34D399', background: '#06201B' },
  bad: { label: '나쁨', color: '#F59E0B', background: '#16120D' },
  'very-bad': { label: '매우 나쁨', color: '#EF4444', background: '#1A0B0E' },
};

export const PREVIEW_VALUES: Record<AirLevel, number> = {
  good: 12,
  moderate: 28,
  bad: 58,
  'very-bad': 85,
};

export const DEFAULT_REGIONS: RegionAirQuality[] = [
  { id: 'seoul', name: '서울', value: 85, ...project(126.978, 37.5665) },
  { id: 'incheon', name: '인천', value: 68, ...project(126.7052, 37.4563) },
  { id: 'chuncheon', name: '춘천', value: 42, ...project(127.73, 37.8813) },
  { id: 'daejeon', name: '대전', value: 68, ...project(127.3845, 36.3504) },
  { id: 'gwangju', name: '광주', value: 52, ...project(126.8526, 35.1595) },
  { id: 'daegu', name: '대구', value: 48, ...project(128.6014, 35.8714) },
  { id: 'busan', name: '부산', value: 35, ...project(129.0756, 35.1796) },
  { id: 'jeju', name: '제주', value: 18, ...project(126.5312, 33.4996) },
];

export const DEFAULT_LOCATIONS: HomeLocation[] = [
  { id: 'samseong', name: '삼성동', value: 85, regionId: 'seoul' },
  { id: 'pangyo', name: '판교', value: 38 },
];

export const PRODUCTS: Product[] = [
  { id: 'kf94', name: 'KF94 대형', count: 50, price: 12900, unitPrice: 258, query: 'KF94 마스크 50매' },
  { id: 'kf80', name: 'KF80 새부리형', count: 30, price: 9900, unitPrice: 330, query: 'KF80 마스크 30매' },
];

const USER_THRESHOLDS: Record<UserType, [number, number, number]> = {
  general: [15, 35, 75],
  sensitive: [10, 25, 50],
  runner: [12, 30, 60],
};

export function getAirLevel(value: number): AirLevel {
  if (value <= 15) return 'good';
  if (value <= 35) return 'moderate';
  if (value <= 75) return 'bad';
  return 'very-bad';
}

export function getPersonalLevel(value: number, userType: UserType): AirLevel {
  const [good, moderate, bad] = USER_THRESHOLDS[userType];
  if (value <= good) return 'good';
  if (value <= moderate) return 'moderate';
  if (value <= bad) return 'bad';
  return 'very-bad';
}

export function getRecommendation(value: number, userType: UserType): Recommendation {
  const level = getPersonalLevel(value, userType);
  return {
    level,
    label: AIR_LEVEL_CONFIG[level].label,
    mask: level === 'good' ? null : level === 'moderate' ? 'KF80' : 'KF94',
    ventilation: level === 'good' || level === 'moderate',
    exercise: level === 'good' || (level === 'moderate' && userType === 'general'),
    outdoor: level !== 'very-bad',
  };
}

export function getForecastValue(region: RegionAirQuality, hour: number): number {
  if (hour === 0) return region.value;
  const phase = region.id.split('').reduce((total, character) => total + character.charCodeAt(0), 0) % 7;
  const wave = Math.sin((hour / 24) * Math.PI * 2 + phase) * Math.min(18, region.value * 0.22);
  const drift = hour * (region.value > 50 ? 0.35 : -0.15);
  return Math.max(0, Math.round(region.value + wave + drift));
}

export function createHourlyForecast(value: number) {
  const offsets = [-30, 0, -12, -24, -14];
  const labels = ['11시', '12시', '13시', '14시', '15시'];
  return labels.map((label, index) => ({ label, value: Math.max(0, value + offsets[index]) }));
}

export function resolveLocationValue(location: HomeLocation, regions: RegionAirQuality[]): number {
  if (!location.regionId) return location.value;
  const region = regions.find((item) => item.id === location.regionId);
  return region ? region.value : location.value;
}

export function withLiveValues(locations: HomeLocation[], regions: RegionAirQuality[]): HomeLocation[] {
  return locations.map((location) => ({ ...location, value: resolveLocationValue(location, regions) }));
}

export async function fetchAirQuality(): Promise<AirQualityResult> {
  return loadAirQuality(DEFAULT_REGIONS);
}

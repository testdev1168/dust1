import type { RegionAirQuality } from './airQuality';

export interface AirKoreaItem {
  stationName?: string;
  sidoName?: string;
  pm10Value?: string;
  pm25Value?: string;
  dataTime?: string;
}

export interface AirKoreaPayload {
  response?: {
    header?: { resultCode?: string; resultMsg?: string };
    body?: {
      items?: { item?: AirKoreaItem | AirKoreaItem[] } | AirKoreaItem[];
      totalCount?: number;
    };
  };
}

export interface AirQualityResult {
  regions: RegionAirQuality[];
  source: 'live' | 'cache' | 'dummy';
  updatedAt: number | null;
}

export const SIDO_BY_REGION: Record<string, string> = {
  seoul: '서울',
  incheon: '인천',
  chuncheon: '강원',
  daejeon: '대전',
  gwangju: '광주',
  daegu: '대구',
  busan: '부산',
  jeju: '제주',
};

export const AIRKOREA_RESULT_MESSAGES: Record<string, string> = {
  '00': '정상',
  '03': '데이터 없음',
  '22': '요청 한도 초과',
  '30': '인증키 미등록',
  '32': '인증키 만료',
};

const PM25_MAX = 500;
const NUMERIC = /^\d+(\.\d+)?$/;

function toMicrograms(raw: unknown): number | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!NUMERIC.test(trimmed)) return null;
  const value = Number(trimmed);
  if (!Number.isFinite(value) || value < 0 || value > PM25_MAX) return null;
  return value;
}

export function readResultCode(payload: AirKoreaPayload): { code: string; message: string } {
  const code = payload?.response?.header?.resultCode?.trim() ?? '';
  const message = payload?.response?.header?.resultMsg?.trim() ?? '';
  return { code, message };
}

export function extractItems(payload: AirKoreaPayload): AirKoreaItem[] {
  const items = payload?.response?.body?.items;
  if (!items) return [];
  if (Array.isArray(items)) return items;
  const item = items.item;
  if (!item) return [];
  return Array.isArray(item) ? item : [item];
}

export function averageBySido(items: AirKoreaItem[]): Record<string, number> {
  const sums = new Map<string, { total: number; count: number }>();
  for (const item of items) {
    const sido = item.sidoName?.trim();
    const pm25 = toMicrograms(item.pm25Value);
    if (!sido || pm25 === null) continue;
    const current = sums.get(sido) ?? { total: 0, count: 0 };
    sums.set(sido, { total: current.total + pm25, count: current.count + 1 });
  }
  const averages: Record<string, number> = {};
  for (const [sido, entry] of sums) {
    if (entry.count > 0) averages[sido] = Math.round(entry.total / entry.count);
  }
  return averages;
}

export function mergeRegionValues(regions: RegionAirQuality[], averages: Record<string, number>): { regions: RegionAirQuality[]; applied: number } {
  let applied = 0;
  const merged = regions.map((region) => {
    const sido = SIDO_BY_REGION[region.id];
    const value = sido ? averages[sido] : undefined;
    if (value === undefined) return region;
    applied += 1;
    return { ...region, value };
  });
  return { regions: applied > 0 ? merged : regions, applied };
}

export function listRequestedSido(regions: RegionAirQuality[]): string[] {
  const seen = new Set<string>();
  for (const region of regions) {
    const sido = SIDO_BY_REGION[region.id];
    if (sido) seen.add(sido);
  }
  return [...seen];
}

export function isAirQualityResult(value: unknown, expected: RegionAirQuality[]): value is AirQualityResult {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<AirQualityResult>;
  if (typeof candidate.updatedAt !== 'number') return false;
  if (candidate.source !== 'live' && candidate.source !== 'cache' && candidate.source !== 'dummy') return false;
  if (!Array.isArray(candidate.regions) || candidate.regions.length !== expected.length) return false;
  const expectedIds = new Set(expected.map((region) => region.id));
  return candidate.regions.every((region) => typeof region.id === 'string'
    && expectedIds.has(region.id)
    && typeof region.value === 'number'
    && Number.isFinite(region.value)
    && region.value >= 0
    && region.value <= PM25_MAX);
}

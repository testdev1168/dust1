import {
  averageBySido,
  extractItems,
  isAirQualityResult,
  listRequestedSido,
  mergeRegionValues,
  readResultCode,
  type AirKoreaItem,
  type AirKoreaPayload,
  type AirQualityResult,
} from './airkoreaParse';
import type { RegionAirQuality } from './airQuality';

const DEFAULT_ENDPOINT = 'https://apis.data.go.kr/B552584/ArpltnInforInqireSvc/getCtprvnRltmMesureDnsty';
const API_KEY = (import.meta.env.VITE_AIRKOREA_API_KEY ?? '').trim();
const ENDPOINT = (import.meta.env.VITE_AIRKOREA_ENDPOINT ?? DEFAULT_ENDPOINT).trim() || DEFAULT_ENDPOINT;

export const AIR_CACHE_KEY = 'dust-air-cache';
export const AIR_CACHE_TTL_MS = 30 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 8000;

export function isAirApiConfigured(): boolean {
  return API_KEY.length > 0;
}

function buildUrl(sidoName: string): string {
  const params = [
    `sidoName=${encodeURIComponent(sidoName)}`,
    'returnType=json',
    'numOfRows=100',
    'pageNo=1',
    'dataTerm=DAILY',
    'ver=1.0',
  ].join('&');
  const separator = ENDPOINT.includes('?') ? '&' : '?';
  return `${ENDPOINT}${separator}serviceKey=${API_KEY}&${params}`;
}

async function requestSido(sidoName: string): Promise<AirKoreaItem[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(buildUrl(sidoName), { signal: controller.signal, headers: { Accept: 'application/json' } });
    if (!response.ok) return [];
    const payload = (await response.json()) as AirKoreaPayload;
    const result = readResultCode(payload);
    if (result.code && result.code !== '00') return [];
    return extractItems(payload);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

function readCache(baseRegions: RegionAirQuality[]): AirQualityResult | null {
  try {
    const stored = window.localStorage.getItem(AIR_CACHE_KEY);
    if (!stored) return null;
    const parsed: unknown = JSON.parse(stored);
    return isAirQualityResult(parsed, baseRegions) ? parsed : null;
  } catch {
    return null;
  }
}

function writeCache(result: AirQualityResult): void {
  try {
    window.localStorage.setItem(AIR_CACHE_KEY, JSON.stringify(result));
  } catch {
    return;
  }
}

export async function loadAirQuality(baseRegions: RegionAirQuality[]): Promise<AirQualityResult> {
  const cached = readCache(baseRegions);

  if (!isAirApiConfigured()) {
    return cached
      ? { regions: cached.regions, source: 'cache', updatedAt: cached.updatedAt }
      : { regions: baseRegions, source: 'dummy', updatedAt: null };
  }

  if (cached && cached.updatedAt !== null && Date.now() - cached.updatedAt < AIR_CACHE_TTL_MS) {
    return { regions: cached.regions, source: 'cache', updatedAt: cached.updatedAt };
  }

  const responses = await Promise.all(listRequestedSido(baseRegions).map((sido) => requestSido(sido)));
  const merged = mergeRegionValues(cached?.regions ?? baseRegions, averageBySido(responses.flat()));

  if (merged.applied === 0) {
    return cached
      ? { regions: cached.regions, source: 'cache', updatedAt: cached.updatedAt }
      : { regions: baseRegions, source: 'dummy', updatedAt: null };
  }

  const result: AirQualityResult = { regions: merged.regions, source: 'live', updatedAt: Date.now() };
  writeCache(result);
  return result;
}

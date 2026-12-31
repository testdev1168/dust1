import { project } from './koreaGeo.ts';

export interface MapBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const LON_PER_LAT = 0.787064;

export const LAND_BOUNDS = { west: 125.06, east: 129.58, south: 33.1, north: 38.62 };

const LAND_WIDTH_SHARE = 0.9;
const MIN_LAT_SPAN = 6.9;
const LAND_SOUTH_SHARE = 0.86;

const X_PER_DEG = project(1, 0).x - project(0, 0).x;
const Y_PER_DEG = project(0, 0).y - project(0, 1).y;

const LAND_WIDTH_DEG = LAND_BOUNDS.east - LAND_BOUNDS.west;

export function createMapBox(aspect: number): MapBox {
  const ratio = aspect > 0 && Number.isFinite(aspect) ? aspect : 1;
  const latSpan = Math.max(MIN_LAT_SPAN, ((LAND_WIDTH_DEG / LAND_WIDTH_SHARE) * LON_PER_LAT) / ratio);
  const lonSpan = (latSpan * ratio) / LON_PER_LAT;
  const topLat = LAND_BOUNDS.south + LAND_SOUTH_SHARE * latSpan;
  const center = project((LAND_BOUNDS.west + LAND_BOUNDS.east) / 2, topLat - latSpan / 2);
  const width = lonSpan * X_PER_DEG;
  const height = latSpan * Y_PER_DEG;
  return { x: center.x - width / 2, y: center.y - height / 2, width, height };
}

export function toViewport(point: { x: number; y: number }, box: MapBox): { left: number; top: number } {
  return {
    left: (point.x - box.x) / box.width,
    top: (point.y - box.y) / box.height,
  };
}

export function toPercent(point: { x: number; y: number }, box: MapBox): { left: string; top: string } {
  const viewport = toViewport(point, box);
  return { left: `${viewport.left * 100}%`, top: `${viewport.top * 100}%` };
}

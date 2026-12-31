import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const SOURCES = {
  provinces: 'https://raw.githubusercontent.com/southkorea/southkorea-maps/master/kostat/2013/json/skorea_provinces_geo.json',
  municipalities: 'https://raw.githubusercontent.com/southkorea/southkorea-maps/master/kostat/2013/json/skorea_municipalities_geo.json',
};

const MAP_VIEW = { width: 360, height: 520 };
const PROJECTION = {
  k: 0.787064,
  minLon: 124.265625,
  maxLat: 42.985387,
  scale: 51.047836,
  offsetX: 49.1329,
  offsetY: 10.0,
};

const OUTLINE_TOLERANCE = 0.4;
const COUNTY_TOLERANCE = 1.0;
const OUTLINE_MIN_AREA = 0.6;
const COUNTY_MIN_AREA = 4;

function project(lon, lat) {
  return {
    x: (lon - PROJECTION.minLon) * PROJECTION.k * PROJECTION.scale + PROJECTION.offsetX,
    y: (PROJECTION.maxLat - lat) * PROJECTION.scale + PROJECTION.offsetY,
  };
}

function ringArea(points) {
  let area = 0;
  for (let index = 0; index < points.length; index += 1) {
    const current = points[index];
    const next = points[(index + 1) % points.length];
    area += current.x * next.y - next.x * current.y;
  }
  return Math.abs(area / 2);
}

function segmentDistance(point, start, end) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  if (dx === 0 && dy === 0) return Math.hypot(point.x - start.x, point.y - start.y);
  const raw = ((point.x - start.x) * dx + (point.y - start.y) * dy) / (dx * dx + dy * dy);
  const ratio = Math.max(0, Math.min(1, raw));
  return Math.hypot(point.x - (start.x + ratio * dx), point.y - (start.y + ratio * dy));
}

function simplify(points, tolerance) {
  if (points.length < 3) return points;
  let farthest = 0;
  let index = 0;
  for (let cursor = 1; cursor < points.length - 1; cursor += 1) {
    const distance = segmentDistance(points[cursor], points[0], points[points.length - 1]);
    if (distance > farthest) {
      farthest = distance;
      index = cursor;
    }
  }
  if (farthest <= tolerance) return [points[0], points[points.length - 1]];
  const head = simplify(points.slice(0, index + 1), tolerance);
  const tail = simplify(points.slice(index), tolerance);
  return [...head.slice(0, -1), ...tail];
}

function format(value) {
  return `${Math.round(value * 10) / 10}`;
}

function ringToPath(ring, tolerance, minArea) {
  const projected = ring.map(([lon, lat]) => project(lon, lat));
  if (ringArea(projected) < minArea) return null;
  const reduced = simplify(projected, tolerance);
  if (reduced.length < 3) return null;
  return `${reduced.map((point, index) => `${index === 0 ? 'M' : 'L'}${format(point.x)} ${format(point.y)}`).join('')}Z`;
}

function polygons(geometry) {
  if (geometry.type === 'Polygon') return [geometry.coordinates];
  if (geometry.type === 'MultiPolygon') return geometry.coordinates;
  throw new Error(`unsupported geometry: ${geometry.type}`);
}

async function load(key, url) {
  const directory = process.env.GEO_SOURCE_DIR;
  if (directory) return JSON.parse(readFileSync(join(directory, url.split('/').pop()), 'utf8'));
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${key}: ${url} -> HTTP ${response.status}`);
  return response.json();
}

const provinces = await load('provinces', SOURCES.provinces);
const municipalities = await load('municipalities', SOURCES.municipalities);

const provinceShapes = provinces.features.map((feature) => ({
  name: feature.properties.name,
  path: polygons(feature.geometry)
    .map((rings) => ringToPath(rings[0], OUTLINE_TOLERANCE, OUTLINE_MIN_AREA))
    .filter(Boolean)
    .join(''),
}));

const countyShapes = municipalities.features
  .flatMap((feature) => polygons(feature.geometry))
  .map((rings) => ringToPath(rings[0], COUNTY_TOLERANCE, COUNTY_MIN_AREA))
  .filter(Boolean);

const countyPath = countyShapes.join('');

const output = `export const MAP_VIEW = { width: ${MAP_VIEW.width}, height: ${MAP_VIEW.height} };

const PROJECTION = {
  k: ${PROJECTION.k},
  minLon: ${PROJECTION.minLon},
  maxLat: ${PROJECTION.maxLat},
  scale: ${PROJECTION.scale},
  offsetX: ${PROJECTION.offsetX},
  offsetY: ${PROJECTION.offsetY},
};

export function project(lon: number, lat: number): { x: number; y: number } {
  return {
    x: Math.round(((lon - PROJECTION.minLon) * PROJECTION.k * PROJECTION.scale + PROJECTION.offsetX) * 10) / 10,
    y: Math.round(((PROJECTION.maxLat - lat) * PROJECTION.scale + PROJECTION.offsetY) * 10) / 10,
  };
}

export const SOUTH_KOREA_PROVINCES: { name: string; path: string }[] = [
${provinceShapes.map((province) => `  { name: ${JSON.stringify(province.name)}, path: '${province.path}' },`).join('\n')}
];

export const SOUTH_KOREA_COUNTIES = '${countyPath}';
`;

writeFileSync(new URL('../src/data/koreaGeo.ts', import.meta.url), output);

const countPoints = (path) => (path.match(/[ML]/g) ?? []).length;
const outlinePoints = provinceShapes.reduce((total, province) => total + countPoints(province.path), 0);
const countyPoints = countPoints(countyPath);

console.log(`koreaGeo.ts         ${(output.length / 1024).toFixed(1)}KB`);
console.log(`시도 경계            ${provinceShapes.length}개 / ${outlinePoints} points`);
console.log(`시군 경계            ${countyShapes.length} rings / ${countyPoints} points`);

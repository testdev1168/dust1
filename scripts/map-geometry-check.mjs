import { createServer } from 'vite';

const TAB_SIZES = [
  [320, 466],
  [360, 538],
  [390, 742],
  [480, 698],
  [800, 750],
];

const PROVINCE_OF = {
  서울: '서울특별시',
  인천: '인천광역시',
  춘천: '강원도',
  대전: '대전광역시',
  광주: '광주광역시',
  대구: '대구광역시',
  부산: '부산광역시',
  제주: '제주특별자치도',
};

const LAND_MIN_LON = 125.06;
const LAND_MAX_LON = 129.58;

const failures = [];
const check = (condition, message) => {
  if (!condition) failures.push(message);
};

const subpaths = (path) => path
  .split('M')
  .filter(Boolean)
  .map((chunk) => chunk
    .replace(/Z/g, '')
    .trim()
    .split('L')
    .map((pair) => pair.trim().split(/\s+/).map(Number)));

const contains = ([px, py], polygon) => {
  let hit = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};

const server = await createServer({
  logLevel: 'error',
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true },
});

const rows = [];
try {
  const { MAP_WINDOW, SOUTH_KOREA_PROVINCES, createMapBox, project, toPercent } = await server.ssrLoadModule('/src/data/koreaGeo.ts');
  const { DEFAULT_REGIONS } = await server.ssrLoadModule('/src/data/airQuality.ts');

  for (const region of DEFAULT_REGIONS) {
    const province = SOUTH_KOREA_PROVINCES.find((item) => item.name === PROVINCE_OF[region.name]);
    check(Boolean(province), `${region.name}: 대응하는 시/도 경로가 없음`);
    if (!province) continue;
    const inside = subpaths(province.path).some((polygon) => contains([region.x, region.y], polygon));
    check(inside, `${region.name}: 마커 좌표가 ${province.name} 경계 밖에 있음`);
  }

  for (const [width, height] of TAB_SIZES) {
    const box = createMapBox(width / height);
    const fraction = (point) => {
      const { top } = toPercent(point, box);
      return Number.parseFloat(top) / 100;
    };
    const fractionX = (point) => {
      const { left } = toPercent(point, box);
      return Number.parseFloat(left) / 100;
    };

    const jeju = fraction(project(126.5312, 33.4996));
    const seoul = fraction(project(126.978, 37.5665));
    const busan = fraction(project(129.0756, 35.1796));
    const landLeft = fractionX(project(LAND_MIN_LON, 36));
    const landRight = fractionX(project(LAND_MAX_LON, 36));
    const landWidth = landRight - landLeft;
    const southSpan = busan - seoul;

    check(jeju > seoul, `[${width}x${height}] 제주 마커가 서울보다 위에 있음`);
    check(jeju <= .80, `[${width}x${height}] 제주 마커가 예보 카드 영역으로 내려감 (${(jeju * 100).toFixed(1)}%)`);
    check(seoul >= .22, `[${width}x${height}] 서울 마커가 검색 헤더 영역으로 올라감 (${(seoul * 100).toFixed(1)}%)`);
    check(southSpan >= .28 && southSpan <= .34, `[${width}x${height}] 남한 세로 비중이 참고 이미지 범위를 벗어남 (${(southSpan * 100).toFixed(1)}%)`);

    const aspect = width / height;
    if (aspect <= .75) {
      check(landWidth >= .66, `[${width}x${height}] 육지 가로 비중이 좁음 (${(landWidth * 100).toFixed(1)}%)`);
    }

    if (aspect >= .50) {
      check(landLeft >= .01, `[${width}x${height}] 서해안이 화면 왼쪽에서 잘림 (${(landLeft * 100).toFixed(1)}%)`);
      check(landRight <= .99, `[${width}x${height}] 동해안이 화면 오른쪽에서 잘림 (${(landRight * 100).toFixed(1)}%)`);
    }

    rows.push({
      size: `${width}x${height}`,
      window: `${MAP_WINDOW.centerLon} / ${MAP_WINDOW.centerLat} / ${MAP_WINDOW.latSpan}`,
      seoul: (seoul * 100).toFixed(1),
      jeju: (jeju * 100).toFixed(1),
      land: (landWidth * 100).toFixed(1),
      westMargin: (landLeft * 100).toFixed(1),
    });
  }
} finally {
  await server.close().catch(() => {});
}

for (const row of rows) {
  console.log(`${row.size}: 서울=${row.seoul}% 제주=${row.jeju}% 육지폭=${row.land}% 서해여백=${row.westMargin}%`);
}

if (failures.length > 0) {
  console.error(`\n${failures.length}개 지도 기하 검증 실패:\n- ${failures.join('\n- ')}`);
  process.exitCode = 1;
} else {
  console.log(`\n${TAB_SIZES.length}개 탭 크기 지도 기하 검증 통과`);
}

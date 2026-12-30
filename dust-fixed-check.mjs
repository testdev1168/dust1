import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const viewports = [
  { width: 320, height: 568 },
  { width: 360, height: 640 },
  { width: 390, height: 844 },
  { width: 480, height: 800 },
  { width: 800, height: 900 },
];
const tabs = ['홈', '지도', '마스크', '마이'];
const failures = [];
const results = [];
const server = await createServer({
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 4173, strictPort: true },
});
let browser;

const check = (condition, message) => {
  if (!condition) failures.push(message);
};

const checkMapInteractions = async (page, label) => {
  check(await page.locator('.map-marker').count() === 8, `${label}: 지역 마커 8개 없음`);
  check(await page.locator('.map-legend-labels span').count() === 4, `${label}: 등급 범례 4개 없음`);
  check(await page.locator('.heat-contours circle').count() === 16, `${label}: 히트맵 등고선 없음`);
  check(await page.locator('.marker-leaders line').count() === 8, `${label}: 마커 연결선 8개 없음`);

  for (const region of ['서울', '인천', '춘천', '대전', '광주', '대구', '부산', '제주']) {
    await page.getByRole('button', { name: new RegExp(region) }).click();
    await page.locator('.map-popup').filter({ hasText: region }).waitFor({ state: 'visible' });
    await page.waitForTimeout(400);
    const metrics = await page.evaluate(() => {
      const canvas = document.querySelector('.map-canvas').getBoundingClientRect();
      const popupElement = document.querySelector('.map-popup');
      const popup = popupElement.getBoundingClientRect();
      const markers = Array.from(document.querySelectorAll('.map-marker')).map((element) => {
        const rect = element.getBoundingClientRect();
        return { name: element.textContent, left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
      });
      const overlaps = [];
      for (let i = 0; i < markers.length; i += 1) {
        for (let j = i + 1; j < markers.length; j += 1) {
          const a = markers[i];
          const b = markers[j];
          if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) overlaps.push([a.name, b.name]);
        }
      }
      const outsideMarkers = markers.filter((marker) => marker.left < canvas.left - 1 || marker.right > canvas.right + 1 || marker.top < canvas.top - 1 || marker.bottom > canvas.bottom + 1).map((marker) => marker.name);
      return {
        popupText: popupElement.textContent,
        overlaps,
        outsideMarkers,
        popupInside: popup.left >= canvas.left - 1 && popup.right <= canvas.right + 1 && popup.top >= canvas.top - 1 && popup.bottom <= canvas.bottom + 1,
      };
    });
    const regionLabel = `${label} ${region}`;
    check(metrics.popupText.includes(region), `${regionLabel}: 팝업 지역 불일치`);
    check(metrics.overlaps.length === 0, `${regionLabel}: 마커 겹침 ${JSON.stringify(metrics.overlaps)}`);
    check(metrics.outsideMarkers.length === 0, `${regionLabel}: 마커 잘림 ${metrics.outsideMarkers.join(',')}`);
    check(metrics.popupInside, `${regionLabel}: 팝업이 지도 밖으로 잘림`);
  }

  const slider = page.getByRole('slider', { name: '예보 시간' });
  await slider.focus();
  await page.keyboard.press('End');
  await page.waitForTimeout(400);
  check(await slider.inputValue() === '24', `${label}: 예보 슬라이더 +24h 미동작`);
  await page.keyboard.press('Home');
  await page.waitForTimeout(400);
  check(await slider.inputValue() === '0', `${label}: 예보 슬라이더 현재 시각 복귀 미동작`);

  const windButton = page.getByRole('button', { name: '바람 표시' });
  await windButton.click();
  check(await windButton.getAttribute('aria-pressed') === 'false', `${label}: 바람 끄기 미동작`);
  check(await page.locator('.wind-streams').count() === 0, `${label}: 바람 레이어가 사라지지 않음`);
  await windButton.click();
  check(await windButton.getAttribute('aria-pressed') === 'true', `${label}: 바람 켜기 미동작`);
  check(await page.locator('.wind-streams path').count() === 9, `${label}: 바람 레이어 9개 없음`);

  const search = page.getByRole('textbox', { name: '지역 검색' });
  await search.fill('대구');
  const result = page.locator('.search-results button').filter({ hasText: '대구' });
  await result.waitFor({ state: 'visible' });
  await result.click();
  await page.locator('.map-popup').filter({ hasText: '대구' }).waitFor({ state: 'visible' });
  await page.waitForTimeout(400);
  check(await search.inputValue() === '', `${label}: 지역 선택 후 검색어가 남음`);
};

try {
  await server.listen();
  browser = await chromium.launch({ headless: true });

  for (const viewport of viewports) {
    const page = await browser.newPage({
      viewport,
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 1,
    });
    await page.goto('http://127.0.0.1:4173', { waitUntil: 'networkidle' });

    for (const [index, tab] of tabs.entries()) {
      if (index > 0) await page.getByRole('button', { name: tab, exact: true }).click();
      await page.waitForTimeout(300);

      const metrics = await page.evaluate(() => {
        const root = document.documentElement;
        const shell = document.querySelector('.app-shell').getBoundingClientRect();
        const nav = document.querySelector('.bottom-nav').getBoundingClientRect();
        const tabPage = document.querySelector('.tab-page');
        const tabBounds = tabPage.getBoundingClientRect();
        return {
          viewportWidth: window.innerWidth,
          viewportHeight: window.innerHeight,
          documentWidth: root.scrollWidth,
          documentHeight: root.scrollHeight,
          bodyWidth: document.body.scrollWidth,
          bodyHeight: document.body.scrollHeight,
          shellTop: shell.top,
          shellBottom: shell.bottom,
          navTop: nav.top,
          navBottom: nav.bottom,
          tabBottom: tabBounds.bottom,
          tabClientWidth: tabPage.clientWidth,
          tabScrollWidth: tabPage.scrollWidth,
          tabClientHeight: tabPage.clientHeight,
          tabScrollHeight: tabPage.scrollHeight,
          tabOverflowY: getComputedStyle(tabPage).overflowY,
        };
      });
      const label = `${viewport.width}x${viewport.height} ${tab}`;
      check(metrics.documentWidth <= viewport.width + 1, `${label}: 문서 가로 스크롤 ${metrics.documentWidth}px`);
      check(metrics.documentHeight <= viewport.height + 1, `${label}: 문서 세로 스크롤 ${metrics.documentHeight}px`);
      check(metrics.bodyWidth <= viewport.width + 1, `${label}: body 가로 스크롤 ${metrics.bodyWidth}px`);
      check(metrics.bodyHeight <= viewport.height + 1, `${label}: body 세로 스크롤 ${metrics.bodyHeight}px`);
      check(metrics.shellTop >= -1 && metrics.shellBottom <= viewport.height + 1, `${label}: 앱 셸이 viewport를 벗어남`);
      check(metrics.navTop >= 0 && metrics.navBottom <= viewport.height + 1, `${label}: 하단 내비게이션이 viewport를 벗어남`);
      check(metrics.tabBottom <= metrics.navTop + 1, `${label}: 탭 스크롤 영역이 내비게이션과 겹침 (${metrics.tabBottom.toFixed(1)} > ${metrics.navTop.toFixed(1)})`);
      check(metrics.tabScrollWidth <= metrics.tabClientWidth + 1, `${label}: 탭 가로 스크롤 ${metrics.tabScrollWidth}px`);
      check(['auto', 'scroll'].includes(metrics.tabOverflowY), `${label}: 탭 내부 스크롤 없음 (${metrics.tabOverflowY})`);

      const reach = await page.evaluate(() => {
        const tabPage = document.querySelector('.tab-page');
        tabPage.scrollTop = tabPage.scrollHeight;
        const nav = document.querySelector('.bottom-nav').getBoundingClientRect();
        const children = Array.from(tabPage.children).filter((element) => element.getBoundingClientRect().height > 0);
        const controls = Array.from(tabPage.querySelectorAll('button, input, a')).filter((element) => element.getBoundingClientRect().height > 0);
        const last = children.at(-1).getBoundingClientRect();
        const lastControl = controls.at(-1).getBoundingClientRect();
        return {
          lastBottom: last.bottom,
          lastControlBottom: lastControl.bottom,
          navTop: nav.top,
          scrollTop: tabPage.scrollTop,
        };
      });
      check(reach.lastBottom <= reach.navTop + 1, `${label}: 마지막 카드가 내비게이션에 가림 (${reach.lastBottom.toFixed(1)} > ${reach.navTop.toFixed(1)})`);
      check(reach.lastControlBottom <= reach.navTop + 1, `${label}: 마지막 컨트롤이 내비게이션에 가림`);
      results.push({ label, ...metrics, ...reach });
      if (tab === '지도') {
        await checkMapInteractions(page, label);
        console.log(`${label}: 8개 지역·검색·바람·예보 검증 통과`);
      }
    }
    await page.close();
  }
} finally {
  if (browser) await browser.close();
  await server.close();
}

for (const result of results) {
  console.log(`${result.label}: document=${result.documentWidth}x${result.documentHeight}, tab=${result.tabClientHeight}/${result.tabScrollHeight}, last=${result.lastBottom.toFixed(1)}, nav=${result.navTop.toFixed(1)}`);
}
if (failures.length > 0) {
  console.error(`\n${failures.length}개 검증 실패:\n- ${failures.join('\n- ')}`);
  process.exitCode = 1;
} else {
  console.log(`\n${results.length}개 뷰포트 화면 및 지도 지역 선택 검증 통과`);
}

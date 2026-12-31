import { browserBlocker, reportSkip } from './scripts/browser-guard.mjs';

const blocker = browserBlocker();
if (blocker) {
  reportSkip('test:mobile', blocker);
  process.exit(0);
}

const { chromium } = await import('@playwright/test');
const { createServer } = await import('vite');

const viewports = [
  { width: 320, height: 568 },
  { width: 360, height: 640 },
  { width: 390, height: 844 },
  { width: 480, height: 800 },
  { width: 800, height: 900 },
];
const tabs = ['홈', '지도', '마스크', '마이'];
const fixedHeightTabs = new Set(['지도']);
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
      if (fixedHeightTabs.has(tab)) {
        check(metrics.tabOverflowY === 'hidden', `${label}: 지도 탭은 문서 스크롤을 쓰지 않아야 함 (${metrics.tabOverflowY})`);
        check(metrics.tabScrollHeight <= metrics.tabClientHeight + 1, `${label}: 지도 탭 내용이 탭 높이를 넘음 (${metrics.tabScrollHeight} > ${metrics.tabClientHeight})`);
      } else {
        check(['auto', 'scroll'].includes(metrics.tabOverflowY), `${label}: 탭 내부 스크롤 없음 (${metrics.tabOverflowY})`);
      }

      if (fixedHeightTabs.has(tab)) {
        await page.waitForSelector('.map-popup');
        await page.waitForTimeout(300);
        const clipping = await page.evaluate(() => {
          const tabRect = document.querySelector('.tab-page').getBoundingClientRect();
          const canvas = document.querySelector('.map-canvas').getBoundingClientRect();
          const card = document.querySelector('.forecast-slider').getBoundingClientRect();
          const popup = document.querySelector('.map-popup').getBoundingClientRect();
          const markers = Array.from(document.querySelectorAll('.map-marker')).map((marker) => {
            const rect = marker.getBoundingClientRect();
            return { name: marker.getAttribute('aria-label') ?? '', selected: marker.classList.contains('selected'), top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right };
          });
          return {
            tab: { top: tabRect.top, left: tabRect.left, right: tabRect.right },
            canvas: { top: canvas.top, bottom: canvas.bottom },
            card: { top: card.top },
            popup: { top: popup.top, bottom: popup.bottom, left: popup.left, right: popup.right },
            markers,
          };
        });
        check(clipping.popup.top >= clipping.tab.top - 1, `${label}: 지도 팝업이 탭 위로 잘림 (${clipping.popup.top.toFixed(1)} < ${clipping.tab.top.toFixed(1)})`);
        check(clipping.popup.top >= clipping.canvas.top - 1, `${label}: 지도 팝업이 지도 영역 위로 나감`);
        check(clipping.popup.bottom <= clipping.card.top + 1, `${label}: 지도 팝업이 예보 카드에 가림 (${clipping.popup.bottom.toFixed(1)} > ${clipping.card.top.toFixed(1)})`);
        check(clipping.popup.left >= clipping.tab.left - 1 && clipping.popup.right <= clipping.tab.right + 1, `${label}: 지도 팝업이 가로로 잘림`);
        for (const marker of clipping.markers) {
          if (marker.selected) continue;
          const overlapsPopup = marker.left < clipping.popup.right - 1 && marker.right > clipping.popup.left + 1 && marker.top < clipping.popup.bottom - 1 && marker.bottom > clipping.popup.top + 1;
          check(!overlapsPopup, `${label}: 지도 팝업이 ${marker.name} 마커를 가림 (popup=${clipping.popup.left.toFixed(1)},${clipping.popup.top.toFixed(1)}~${clipping.popup.right.toFixed(1)},${clipping.popup.bottom.toFixed(1)} / marker=${marker.left.toFixed(1)},${marker.top.toFixed(1)}~${marker.right.toFixed(1)},${marker.bottom.toFixed(1)})`);
        }
        for (const marker of clipping.markers) {
          check(marker.left >= clipping.tab.left - 1 && marker.right <= clipping.tab.right + 1, `${label}: ${marker.name} 마커가 가로로 잘림`);
          check(marker.top >= clipping.tab.top - 1, `${label}: ${marker.name} 마커가 위로 잘림`);
          check(marker.bottom <= clipping.card.top + 1, `${label}: ${marker.name} 마커가 예보 카드에 가림 (${marker.bottom.toFixed(1)} > ${clipping.card.top.toFixed(1)})`);
        }
        console.log(`${label} 지도: canvas=${clipping.canvas.top.toFixed(1)}~${clipping.canvas.bottom.toFixed(1)}, card=${clipping.card.top.toFixed(1)}, popup=${clipping.popup.top.toFixed(1)}~${clipping.popup.bottom.toFixed(1)}, markers=${clipping.markers.map((marker) => `${marker.name.split(' ')[0]}:${marker.bottom.toFixed(0)}`).join('/')}`);
      }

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
  console.log(`\n${results.length}개 뷰포트 화면 검증 통과`);
}

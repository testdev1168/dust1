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
      const tabScrolls = ['auto', 'scroll'].includes(metrics.tabOverflowY);
      const tabContentFits = metrics.tabScrollHeight <= metrics.tabClientHeight + 1;
      check(
        tabScrolls || tabContentFits,
        `${label}: 탭 내부 스크롤 없음 (${metrics.tabOverflowY}, ${metrics.tabClientHeight}/${metrics.tabScrollHeight})`,
      );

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

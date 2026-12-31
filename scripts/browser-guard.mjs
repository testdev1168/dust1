import { existsSync } from 'node:fs';

const linuxLibraries = [
  '/usr/lib/x86_64-linux-gnu/libglib-2.0.so.0',
  '/usr/lib/aarch64-linux-gnu/libglib-2.0.so.0',
  '/lib/x86_64-linux-gnu/libglib-2.0.so.0',
  '/lib/aarch64-linux-gnu/libglib-2.0.so.0',
  '/usr/lib64/libglib-2.0.so.0',
  '/lib64/libglib-2.0.so.0',
  '/usr/lib/libglib-2.0.so.0',
];

export function browserBlocker() {
  if (process.platform !== 'linux') return null;
  if (process.env.CI) return null;
  if (process.env.ALLOW_LOCAL_BROWSER === '1') return null;
  if (linuxLibraries.some((library) => existsSync(library))) return null;
  return 'libglib-2.0.so.0';
}

export function reportSkip(script, blocker) {
  console.log(`[skip] ${script}: 이 환경에는 ${blocker}가 없어 Chromium을 띄울 수 없습니다.`);
  console.log('[skip] 브라우저 검증은 PR의 CI·Screenshots 워크플로에서 실행합니다.');
  console.log('[skip] 강제 실행은 ALLOW_LOCAL_BROWSER=1, 브라우저 설치를 먼저 반복하지 마세요.');
}

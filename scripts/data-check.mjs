import { averageBySido, extractItems, isAirQualityResult, listRequestedSido, mergeRegionValues, readResultCode } from '../src/data/airkoreaParse.ts';
import { MAP_VIEW, SOUTH_KOREA_COUNTIES, SOUTH_KOREA_PROVINCES, project } from '../src/data/koreaGeo.ts';
import { LAND_BOUNDS, createMapBox, toPercent, toViewport } from '../src/data/koreaView.ts';
import { NORTH_KOREA_PATH } from '../src/data/koreaPeninsulaNorth.ts';
import {
  NOTIFICATION_SLOTS,
  appendSent,
  dayKey,
  dueNotifications,
  isSlotDue,
  readLog,
} from '../src/lib/notificationSchedule.ts';

let failures = 0;

function check(name, condition) {
  if (condition) return;
  failures += 1;
  console.error(`FAIL ${name}`);
}

function equal(name, actual, expected) {
  check(`${name} (expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)})`, JSON.stringify(actual) === JSON.stringify(expected));
}

const REGIONS = ['seoul', 'incheon', 'chuncheon', 'daejeon', 'gwangju', 'daegu', 'busan', 'jeju']
  .map((id) => ({ id, name: id, value: 50, x: 0, y: 0 }));

const settings = { commute: true, leave: true, stock: true };
const air = { locationName: '삼성동', value: 85, levelLabel: '매우 나쁨', mask: 'KF94' };
const at = (hour, minute) => new Date(2026, 11, 30, hour, minute, 0);
const emptyLog = (now) => ({ date: dayKey(now), sent: [] });

const payload = (item) => ({ response: { header: { resultCode: '00', resultMsg: 'NORMAL_SERVICE' }, body: { items: { item }, totalCount: 1 } } });

equal('extractItems single', extractItems(payload({ sidoName: '서울', pm25Value: '30' })).length, 1);
equal('extractItems array', extractItems(payload([{ sidoName: '서울' }, { sidoName: '부산' }])).length, 2);
equal('extractItems empty', extractItems({ response: { body: {} } }).length, 0);
equal('extractItems no body', extractItems({}).length, 0);
equal('readResultCode', readResultCode(payload({})), { code: '00', message: 'NORMAL_SERVICE' });

const averages = averageBySido([
  { sidoName: '서울', pm25Value: '30' },
  { sidoName: '서울', pm25Value: '41' },
  { sidoName: '서울', pm25Value: '-' },
  { sidoName: '서울', pm25Value: '' },
  { sidoName: '서울', pm25Value: '9999' },
  { sidoName: '부산', pm25Value: '12.4' },
  { sidoName: '대구' },
  { pm25Value: '80' },
]);
equal('averageBySido averages', averages, { 서울: 36, 부산: 12 });

const merged = mergeRegionValues(REGIONS, { 서울: 85, 강원: 42 });
equal('merge applied count', merged.applied, 2);
equal('merge seoul value', merged.regions.find((region) => region.id === 'seoul').value, 85);
equal('merge chuncheon value', merged.regions.find((region) => region.id === 'chuncheon').value, 42);
equal('merge untouched value', merged.regions.find((region) => region.id === 'busan').value, 50);
equal('merge keeps coordinates', merged.regions[0].x, 0);
equal('merge no match keeps list', mergeRegionValues(REGIONS, { 경기: 10 }).applied, 0);
check('merge no match returns same reference', mergeRegionValues(REGIONS, { 경기: 10 }).regions === REGIONS);
equal('listRequestedSido', listRequestedSido(REGIONS), ['서울', '인천', '강원', '대전', '광주', '대구', '부산', '제주']);

const validResult = { regions: REGIONS, source: 'live', updatedAt: 1 };
check('isAirQualityResult accepts valid', isAirQualityResult(validResult, REGIONS));
check('isAirQualityResult rejects null', !isAirQualityResult(null, REGIONS));
check('isAirQualityResult rejects missing region', !isAirQualityResult({ ...validResult, regions: REGIONS.slice(1) }, REGIONS));
check('isAirQualityResult rejects bad source', !isAirQualityResult({ ...validResult, source: 'api' }, REGIONS));
check('isAirQualityResult rejects NaN value', !isAirQualityResult({ ...validResult, regions: REGIONS.map((region, index) => (index === 0 ? { ...region, value: Number.NaN } : region)) }, REGIONS));

check('commute slot due at 08:00', isSlotDue(NOTIFICATION_SLOTS.commute, at(8, 0)));
check('commute slot due at 11:59', isSlotDue(NOTIFICATION_SLOTS.commute, at(11, 59)));
check('commute slot not due at 07:59', !isSlotDue(NOTIFICATION_SLOTS.commute, at(7, 59)));
check('commute slot closed at 12:00', !isSlotDue(NOTIFICATION_SLOTS.commute, at(12, 0)));
check('leave slot due at 18:00', isSlotDue(NOTIFICATION_SLOTS.leave, at(18, 0)));

equal('08:30 sends commute only', dueNotifications({ settings, log: emptyLog(at(8, 30)), now: at(8, 30), inventory: 8, air }).map((message) => message.kind), ['commute']);
equal('07:30 sends nothing', dueNotifications({ settings, log: emptyLog(at(7, 30)), now: at(7, 30), inventory: 8, air }), []);
equal('18:10 sends leave', dueNotifications({ settings, log: emptyLog(at(18, 10)), now: at(18, 10), inventory: 8, air }).map((message) => message.kind), ['leave']);
equal('low stock sends stock', dueNotifications({ settings, log: emptyLog(at(14, 0)), now: at(14, 0), inventory: 2, air }).map((message) => message.kind), ['stock']);
equal('stock above threshold silent', dueNotifications({ settings, log: emptyLog(at(14, 0)), now: at(14, 0), inventory: 5, air }).map((message) => message.kind), []);
equal('disabled settings silent', dueNotifications({ settings: { commute: false, leave: false, stock: false }, log: emptyLog(at(9, 0)), now: at(9, 0), inventory: 0, air }), []);
equal('already sent commute skipped', dueNotifications({ settings, log: { date: dayKey(at(8, 30)), sent: ['commute'] }, now: at(8, 30), inventory: 8, air }), []);

const commuteMessage = dueNotifications({ settings, log: emptyLog(at(8, 30)), now: at(8, 30), inventory: 8, air })[0];
equal('commute title', commuteMessage.title, '삼성동 85');
equal('commute body', commuteMessage.body, '매우 나쁨 · KF94');
const noMaskMessage = dueNotifications({ settings, log: emptyLog(at(8, 30)), now: at(8, 30), inventory: 8, air: { ...air, mask: null, levelLabel: '좋음' } })[0];
equal('body without mask', noMaskMessage.body, '좋음');

equal('readLog empty', readLog(null, at(8, 30)), { date: '2026-12-30', sent: [] });
equal('readLog resets other day', readLog(JSON.stringify({ date: '2026-12-29', sent: ['commute'] }), at(8, 30)), { date: '2026-12-30', sent: [] });
equal('readLog keeps same day', readLog(JSON.stringify({ date: '2026-12-30', sent: ['commute'] }), at(8, 30)), { date: '2026-12-30', sent: ['commute'] });
equal('readLog drops unknown kinds', readLog(JSON.stringify({ date: '2026-12-30', sent: ['commute', 'push'] }), at(8, 30)).sent, ['commute']);
equal('readLog survives broken json', readLog('{oops', at(8, 30)), { date: '2026-12-30', sent: [] });
equal('appendSent dedupes', appendSent({ date: '2026-12-30', sent: ['commute'] }, ['commute', 'stock'], at(9, 0)).sent, ['commute', 'stock']);

const pathPoints = (path) => (path.match(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g) ?? []).map((pair) => pair.split(' ').map(Number));
const allProvincePoints = SOUTH_KOREA_PROVINCES.flatMap((province) => pathPoints(province.path));

check('province count is 17', SOUTH_KOREA_PROVINCES.length === 17);
check('province names filled', SOUTH_KOREA_PROVINCES.every((province) => province.name.length > 1 && province.path.startsWith('M') && province.path.endsWith('Z')));
check('province paths carry detail', allProvincePoints.length > 2000);
check('province paths stay in view', allProvincePoints.every(([x, y]) => x > -5 && x < MAP_VIEW.width + 5 && y > -5 && y < MAP_VIEW.height + 5));
check('county path exists', SOUTH_KOREA_COUNTIES.length > 20000 && SOUTH_KOREA_COUNTIES.startsWith('M'));
check('north context path exists', NORTH_KOREA_PATH.startsWith('M') && NORTH_KOREA_PATH.endsWith('Z'));
equal('project seoul', project(126.978, 37.5665), { x: 158.1, y: 286.6 });
equal('project jeju', project(126.5312, 33.4996), { x: 140.2, y: 494.2 });

const landFractions = (aspect) => {
  const box = createMapBox(aspect);
  const west = toViewport(project(LAND_BOUNDS.west, 0), box).left;
  const east = toViewport(project(LAND_BOUNDS.east, 0), box).left;
  const north = toViewport(project(0, LAND_BOUNDS.north), box).top;
  const south = toViewport(project(0, LAND_BOUNDS.south), box).top;
  return { box, west, east, north, south };
};

for (const aspect of [0.5, 0.53, 0.69, 0.85]) {
  const { box, west, east, north, south } = landFractions(aspect);
  check(`map box keeps aspect ${aspect}`, Math.abs(box.width / box.height - aspect) < 0.01);
  check(`land inside width ${aspect}`, west > -0.02 && east < 1.02 && east - west > 0.55 && east - west <= 0.96);
  check(`land inside height ${aspect}`, north > -0.02 && south < 1.02 && south - north > 0.6);
  const seoul = toViewport(project(126.978, 37.5665), box).top;
  const jeju = toViewport(project(126.5312, 33.4996), box).top;
  check(`seoul sits above middle ${aspect}`, seoul > 0.15 && seoul < 0.4);
  check(`jeju sits near bottom ${aspect}`, jeju > 0.6 && jeju < 0.95 && jeju > seoul);
}

equal('toPercent maps land centre', toPercent({ x: 100, y: 50 }, { x: 0, y: 0, width: 200, height: 100 }), { left: '50%', top: '50%' });
equal('createMapBox falls back on bad aspect', createMapBox(0).height, createMapBox(1).height);

if (failures > 0) {
  console.error(`\n${failures} check(s) failed`);
  process.exit(1);
}

console.log('data checks PASS (airkorea parse, region merge, notification schedule, geo paths, map window)');

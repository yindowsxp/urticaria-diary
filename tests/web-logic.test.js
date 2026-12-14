/* 荨情记 Web 纯逻辑回归测试（Node，无浏览器依赖） */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

let failed = 0;
let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log('PASS ' + name);
  } catch (e) {
    failed += 1;
    console.error('FAIL ' + name + '\n  ' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join('\n  ') : e));
  }
}
function eq(actual, expected, msg) {
  const a = JSON.stringify(actual), b = JSON.stringify(expected);
  if (a !== b) throw new Error((msg || 'assertion failed') + ': expected ' + b + ', got ' + a);
}
function ok(cond, msg) {
  if (!cond) throw new Error(msg || 'expected truthy');
}

function loadApp() {
  const code = fs.readFileSync(path.join(__dirname, '..', 'assets', 'app.js'), 'utf8');
  const sandbox = {};
  sandbox.window = sandbox;
  sandbox.global = sandbox;
  sandbox.__urtiNoBoot = true;
  sandbox.setTimeout = function () {};
  sandbox.clearTimeout = function () {};
  sandbox.localStorage = { getItem: () => '', setItem: () => {} };
  sandbox.console = console;
  sandbox.Math = Math;
  sandbox.JSON = JSON;
  sandbox.Date = Date;
  sandbox.Number = Number;
  sandbox.Array = Array;
  sandbox.Object = Object;
  sandbox.String = String;
  sandbox.parseInt = parseInt;
  sandbox.parseFloat = parseFloat;
  sandbox.isNaN = isNaN;
  function fakeEl() {
    return {
      addEventListener: () => {},
      style: {},
      classList: { add: () => {}, remove: () => {}, toggle: () => {} },
      querySelectorAll: () => [],
      appendChild: () => {}
    };
  }
  sandbox.document = {
    addEventListener: () => {},
    querySelectorAll: () => [],
    getElementById: () => fakeEl(),
    createElement: () => fakeEl(),
    title: ''
  };
  sandbox.location = { reload: () => {} };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: 'assets/app.js' });
  return sandbox.window.__urtiTest;
}

const T = loadApp();
ok(T, 'app.js 暴露 __urtiTest');

function loadI18n() {
  const code = fs.readFileSync(path.join(__dirname, '..', 'assets', 'i18n.js'), 'utf8');
  const sandbox = { window: {}, console };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: 'assets/i18n.js' });
  return sandbox.window.I18N;
}

function datesFrom(base, n) {
  const out = [];
  const d = new Date(base + 'T00:00:00');
  for (let i = 0; i < n; i++) {
    const x = new Date(d.getTime() + i * 86400000);
    out.push(x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'));
  }
  return out;
}

test('UAS7 缺日不算 0 且标记不完整', () => {
  const dates = datesFrom('2026-12-08', 7);
  const attacks = [
    { date: dates[0], wheals: 3, itch: 3 },
    { date: dates[1], wheals: 2, itch: 2 },
    { date: dates[3], wheals: 1, itch: 1 }
  ];
  const s = T.uas7SummaryFromAttacks(attacks, dates);
  eq(s.recordedDays, 3, 'recordedDays');
  eq(s.totalDays, 7, 'totalDays');
  eq(s.sum, 6 + 4 + 2, 'sum 不把缺日记 0');
  ok(s.incomplete, 'incomplete');
  ok(!s.complete, 'not complete');
  eq(T.uas7Display(s), '不完整 3/7（缺日不计为 0）', 'display');
});

test('UAS7 记满 7 天后按标准切点分级', () => {
  const dates = datesFrom('2026-12-08', 7);
  const attacks = dates.map((d, i) => ({ date: d, wheals: i === 0 ? 3 : 0, itch: i === 0 ? 3 : 0 }));
  const s = T.uas7SummaryFromAttacks(attacks, dates);
  eq(s.recordedDays, 7);
  eq(s.complete, true);
  eq(s.sum, 6);
  eq(T.uas7Grade(0), '控制良好');
  eq(T.uas7Grade(15), '轻度活动');
  eq(T.uas7Grade(16), '中度活动');
  eq(T.uas7Grade(28), '重度活动');
});

test('当日多次记录取最高分', () => {
  const attacks = [
    { date: '2026-12-10', wheals: 1, itch: 1 },
    { date: '2026-12-10', wheals: 3, itch: 2 },
    { date: '2026-12-10', wheals: 2, itch: 2 }
  ];
  eq(T.dayUasFromAttacks(attacks, '2026-12-10'), 5);
});

test('UCT 第 4 题恢复标准表述且 12 分为控制良好切点', () => {
  ok(/加用药物/.test(T.uctQuestion4()), 'Q4 包含加用药物');
  ok(/过去 4 周/.test(T.uctQuestion4()), 'Q4 包含过去4周');
  eq(T.uctScore({ a: [1, 1, 1, 1] }), 12, '总分 12');
  eq(T.uctGrade(12), '控制良好');
  eq(T.uctGrade(11), '控制欠佳');
});

test('就诊摘要 UCT 按区间过滤', () => {
  const dates = datesFrom('2026-11-16', 28);
  T.setData({
    uctLogs: [
      { date: '2026-10-01', a: [1, 1, 1, 1] },
      { date: dates[10], a: [0, 0, 0, 0] },
      { date: dates[20], a: [2, 2, 2, 2] }
    ]
  });
  const u = T.latestUctIn(dates);
  eq(u.date, dates[20], '只取区间内最新 UCT');
});

test('周/月报告未结束时与上期同期比较', () => {
  const cur = T.periodDates('week');
  const prev = T.prevPeriodDates('week');
  const same = prev.slice(0, cur.length);
  eq(same.length, cur.length, '同期天数相同');
  ok(same[same.length - 1] < cur[0], '上期同期早于本期');
});

test('医生报告写明当日多次记录取最高分', () => {
  const dates = T.visitDates('4w');
  T.setData({ attacks: [], settings: { lastVisit: '' } });
  const lines = T.visitLines(dates);
  ok(lines.some(l => l.indexOf('当日多次记录取最高分') >= 0), '包含计分说明');
});

test('急诊提示在界面与报告中一致', () => {
  const dates = T.visitDates('4w');
  const notice = T.emergencyNotice();
  ok(notice.indexOf('胸闷') >= 0 && notice.indexOf('120') >= 0, '统一提示包含胸闷与 120');
  T.setData({ attacks: [], settings: { lastVisit: '' } });
  ok(!T.visitLines(dates).some(l => l.indexOf(notice) >= 0), '无危险症状时不含急诊提示');
  T.setData({
    attacks: [{ date: dates[dates.length - 1], wheals: 2, itch: 2, symptoms: ['胸闷气短'], areas: ['手臂'] }],
    settings: { lastVisit: '' }
  });
  ok(T.visitLines(dates).some(l => l.indexOf(notice) >= 0), '出现胸闷气短时报告包含同一急诊提示');
});

test('新增文案在英文模式下有非空映射且无中文孤岛', () => {
  const I = loadI18n();
  const keys = [
    '不完整 3/7',
    '不完整 3/7（缺日不计为 0）',
    '已记录 3 / 7 天，缺日不计为 0',
    '与上期同期发作',
    '与上期同期对比：发作天数 +2 天',
    '计分说明：当日多次记录取最高分；UAS7 缺日不计为 0，未满 7 天标记为不完整。',
    '出现胸闷、气短、喉头水肿，请立即急诊或拨打 120。',
    '当天已记录不再提醒；未记录会稍晚补提醒一次（可跨到次日）。',
    '注射当天 9:00 提醒，前一天 20:00 预告；错过后开机补提醒一次'
  ];
  keys.forEach((key) => {
    const value = I.t(key);
    ok(typeof value === 'string' && value.length > 0, key + ' 有英文映射');
    ok(!/[\u4e00-\u9fa5]/.test(value), key + ' 无中文孤岛');
  });
  eq(I.t('不完整 3/7'), 'Incomplete 3/7');
});

test('版本号解析与比较', () => {
  eq(T.parseVersion('v1.13.0'), [1, 13, 0]);
  eq(T.parseVersion('1.12'), [1, 12, 0]);
  eq(T.parseVersion('v2.0'), [2, 0, 0]);
  eq(T.compareVersions('1.13.0', '1.12.0'), 1, '新版本更大');
  eq(T.compareVersions('1.12.0', '1.13.0'), -1, '旧版本更小');
  eq(T.compareVersions('1.13.0', 'v1.13.0'), 0, '带 v 前缀仍相等');
  eq(T.compareVersions('1.9.0', '1.10.0'), -1, '按数值而非字符串比较');
});

test('更新提示决策：已忽略版本不再提示', () => {
  eq(T.shouldPromptUpdate('v1.13.0', '1.12.0', ''), true, '有新版本时提示');
  eq(T.shouldPromptUpdate('v1.13.0', '1.13.0', ''), false, '已是最新不提示');
  eq(T.shouldPromptUpdate('v1.12.0', '1.13.0', ''), false, '线上更旧不提示');
  eq(T.shouldPromptUpdate('v1.13.0', '1.12.0', 'v1.13.0'), false, '已忽略同版本不提示');
  eq(T.shouldPromptUpdate('v1.14.0', '1.12.0', 'v1.13.0'), true, '忽略旧版本后遇更新版本仍提示');
});

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed > 0) process.exit(1);

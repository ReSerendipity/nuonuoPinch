/* 捏捏糯糯 · core.js 单元测试（node test/coreTest.cjs） */
'use strict';

const assert = require('assert');
const path = require('path');
const DATA = require(path.join(__dirname, '..', 'js', 'data.js'));
const Core = require(path.join(__dirname, '..', 'js', 'core.js'));

const TODAY = '2026-12-20';
let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log('  ok  ' + name);
  } catch (err) {
    console.error('FAIL  ' + name);
    console.error(err && err.stack ? err.stack : err);
    process.exitCode = 1;
  }
}

test('数据规模：12 表情 / 7 饰品 / 6 小食 / 6 每日任务', () => {
  assert.strictEqual(DATA.EXPRESSIONS.length, 12);
  assert.strictEqual(DATA.ACCESSORIES.length, 7);
  assert.strictEqual(DATA.FOODS.length, 6);
  assert.strictEqual(DATA.DAILY_TASKS.length, 6);
  assert.strictEqual(DATA.LEVELS.length, 7);
  assert.strictEqual(DATA.LEVEL_NAMES.length, 7);
});

test('每日小笺按日期确定：同日期结果一致，多日期覆盖全部任务', () => {
  const a = Core.getDaily(TODAY);
  const b = Core.getDaily(TODAY);
  assert.deepStrictEqual(a, b);
  assert.ok(a.line && a.taskKey && a.taskText && a.taskAction);
  const seenTasks = new Set();
  const seenLines = new Set();
  for (let i = 0; i < 60; i++) {
    const d = Core.addDays(TODAY, i);
    const daily = Core.getDaily(d);
    assert.ok(DATA.DAILY_LINES.includes(daily.line));
    seenTasks.add(daily.taskKey);
    seenLines.add(daily.line);
  }
  assert.strictEqual(seenTasks.size >= 5, true, '多日期应覆盖多数任务');
  assert.strictEqual(seenLines.size >= 10, true, '多日期应覆盖多数小笺');
});

test('levelInfo 阈值与进度', () => {
  assert.strictEqual(Core.levelInfo(0).level, 1);
  assert.strictEqual(Core.levelInfo(19).level, 1);
  assert.strictEqual(Core.levelInfo(20).level, 2);
  assert.strictEqual(Core.levelInfo(50).level, 3);
  assert.strictEqual(Core.levelInfo(290).level, 7);
  assert.strictEqual(Core.levelInfo(999).isMax, true);
  assert.strictEqual(Core.levelInfo(999).progress, 1);
  assert.strictEqual(Core.levelInfo(10).progress, 0.5);
});

test('newState 默认值', () => {
  const s = Core.newState(TODAY);
  assert.strictEqual(s.exp, 0);
  assert.strictEqual(s.accessory, 'sprout');
  assert.deepStrictEqual(s.atlas.expressions, ['calm']);
  assert.deepStrictEqual(s.unlockedAccessories, ['sprout']);
  assert.strictEqual(s.daily.date, TODAY);
  assert.strictEqual(s.visitedDates.includes(TODAY), true);
  assert.strictEqual(s.history.length, 1);
});

test('捏/拉/摸头/戳 计数、表情解锁与经验', () => {
  const s = Core.newState(TODAY);
  let r = Core.recordAction(s, 'squish', {}, TODAY);
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.face, 'squish');
  assert.strictEqual(s.stats.squish, 1);
  assert.ok(s.atlas.expressions.includes('squish'));
  assert.strictEqual(s.exp, 3); // 1 经验 + 2 解锁奖励

  r = Core.recordAction(s, 'pull', {}, TODAY);
  assert.strictEqual(r.face, 'stretch');
  assert.ok(s.atlas.expressions.includes('stretch'));

  r = Core.recordAction(s, 'pet', {}, TODAY);
  assert.strictEqual(r.face, 'happy');
  assert.ok(s.atlas.expressions.includes('happy'));

  r = Core.recordAction(s, 'poke', { now: 1000 }, TODAY);
  assert.strictEqual(r.face, 'surprised');
  assert.ok(s.atlas.expressions.includes('surprised'));
});

test('连续戳 6 下触发气鼓鼓；间隔过长则重新计数', () => {
  const s = Core.newState(TODAY);
  for (let i = 0; i < 5; i++) Core.recordAction(s, 'poke', { now: 1000 + i * 200 }, TODAY);
  assert.strictEqual(s.atlas.expressions.includes('pout'), false);
  let r = Core.recordAction(s, 'poke', { now: 1000 + 5 * 200 }, TODAY);
  assert.strictEqual(r.face, 'pout');
  assert.ok(s.atlas.expressions.includes('pout'));
  assert.strictEqual(s.comboPoke, 6);
  // 超过窗口后重新计数
  const s2 = Core.newState(TODAY);
  Core.recordAction(s2, 'poke', { now: 1000 }, TODAY);
  assert.strictEqual(s2.comboPoke, 1);
  Core.recordAction(s2, 'poke', { now: 1000 + DATA.POKE_WINDOW_MS + 1 }, TODAY);
  assert.strictEqual(s2.comboPoke, 1);
  // 其他动作打断连击
  Core.recordAction(s2, 'pet', { now: 1500 }, TODAY);
  assert.strictEqual(s2.comboPoke, 0);
});

test('摸头累计 5 次解锁羞答答', () => {
  const s = Core.newState(TODAY);
  for (let i = 0; i < 4; i++) Core.recordAction(s, 'pet', {}, TODAY);
  assert.strictEqual(s.atlas.expressions.includes('shy'), false);
  const r = Core.recordAction(s, 'pet', {}, TODAY);
  assert.strictEqual(s.atlas.expressions.includes('shy'), true);
  assert.strictEqual(r.face, 'shy');
});

test('喂食：不同小食不同表情；每天 3 口上限；第 3 口解锁圆滚滚', () => {
  const s = Core.newState(TODAY);
  let r = Core.recordAction(s, 'feed', { foodId: 'strawberry' }, TODAY);
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.face, 'yum');
  assert.strictEqual(s.fullness.count, 1);
  assert.ok(s.atlas.expressions.includes('yum'));
  r = Core.recordAction(s, 'feed', { foodId: 'tanghulu' }, TODAY);
  assert.strictEqual(r.face, 'surprised');
  r = Core.recordAction(s, 'feed', { foodId: 'cocoa' }, TODAY);
  assert.strictEqual(r.face, 'stuffed');
  assert.strictEqual(s.fullness.count, 3);
  assert.ok(s.atlas.expressions.includes('stuffed'));
  r = Core.recordAction(s, 'feed', { foodId: 'cocoa' }, TODAY);
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.blocked, true);
  assert.ok(r.events.some((e) => e.type === 'full'));
  assert.strictEqual(s.fullness.count, 3);
  // 次日重置
  const next = Core.addDays(TODAY, 1);
  Core.ensureDaily(s, next);
  assert.strictEqual(s.fullness.count, 0);
  r = Core.recordAction(s, 'feed', { foodId: 'cocoa' }, next);
  assert.strictEqual(r.ok, true);
});

test('装扮：未解锁不可穿；升级解锁新饰品并可穿戴', () => {
  const s = Core.newState(TODAY);
  let r = Core.recordAction(s, 'dress', { accessoryId: 'scarf' }, TODAY);
  assert.strictEqual(r.ok, false);
  assert.ok(r.events.some((e) => e.type === 'dressLocked'));
  assert.strictEqual(s.accessory, 'sprout');

  // 通过互动攒到 20 经验 → 第 2 级 → 解锁红围巾
  s.exp = 19;
  r = Core.recordAction(s, 'squish', {}, TODAY);
  assert.strictEqual(Core.levelInfo(s.exp).level, 2);
  assert.ok(s.unlockedAccessories.includes('scarf'));
  const lv = r.events.filter((e) => e.type === 'levelup');
  assert.strictEqual(lv.length, 1);
  assert.strictEqual(lv[0].level, 2);
  assert.strictEqual(lv[0].accessory, 'scarf');

  r = Core.recordAction(s, 'dress', { accessoryId: 'scarf' }, TODAY);
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.face, 'sparkle');
  assert.strictEqual(s.accessory, 'scarf');
  assert.ok(s.atlas.expressions.includes('sparkle'));
});

test('每日小任务：进度累计、完成 +10 经验、解锁暖融融', () => {
  const s = Core.newState(TODAY);
  const daily = Core.getDaily(TODAY);
  const action = daily.taskAction;
  const target = daily.taskTarget;
  let last;
  for (let i = 0; i < target; i++) {
    if (action === 'feed') last = Core.recordAction(s, 'feed', { foodId: 'strawberry' }, TODAY);
    else if (action === 'dress') {
      s.exp = 20; // 解锁红围巾
      s.unlockedAccessories = ['sprout', 'scarf'];
      last = Core.recordAction(s, 'dress', { accessoryId: 'scarf' }, TODAY);
    } else {
      last = Core.recordAction(s, action, { now: 1000 + i * 100 }, TODAY);
    }
  }
  assert.strictEqual(s.daily.progress, target);
  assert.strictEqual(s.daily.done, true);
  assert.ok(last.events.some((e) => e.type === 'taskDone'));
  assert.ok(s.atlas.expressions.includes('cozy'));
  for (let i = 0; i < 3; i++) Core.recordAction(s, action, { now: 5000 + i * 100 }, TODAY);
  assert.strictEqual(s.daily.done, true);
  assert.strictEqual(s.daily.progress, target);
});

test('静置打瞌睡解锁 sleepy', () => {
  const s = Core.newState(TODAY);
  const r = Core.recordAction(s, 'idle', {}, TODAY);
  assert.strictEqual(r.face, 'sleepy');
  assert.ok(s.atlas.expressions.includes('sleepy'));
});

test('normalizeState：损坏/缺失/非法数据回退', () => {
  assert.doesNotThrow(() => Core.normalizeState('{broken', TODAY));
  const a = Core.normalizeState('{broken', TODAY);
  assert.strictEqual(a.exp, 0);
  assert.deepStrictEqual(a.atlas.expressions, ['calm']);
  const b = Core.normalizeState({ exp: -5, accessory: 'nope', atlas: { expressions: ['bad', 'calm'] }, stats: { pet: 'x' }, visitedDates: ['bad-date'] }, TODAY);
  assert.strictEqual(b.exp, 0);
  assert.strictEqual(b.accessory, 'sprout');
  assert.deepStrictEqual(b.atlas.expressions, ['calm']);
  assert.strictEqual(b.stats.pet, 0);
  assert.ok(b.visitedDates.length >= 1);
  // 旧存档缺少 unlockedAccessories 时按等级补齐
  const c = Core.normalizeState({ exp: 100, accessory: 'beanie', atlas: { expressions: ['calm', 'happy', 'happy'] } }, TODAY);
  assert.ok(c.unlockedAccessories.includes('scarf'));
  assert.ok(c.unlockedAccessories.includes('bow'));
  assert.ok(c.unlockedAccessories.includes('beanie'));
  assert.strictEqual(c.accessory, 'beanie');
  assert.deepStrictEqual(c.atlas.expressions, ['calm', 'happy']);
  // 未解锁的饰品回退为 sprout
  const d = Core.normalizeState({ exp: 0, accessory: 'cape' }, TODAY);
  assert.strictEqual(d.accessory, 'sprout');
});

test('跨天：任务重置、历史记录、连续来玩天数', () => {
  const s = Core.newState(TODAY);
  const d1 = Core.addDays(TODAY, 1);
  const d2 = Core.addDays(TODAY, 2);
  Core.ensureDaily(s, d1);
  Core.ensureDaily(s, d2);
  assert.strictEqual(s.visitedDates.length, 3);
  assert.strictEqual(Core.streak(s, d2), 3);
  assert.strictEqual(Core.streak(s, d1), 2);
  assert.strictEqual(s.history.length, 3);
  assert.strictEqual(s.history[2].date, d2);
  assert.strictEqual(s.daily.date, d2);
  // 断一天后 streak 重新开始
  const d4 = Core.addDays(TODAY, 4);
  Core.ensureDaily(s, d4);
  assert.strictEqual(Core.streak(s, d4), 1);
  assert.strictEqual(Core.streak(s, TODAY), 1);
});

test('分享参数：口令生成与解析（对象/字符串/非法编码）', () => {
  const s = Core.newState(TODAY);
  s.exp = 55;
  s.accessory = 'bow';
  const q = Core.shareQuery(s, TODAY);
  assert.strictEqual(q, 'from=share&lv=3&acc=bow&d=20261220');
  const parsed = Core.parseQuery(q);
  assert.strictEqual(parsed.from, 'share');
  assert.strictEqual(parsed.lv, '3');
  assert.strictEqual(parsed.acc, 'bow');
  assert.deepStrictEqual(Core.parseQuery({ from: 'share', lv: 2 }), { from: 'share', lv: '2' });
  assert.deepStrictEqual(Core.parseQuery('?a=1&b=%E9%BB%8F'), { a: '1', b: '黏' });
  assert.deepStrictEqual(Core.parseQuery('a=%E0%A4%A'), { a: '%E0%A4%A' });
  assert.deepStrictEqual(Core.parseQuery(''), {});
});

test('文案合规：无“游戏”字样，展示文案为纯简体中文（不含英文字母）', () => {
  const display = [];
  display.push(DATA.TITLE, DATA.SUBTITLE);
  DATA.LEVEL_NAMES.forEach((x) => display.push(x));
  DATA.ACCESSORIES.forEach((x) => { display.push(x.name, x.desc); });
  DATA.EXPRESSIONS.forEach((x) => { display.push(x.name, x.desc, x.hint); });
  DATA.FOODS.forEach((x) => { display.push(x.name, x.tag, x.line); });
  DATA.DAILY_LINES.forEach((x) => display.push(x));
  DATA.DAILY_TASKS.forEach((x) => display.push(x.text));
  Object.keys(DATA.LINES).forEach((k) => DATA.LINES[k].forEach((x) => display.push(x)));
  for (const text of display) {
    assert.strictEqual(/游戏/.test(text), false, '出现禁用词：' + text);
    assert.strictEqual(/[A-Za-z]/.test(text), false, '出现英文字母：' + text);
  }
});

console.log('\nCORE_TESTS_DONE passed=' + passed);
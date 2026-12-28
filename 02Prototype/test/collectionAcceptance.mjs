/* 捏捏糯糯 · 「软团手账」模块验收脚本（供 TRAE 施工后自测 / 我方复核共用）
 *
 * 背景：v1 只完成核心互动，手账模块由 TRAE 在 V2 增量中实现。
 *   - v1 基线直接运行本脚本 → 预期失败（NuonuoCollection 未挂载），用于确认基线干净；
 *   - TRAE 完成 js/collection.js + css/collection.css 并接入 index.html 后 → 本脚本应全部通过。
 *
 * 用法（在 02Prototype 目录下，或任意目录使用绝对路径）：
 *   $env:NODE_PATH = "C:\Users\Doro\AppData\Roaming\npm\node_modules\@playwright\cli\node_modules"
 *   node test/collectionAcceptance.mjs
 *
 * 验收契约（与《TRAE任务-软团手账.md》一致）：
 *   全局接口：window.NuonuoCollection = { open(), close() }
 *   弹层：    #screen-collection.screen 内含 .sheet，关闭按钮 [data-action="close-collection"]
 *   标签：    button[data-tab="expressions|accessories|diary"]（激活时带 .active 且 aria-selected="true"）
 *   面板：    #collection-panel-expressions / #collection-panel-accessories / #collection-panel-diary
 *   图鉴项：  .collection-item[data-kind="expression|accessory"][data-id="..."]
 *             状态类：unlocked / locked / equipped；锁定文案含“未解锁”，佩戴中文案含“佩戴中”
 *   手账页：  canvas#collection-polaroid（≥300×400 像素且已绘制）、[data-action="share-polaroid"]
 *             文案包含：今日小笺、任务进度 x/y、“连续来玩 n 天”
 *   行为：    同一时刻仅一个 .screen.active；关闭按钮可关闭；分享按钮点击后调用 NuonuoPlatform.share()
 */
import { createRequire } from 'module';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), '..');
const PAGE_URL = 'file:///' + path.join(ROOT, 'index.html').replace(/\\/g, '/').replace(/[^\x00-\x7F]/g, c => encodeURIComponent(c));
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const SHOT_DIR = path.resolve(ROOT, '..', '04ReleaseAssets', 'screenshots');

let passed = 0;
let failed = 0;
const failures = [];
function check(name, cond, extra) {
  if (cond) {
    passed++;
    console.log('  ok  ' + name);
  } else {
    failed++;
    const msg = 'FAIL ' + name + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : '');
    failures.push(msg);
    console.log('  ' + msg);
  }
}

async function activeScreenCount(page) {
  return page.evaluate(() => document.querySelectorAll('.screen.active').length);
}
async function activeScreenId(page) {
  return page.evaluate(() => {
    const el = document.querySelector('.screen.active');
    return el ? el.id : null;
  });
}
async function panelVisible(page, id) {
  return page.evaluate((pid) => {
    const el = document.getElementById(pid);
    if (!el) return false;
    const r = el.getBoundingClientRect();
    const cs = window.getComputedStyle(el);
    return r.width > 10 && r.height > 10 && cs.display !== 'none' && cs.visibility !== 'hidden' && cs.opacity !== '0';
  }, id);
}

(async () => {
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await ctx.newPage();
  const logs = [];
  page.on('console', m => { if (m.type() === 'error') logs.push('[error] ' + m.text()); });
  page.on('pageerror', e => logs.push('[pageerror] ' + e.message));

  // 写入一份确定的验收存档：亲密值 100（第 4 级「暖手搭档」）、佩戴姜饼蝴蝶结、连续来玩 3 天、今日任务 1/3
  await page.addInitScript(() => {
    function dk(offset) {
      const d = new Date();
      d.setDate(d.getDate() + offset);
      const p = n => (n < 10 ? '0' + n : '' + n);
      return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
    }
    const today = dk(0), d1 = dk(-1), d2 = dk(-2);
    const state = {
      version: 1,
      exp: 100,
      accessory: 'bow',
      unlockedAccessories: ['sprout', 'scarf', 'bow', 'beanie'],
      atlas: { expressions: ['calm', 'happy', 'squish', 'stretch', 'surprised', 'shy', 'yum', 'sparkle'] },
      stats: { squish: 12, pull: 4, pet: 15, poke: 6, feed: 4, dress: 5 },
      daily: { date: today, taskKey: 'pet', progress: 1, done: false },
      fullness: { date: today, count: 1 },
      visitedDates: [d2, d1, today],
      history: [
        { date: d2, line: '今天想被多摸几下头。', accessory: 'sprout', level: 3 },
        { date: d1, line: '窗外的风凉凉的，好想窝进围巾里。', accessory: 'scarf', level: 4 },
        { date: today, line: '偷偷藏了一颗糖，想分你一半。', accessory: 'bow', level: 4 }
      ],
      comboPoke: 0,
      comboPokeAt: 0,
      muted: false,
      guideSeen: true
    };
    try { localStorage.setItem('nuonuo_pinch_state_v1', JSON.stringify(state)); } catch (e) { /* ignore */ }
  });

  await page.goto(PAGE_URL);
  await page.waitForTimeout(950);

  const base = await page.evaluate(() => ({
    title: document.title,
    hasCore: !!(window.NuonuoCore && window.NuonuoApp && window.NuonuoUI && window.NuonuoScene && window.NuonuoPlatform),
    hasCollection: !!(window.NuonuoCollection && typeof window.NuonuoCollection.open === 'function'),
    hasClose: !!(window.NuonuoCollection && typeof window.NuonuoCollection.close === 'function'),
    scriptRef: !!document.querySelector('script[src="js/collection.js"]'),
    styleRef: !!document.querySelector('link[href="css/collection.css"]'),
    expText: document.getElementById('exp-text').textContent,
    levelName: document.getElementById('level-name').textContent
  }));
  check('基线页面正常加载（核心模块与存档生效）', base.title === '捏捏糯糯' && base.hasCore && base.levelName === '暖手搭档', base);

  if (!base.hasCollection) {
    console.log('\nCOLLECTION_ACCEPTANCE_FAIL 原因：window.NuonuoCollection.open 未定义（v1 基线尚未实现手账模块，等待 TRAE V2 增量）');
    await browser.close();
    process.exit(1);
  }

  check('已加载 js/collection.js 与 css/collection.css', base.scriptRef && base.styleRef, { scriptRef: base.scriptRef, styleRef: base.styleRef });
  check('NuonuoCollection 暴露 open 与 close', base.hasCollection && base.hasClose);

  // ---- 打开弹层 ----
  await page.click('[data-action="open-collection"]');
  await page.waitForTimeout(520);
  const opened = await page.evaluate(() => {
    const sc = document.getElementById('screen-collection');
    return {
      exists: !!sc,
      isScreen: !!(sc && sc.classList.contains('screen')),
      active: !!(sc && sc.classList.contains('active')),
      hasSheet: !!(sc && sc.querySelector('.sheet')),
      activeCount: document.querySelectorAll('.screen.active').length
    };
  });
  check('#screen-collection 存在且带 .screen / .sheet', opened.exists && opened.isScreen && opened.hasSheet, opened);
  check('点击底部「软团手账」打开弹层且仅一个 .screen.active', opened.active && opened.activeCount === 1, opened);
  if (!fs.existsSync(SHOT_DIR)) fs.mkdirSync(SHOT_DIR, { recursive: true });
  await page.screenshot({ path: path.join(SHOT_DIR, '23SoftJournalCatalog.png') });

  // ---- 关闭按钮 ----
  const closeBtn = await page.$('#screen-collection [data-action="close-collection"]');
  check('存在关闭按钮 [data-action="close-collection"]', !!closeBtn);
  if (closeBtn) {
    await closeBtn.click();
    await page.waitForTimeout(420);
    check('点击关闭按钮后无 .screen.active', (await activeScreenCount(page)) === 0, await activeScreenId(page));
  }

  // ---- 重新打开，检查标签与三块面板 ----
  await page.click('[data-action="open-collection"]');
  await page.waitForTimeout(480);
  const tabInfo = await page.evaluate(() => {
    const sc = document.getElementById('screen-collection');
    if (!sc) return null;
    const tabs = Array.from(sc.querySelectorAll('button[data-tab]')).map(b => ({ tab: b.getAttribute('data-tab'), active: b.classList.contains('active'), aria: b.getAttribute('aria-selected'), text: b.innerText.trim() }));
    return {
      tabs,
      panels: {
        expressions: !!document.getElementById('collection-panel-expressions'),
        accessories: !!document.getElementById('collection-panel-accessories'),
        diary: !!document.getElementById('collection-panel-diary')
      }
    };
  });
  const tabNames = tabInfo ? tabInfo.tabs.map(t => t.tab) : [];
  check('三个标签按钮齐全（表情 / 饰品 / 手账）', ['expressions', 'accessories', 'diary'].every(n => tabNames.indexOf(n) !== -1), tabInfo && tabInfo.tabs);
  check('三块面板容器齐全', tabInfo && tabInfo.panels.expressions && tabInfo.panels.accessories && tabInfo.panels.diary, tabInfo && tabInfo.panels);

  async function selectTab(tab) {
    await page.click('#screen-collection button[data-tab="' + tab + '"]');
    await page.waitForTimeout(280);
    return page.evaluate((t) => {
      const sc = document.getElementById('screen-collection');
      const tabs = Array.from(sc.querySelectorAll('button[data-tab]')).map(b => ({
        tab: b.getAttribute('data-tab'),
        active: b.classList.contains('active'),
        aria: b.getAttribute('aria-selected')
      }));
      const cur = tabs.find(x => x.tab === t);
      const others = tabs.filter(x => x.tab !== t);
      const panel = document.getElementById('collection-panel-' + t);
      const pr = panel ? panel.getBoundingClientRect() : null;
      return {
        cur,
        othersActive: others.filter(x => x.active).length,
        panelRect: pr ? { w: pr.width, h: pr.height } : null
      };
    }, tab);
  }

  // ---- 表情图鉴 ----
  const tabE = await selectTab('expressions');
  check('表情标签激活态与 aria-selected 正确', tabE.cur && tabE.cur.active && tabE.cur.aria === 'true' && tabE.othersActive === 0, tabE.cur);
  check('表情面板可见', await panelVisible(page, 'collection-panel-expressions'));
  const expr = await page.evaluate(() => {
    const panel = document.getElementById('collection-panel-expressions');
    const items = Array.from(panel.querySelectorAll('.collection-item[data-kind="expression"]'));
    const pick = id => {
      const el = panel.querySelector('.collection-item[data-kind="expression"][data-id="' + id + '"]');
      return el ? { cls: el.className, txt: el.innerText.trim() } : null;
    };
    return { count: items.length, calm: pick('calm'), squish: pick('squish'), pout: pick('pout'), sleepy: pick('sleepy') };
  });
  check('表情图鉴共 12 项', expr.count === 12, expr.count);
  check('已解锁表情带 unlocked 且不显示“未解锁”', !!expr.calm && /\bunlocked\b/.test(expr.calm.cls) && !/\blocked\b/.test(expr.calm.cls) && expr.calm.txt.indexOf('未解锁') === -1, expr.calm);
  check('已解锁表情（扁扁饼）状态正确', !!expr.squish && /\bunlocked\b/.test(expr.squish.cls) && expr.squish.txt.indexOf('未解锁') === -1, expr.squish);
  check('未解锁表情带 locked 且显示“未解锁”', !!expr.pout && /\blocked\b/.test(expr.pout.cls) && expr.pout.txt.indexOf('未解锁') !== -1, expr.pout);
  check('打瞌睡（未解锁）状态正确', !!expr.sleepy && /\blocked\b/.test(expr.sleepy.cls) && expr.sleepy.txt.indexOf('未解锁') !== -1, expr.sleepy);

  // ---- 饰品图鉴 ----
  const tabA = await selectTab('accessories');
  check('饰品标签激活态正确', tabA.cur && tabA.cur.active && tabA.cur.aria === 'true', tabA.cur);
  check('饰品面板可见', await panelVisible(page, 'collection-panel-accessories'));
  const acc = await page.evaluate(() => {
    const panel = document.getElementById('collection-panel-accessories');
    const items = Array.from(panel.querySelectorAll('.collection-item[data-kind="accessory"]'));
    const pick = id => {
      const el = panel.querySelector('.collection-item[data-kind="accessory"][data-id="' + id + '"]');
      return el ? { cls: el.className, txt: el.innerText.trim() } : null;
    };
    return { count: items.length, bow: pick('bow'), scarf: pick('scarf'), cape: pick('cape'), sprout: pick('sprout') };
  });
  check('饰品图鉴共 7 项', acc.count === 7, acc.count);
  check('佩戴中的饰品带 equipped 且显示“佩戴中”', !!acc.bow && /\bequipped\b/.test(acc.bow.cls) && acc.bow.txt.indexOf('佩戴中') !== -1, acc.bow);
  check('已解锁未佩戴饰品状态正确', !!acc.scarf && /\bunlocked\b/.test(acc.scarf.cls) && !/\bequipped\b/.test(acc.scarf.cls) && acc.scarf.txt.indexOf('佩戴中') === -1, acc.scarf);
  check('未解锁饰品带 locked 且显示“未解锁”', !!acc.cape && /\blocked\b/.test(acc.cape.cls) && acc.cape.txt.indexOf('未解锁') !== -1, acc.cape);
  check('初始饰品状态正确', !!acc.sprout && /\bunlocked\b/.test(acc.sprout.cls) && acc.sprout.txt.indexOf('未解锁') === -1, acc.sprout);

  // ---- 手账页 ----
  const tabD = await selectTab('diary');
  check('手账标签激活态正确', tabD.cur && tabD.cur.active && tabD.cur.aria === 'true', tabD.cur);
  check('手账面板可见', await panelVisible(page, 'collection-panel-diary'));
  const diary = await page.evaluate(() => {
    const panel = document.getElementById('collection-panel-diary');
    if (!panel) return null;
    const cv = document.getElementById('collection-polaroid');
    let drawn = { exists: !!cv, isCanvas: !!(cv && cv.getContext), w: cv ? cv.width : 0, h: cv ? cv.height : 0, colored: 0 };
    if (cv && cv.getContext) {
      try {
        const c2 = cv.getContext('2d');
        const data = c2.getImageData(0, 0, cv.width, cv.height).data;
        let colored = 0;
        const step = Math.max(4, Math.floor(data.length / 4 / 4000)) * 4;
        for (let i = 0; i < data.length; i += step) {
          if (data[i + 3] > 20) colored++;
        }
        drawn.colored = colored;
      } catch (e) { drawn.error = String(e); }
    }
    const shareBtn = panel.querySelector('[data-action="share-polaroid"]') || document.querySelector('#screen-collection [data-action="share-polaroid"]');
    const todayLine = window.NuonuoCore.getDaily(window.NuonuoCore.todayKey()).line;
    return {
      drawn,
      hasShare: !!shareBtn,
      shareInPanel: !!(shareBtn && panel.contains(shareBtn)),
      text: panel.innerText,
      todayLine
    };
  });
  check('拍立得画布 #collection-polaroid 存在', !!(diary && diary.drawn.exists && diary.drawn.isCanvas), diary && diary.drawn);
  check('拍立得画布尺寸不小于 300×400', !!(diary && diary.drawn.w >= 300 && diary.drawn.h >= 400), diary && diary.drawn);
  check('拍立得画布已真实绘制（非空白）', !!(diary && diary.drawn.colored > 200), diary && diary.drawn);
  check('手账页包含今日小笺文案', !!(diary && diary.text.indexOf(diary.todayLine) !== -1), { text: diary && diary.text, line: diary && diary.todayLine });
  check('手账页包含今日任务进度 1/3', !!(diary && /1\s*\/\s*3/.test(diary.text)), diary && diary.text);
  check('手账页包含“连续来玩 3 天”', !!(diary && /连续来玩\s*3\s*天/.test(diary.text)), diary && diary.text);
  check('存在分享拍立得按钮 [data-action="share-polaroid"]', !!(diary && diary.hasShare && diary.shareInPanel), diary && { hasShare: diary.hasShare, shareInPanel: diary.shareInPanel });

  await page.screenshot({ path: path.join(SHOT_DIR, '24SoftJournalPolaroid.png') });

  if (diary && diary.hasShare) {
    await page.evaluate(() => {
      window.__polaroidShared = false;
      if (window.NuonuoPlatform) {
        window.NuonuoPlatform.__origShare = window.NuonuoPlatform.share;
        window.NuonuoPlatform.share = function () { window.__polaroidShared = true; };
      }
    });
    await page.click('#screen-collection [data-action="share-polaroid"]');
    await page.waitForTimeout(300);
    check('点击分享拍立得调用 NuonuoPlatform.share()', await page.evaluate(() => window.__polaroidShared === true));
  }

  // ---- 文案规范与错误检查（仅针对手账弹层可见文本） ----
  const uiTxt = await page.evaluate(() => {
    const sc = document.getElementById('screen-collection');
    return sc ? sc.innerText : '';
  });
  check('手账弹层可见文案不含“游戏”', uiTxt.indexOf('游戏') === -1, uiTxt.match(/.{0,8}游戏.{0,8}/));
  check('手账弹层可见文案不含英文字母', !/[A-Za-z]/.test(uiTxt), uiTxt.match(/[A-Za-z]+/g));
  check('手账弹层可见文案为简体中文', /[\u4e00-\u9fff]/.test(uiTxt));
  check('流程无控制台错误或页面异常', logs.length === 0, logs);

  // 回到主界面（关闭）
  const closeBtn2 = await page.$('#screen-collection [data-action="close-collection"]');
  if (closeBtn2) {
    await closeBtn2.click();
    await page.waitForTimeout(360);
    check('关闭后回到主界面', (await activeScreenCount(page)) === 0, await activeScreenId(page));
  }

  await browser.close();
  console.log('\n========================================');
  console.log('COLLECTION_ACCEPTANCE_DONE passed=' + passed + ' failed=' + failed);
  if (failures.length) console.log('FAILURES:\n' + failures.join('\n'));
  process.exit(failed ? 1 : 0);
})().catch(err => {
  console.error('COLLECTION_ACCEPTANCE_CRASH', err);
  process.exit(2);
});
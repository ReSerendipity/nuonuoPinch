/* 捏捏糯糯 · V3 增量「手账贴纸台」验收脚本（供 TRAE 施工后自测 / 我方复核共用）
 *
 * 背景：V1.5 已由助手完成核心互动与软团手账（图鉴 + 拍立得），并在 js/collection.js 预留贴纸扩展钩子；
 *       V3 贴纸台增量交给 TRAE 实现 js/stickers.js + css/stickers.css。
 *   - 未接入贴纸模块时运行本脚本 → 预期失败（STICKERS_ACCEPTANCE_FAIL），用于确认基线干净；
 *   - TRAE 完成并接入 index.html 后 → 本脚本应全部通过，同时原 test/collectionAcceptance.mjs 仍应通过。
 *
 * 用法（在 02Prototype 目录下，或任意目录使用绝对路径）：
 *   $env:NODE_PATH = "C:\Users\Doro\AppData\Roaming\npm\node_modules\@playwright\cli\node_modules"
 *   node test/stickersAcceptance.mjs
 *
 * 验收契约（与《traeTaskStickerStudio.md》一致）：
 *   文件接入：index.html 在 css/collection.css 之后加 <link rel="stylesheet" href="css/stickers.css">；
 *             在 js/collection.js 之后、js/main.js 之前加 <script src="js/stickers.js"></script>
 *   全局接口：window.NuonuoStickers = { mount(), drawOn(ctx), clear() }
 *   贴纸盒：  #collection-panel-diary 内出现 .sticker-tray（mount() 必须幂等，不重复插入）；
 *             标题文案含“贴纸小盒”；5 个 button.sticker-btn[data-sticker="snow|heart|star|cocoa|sprout"]；
 *             每个按钮内有 .sticker-art（canvas 或 svg）与纯中文名称：雪花 / 爱心 / 小星星 / 热可可 / 小嫩芽
 *   计数与清空： #sticker-count 文案含“已贴 n 张”；[data-action="clear-stickers"] 清空
 *   持久化：  localStorage 键 nuonuo_pinch_polaroid_stickers_v1，值为贴纸 id 的 JSON 数组，最多 8 张
 *   绘制：    点贴纸或清空后调用 NuonuoCollection.redrawPolaroid()，拍立得画布随之变化/还原
 *             全部可见文案纯简体中文：不含“游戏”、不含英文字母、不含 emoji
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
const STICKER_KEY = 'nuonuo_pinch_polaroid_stickers_v1';
const STICKER_IDS = ['snow', 'heart', 'star', 'cocoa', 'sprout'];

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
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function getStickers(page) {
  return page.evaluate((k) => {
    try {
      const raw = localStorage.getItem(k);
      if (!raw) return [];
      const v = JSON.parse(raw);
      return Array.isArray(v) ? v : null;
    } catch (e) { return null; }
  }, STICKER_KEY);
}
async function canvasSnap(page) {
  return page.evaluate(() => {
    const cv = document.getElementById('collection-polaroid');
    return cv ? cv.toDataURL('image/png') : '';
  });
}
async function openDiary(page) {
  await page.click('[data-action="open-collection"]');
  await sleep(460);
  await page.click('#screen-collection button[data-tab="diary"]');
  await sleep(420);
}

(async () => {
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await ctx.newPage();
  const logs = [];
  page.on('console', m => { if (m.type() === 'error') logs.push('[error] ' + m.text()); });
  page.on('pageerror', e => logs.push('[pageerror] ' + e.message));

  await page.goto(PAGE_URL);
  await sleep(800);
  await page.evaluate((k) => {
    try { localStorage.removeItem(k); localStorage.removeItem('nuonuo_pinch_state_v1'); } catch (e) { /* ignore */ }
  }, STICKER_KEY);
  await page.reload();
  await sleep(950);

  const base = await page.evaluate(() => ({
    title: document.title,
    hasCore: !!(window.NuonuoCore && window.NuonuoApp && window.NuonuoUI && window.NuonuoCollection),
    styleRef: !!document.querySelector('link[href="css/stickers.css"]'),
    scriptRef: !!document.querySelector('script[src="js/stickers.js"]'),
    api: !!(window.NuonuoStickers && typeof window.NuonuoStickers.mount === 'function' && typeof window.NuonuoStickers.drawOn === 'function' && typeof window.NuonuoStickers.clear === 'function')
  }));
  check('基线页面正常加载（核心互动、软团手账与预留钩子就绪）', base.title === '捏捏糯糯' && base.hasCore, base);

  if (!base.styleRef || !base.scriptRef || !base.api) {
    console.log('\nSTICKERS_ACCEPTANCE_FAIL 原因：css/stickers.css 或 js/stickers.js 尚未接入，或 window.NuonuoStickers 未暴露 mount / drawOn / clear（等待 TRAE V3 增量：手账贴纸台）');
    await browser.close();
    process.exit(1);
  }

  check('已接入 css/stickers.css 与 js/stickers.js', base.styleRef && base.scriptRef, base);
  check('NuonuoStickers 暴露 mount / drawOn / clear', base.api);
  const order = await page.evaluate(() => {
    const html = document.documentElement.outerHTML;
    return {
      css: !!document.querySelector('link[href="css/collection.css"]') && !!document.querySelector('link[href="css/stickers.css"]'),
      js: html.indexOf('js/collection.js') < html.indexOf('js/stickers.js') && html.indexOf('js/stickers.js') < html.indexOf('js/main.js')
    };
  });
  check('样式与脚本引用顺序符合契约', order.css && order.js, order);

  await openDiary(page);
  const initCanvas = await canvasSnap(page);
  check('拍立得画布已绘制（基线快照非空）', initCanvas.length > 5000, initCanvas.length);
  check('初始贴纸存档为空数组或未写入', JSON.stringify(await getStickers(page)) === '[]' || (await getStickers(page)) === null, await getStickers(page));

  const tray = await page.evaluate(() => {
    const panel = document.getElementById('collection-panel-diary');
    const trayEl = panel ? panel.querySelector('.sticker-tray') : null;
    if (!trayEl) return { exists: false };
    const r = trayEl.getBoundingClientRect();
    const btns = Array.from(trayEl.querySelectorAll('button.sticker-btn'));
    return {
      exists: true,
      visible: r.width > 10 && r.height > 10,
      text: trayEl.innerText,
      countText: (document.getElementById('sticker-count') || {}).textContent || '',
      clearBtn: !!trayEl.querySelector('[data-action="clear-stickers"]'),
      items: btns.map(b => ({
        id: b.getAttribute('data-sticker'),
        art: !!b.querySelector('.sticker-art'),
        text: b.innerText.trim()
      }))
    };
  });
  check('手账页出现 .sticker-tray 且可见', tray.exists && tray.visible, tray);
  check('贴纸盒标题含“贴纸小盒”', !!tray.exists && tray.text.indexOf('贴纸小盒') !== -1, tray.text);
  check('5 个贴纸按钮 id 齐全', !!tray.exists && STICKER_IDS.every(id => tray.items.some(i => i.id === id)), tray.items);
  check('每个贴纸按钮含 .sticker-art 与纯中文名称', !!tray.exists && tray.items.length === 5 && tray.items.every(i => i.art && i.text && !/[A-Za-z]/.test(i.text)), tray.items);
  check('按钮名称覆盖 雪花/爱心/小星星/热可可/小嫩芽', !!tray.exists && ['雪花', '爱心', '小星星', '热可可', '小嫩芽'].every(n => tray.items.some(i => i.text.indexOf(n) !== -1)), tray.items.map(i => i.text));
  check('初始计数含“已贴 0 张”', /已贴\s*0\s*张/.test(tray.countText || ''), tray.countText);
  check('存在清空按钮 [data-action="clear-stickers"]', !!tray.exists && tray.clearBtn, tray);

  if (fs.existsSync(SHOT_DIR) && tray.exists) {
    await page.screenshot({ path: path.join(SHOT_DIR, '25SoftJournalStickerStudio.png') });
  }

  // ---- 贴第一张：雪花 ----
  await page.click('.sticker-btn[data-sticker="snow"]');
  await sleep(380);
  const afterSnow = await canvasSnap(page);
  check('点击雪花后存档写入 ["snow"]', JSON.stringify(await getStickers(page)) === JSON.stringify(['snow']), await getStickers(page));
  check('计数更新为“已贴 1 张”', /已贴\s*1\s*张/.test(await page.evaluate(() => (document.getElementById('sticker-count') || {}).textContent || '')), await page.evaluate(() => (document.getElementById('sticker-count') || {}).textContent));
  check('拍立得画布因贴纸发生变化', afterSnow !== initCanvas && afterSnow.length > 5000);

  // ---- 贴第二张：爱心 ----
  await page.click('.sticker-btn[data-sticker="heart"]');
  await sleep(380);
  const afterHeart = await canvasSnap(page);
  check('点击爱心后存档为 ["snow","heart"]', JSON.stringify(await getStickers(page)) === JSON.stringify(['snow', 'heart']), await getStickers(page));
  check('计数更新为“已贴 2 张”', /已贴\s*2\s*张/.test(await page.evaluate(() => (document.getElementById('sticker-count') || {}).textContent || '')));
  check('画布再次变化', afterHeart !== afterSnow);

  // ---- 重新打开不重复插入 ----
  await page.click('#screen-collection [data-action="close-collection"]');
  await sleep(350);
  await page.click('[data-action="open-collection"]');
  await sleep(420);
  const trayCount = await page.evaluate(() => document.querySelectorAll('#collection-panel-diary .sticker-tray').length);
  check('重新打开后贴纸盒仍只有一个（mount 幂等）', trayCount === 1, trayCount);

  // ---- 刷新后持久化 ----
  await page.reload();
  await sleep(950);
  check('刷新后 localStorage 仍保留两张贴纸', JSON.stringify(await getStickers(page)) === JSON.stringify(['snow', 'heart']), await getStickers(page));
  await openDiary(page);
  const countAfterReload = await page.evaluate(() => (document.getElementById('sticker-count') || {}).textContent || '');
  const canvasAfterReload = await canvasSnap(page);
  check('刷新后计数恢复为“已贴 2 张”', /已贴\s*2\s*张/.test(countAfterReload), countAfterReload);
  check('刷新后拍立得仍绘制了贴纸（画布与无贴纸基线不同）', canvasAfterReload !== initCanvas && canvasAfterReload.length > 5000);

  // ---- 清空 ----
  await page.click('[data-action="clear-stickers"]');
  await sleep(380);
  const afterClear = await canvasSnap(page);
  const clearState = await page.evaluate(() => ({
    count: (document.getElementById('sticker-count') || {}).textContent || '',
    stored: localStorage.getItem('nuonuo_pinch_polaroid_stickers_v1')
  }));
  let parsedClear = null;
  try { parsedClear = JSON.parse(clearState.stored); } catch (e) { parsedClear = null; }
  check('清空后存档为空数组', Array.isArray(parsedClear) && parsedClear.length === 0, clearState.stored);
  check('清空后计数为“已贴 0 张”', /已贴\s*0\s*张/.test(clearState.count), clearState.count);
  check('清空后拍立得画布还原为无贴纸基线', afterClear === initCanvas, { before: initCanvas.length, after: afterClear.length });

  // ---- 最多 8 张 ----
  for (let i = 0; i < 9; i++) {
    await page.click('.sticker-btn[data-sticker="star"]');
    await sleep(90);
  }
  await sleep(350);
  const capped = await getStickers(page);
  check('连续点击最多保留 8 张贴纸', Array.isArray(capped) && capped.length === 8 && capped.every(id => id === 'star'), capped && capped.length);

  // ---- 文案规范与错误检查 ----
  const uiTxt = await page.evaluate(() => {
    const sc = document.getElementById('screen-collection');
    return sc ? sc.innerText : '';
  });
  check('贴纸台可见文案不含“游戏”', uiTxt.indexOf('游戏') === -1, uiTxt.match(/.{0,8}游戏.{0,8}/));
  check('贴纸台可见文案不含英文字母', !/[A-Za-z]/.test(uiTxt), uiTxt.match(/[A-Za-z]+/g));
  check('贴纸台可见文案为简体中文', /[\u4e00-\u9fff]/.test(uiTxt));
  check('流程无控制台错误或页面异常', logs.length === 0, logs);

  await browser.close();
  console.log('\n========================================');
  console.log('STICKERS_ACCEPTANCE_DONE passed=' + passed + ' failed=' + failed);
  if (failures.length) console.log('FAILURES:\n' + failures.join('\n'));
  process.exit(failed ? 1 : 0);
})().catch(err => {
  console.error('STICKERS_ACCEPTANCE_CRASH', err);
  process.exit(2);
});
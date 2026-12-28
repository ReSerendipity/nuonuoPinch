/* 捏捏糯糯 · 端到端验收（Playwright + Edge，本地 file 协议离线运行）
 * 用法：设置 NODE_PATH 指向 Playwright 所在 node_modules 后执行
 *   node test/e2e.cjs
 */
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const PAGE_URL = 'file:///' + path.join(ROOT, 'index.html').replace(/\\/g, '/').replace(/[^\x00-\x7F]/g, c => encodeURIComponent(c));
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const SHOT_DIR = path.resolve(ROOT, '..', '04ReleaseAssets', 'screenshots');
fs.mkdirSync(SHOT_DIR, { recursive: true });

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
function shot(page, name) {
  return page.screenshot({ path: path.join(SHOT_DIR, name + '.png') });
}

async function getState(page) {
  return page.evaluate(() => window.NuonuoApp.getState());
}
async function blobPage(page) {
  return page.evaluate(() => {
    const r = document.getElementById('scene').getBoundingClientRect();
    const c = window.NuonuoScene.getBlobCenter();
    return { x: r.left + c.x, y: r.top + c.y, r: c.r, top: r.top, left: r.left, w: r.width, h: r.height };
  });
}
async function activeScreenId(page) {
  return page.evaluate(() => {
    const el = document.querySelector('.screen.active');
    return el ? el.id : null;
  });
}
async function uiText(page) {
  return page.evaluate(() => document.body.innerText);
}
function attachLogs(page, logs) {
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') logs.push('[' + m.type() + '] ' + m.text()); });
  page.on('pageerror', e => logs.push('[pageerror] ' + e.message));
}

(async () => {
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });

  /* ================= 一、主流程（390 × 844 手机竖屏） ================= */
  console.log('\n[1] 主流程 390x844');
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const page = await ctx.newPage();
  const logs = [];
  attachLogs(page, logs);
  await page.goto(PAGE_URL);
  await page.waitForTimeout(950);

  check('标题严格为 捏捏糯糯', (await page.title()) === '捏捏糯糯');
  const initInfo = await page.evaluate(() => {
    const app = document.getElementById('app').getBoundingClientRect();
    const c = window.NuonuoScene.getBlobCenter();
    return {
      appW: app.width, appH: app.height,
      sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
      sh: document.documentElement.scrollHeight, ch: document.documentElement.clientHeight,
      blob: c,
      hasApis: !!(window.NuonuoApp && window.NuonuoCore && window.NuonuoScene && window.NuonuoUI && window.NuonuoPlatform && window.NuonuoAudio),
      coachHidden: document.getElementById('coach').classList.contains('hide'),
      levelName: document.getElementById('level-name').textContent,
      daily: document.getElementById('daily-line').textContent,
      task: document.getElementById('task-text').textContent
    };
  });
  check('核心模块均已挂载', initInfo.hasApis);
  check('无横向溢出', initInfo.sw <= initInfo.cw, initInfo);
  check('无纵向溢出', initInfo.sh <= initInfo.ch, initInfo);
  check('首屏引导可见', initInfo.coachHidden === false);
  check('首屏等级为 软团新手', initInfo.levelName === '软团新手');
  check('每日小笺与任务已渲染', initInfo.daily.length > 4 && initInfo.task.length > 2, initInfo);
  const t0 = await uiText(page);
  check('首屏可见文案不含“游戏”', t0.indexOf('游戏') === -1);
  check('首屏可见文案不含英文字母', !/[A-Za-z]/.test(t0), t0);
  await shot(page, '01FirstScreenGuide');

  const c = await blobPage(page);
  check('角色中心位于舞台内', c.x > 0 && c.y > c.top && c.y < 844, c);

  // ---- 捏一捏 ----
  console.log('\n[2] 捏一捏 / 摸摸头 / 拉一拉');
  await page.mouse.move(c.x, c.y);
  await page.mouse.down();
  await page.waitForTimeout(430);
  await shot(page, '02Pinch');
  let st = await getState(page);
  check('按住 430ms 触发捏扁', st.stats.squish === 1 && st.exp === 3, st.stats);
  check('捏扁表情已解锁', st.atlas.expressions.indexOf('squish') !== -1);
  check('捏扁气泡出现', (await page.evaluate(() => document.getElementById('bubble').textContent)) === '咕叽——');
  check('首次互动后引导隐藏', await page.evaluate(() => document.getElementById('coach').classList.contains('hide')));
  await page.mouse.up();
  await page.waitForTimeout(320);

  // 摸摸头 1 次
  async function petOnce(page, bx, by, r) {
    await page.mouse.move(bx - 42, by - r * 0.82);
    await page.mouse.down();
    for (let i = 0; i < 6; i++) {
      await page.mouse.move(bx - 42 + (i + 1) * 14, by - r * 0.82 + (i % 2) * 2);
      await page.waitForTimeout(28);
    }
    await page.mouse.up();
    await page.waitForTimeout(220);
  }
  await petOnce(page, c.x, c.y, c.r);
  st = await getState(page);
  check('头顶横向滑动触发摸头', st.stats.pet === 1, st.stats);
  check('摸头解锁笑眯眯', st.atlas.expressions.indexOf('happy') !== -1);
  check('摸头气泡非空', (await page.evaluate(() => document.getElementById('bubble').textContent)).length > 2);
  await shot(page, '03PetHead');

  // 再摸 4 次，第 5 次触发羞答答
  for (let i = 0; i < 4; i++) await petOnce(page, c.x, c.y, c.r);
  st = await getState(page);
  check('累计摸头 5 次', st.stats.pet === 5, st.stats);
  check('摸头 5 次解锁羞答答', st.atlas.expressions.indexOf('shy') !== -1);
  await page.waitForTimeout(120);
  await shot(page, '04Shy');

  // 拉一拉
  await page.waitForTimeout(250);
  const px = c.x + c.r * 0.3;
  const py = c.y + c.r * 0.15;
  await page.mouse.move(px, py);
  await page.mouse.down();
  await page.mouse.move(px + 82, py + 26, { steps: 9 });
  await page.waitForTimeout(240);
  await shot(page, '05PullStretch');
  await page.mouse.up();
  await page.waitForTimeout(300);
  st = await getState(page);
  check('拖动触发拉长', st.stats.pull === 1, st.stats);
  check('拉长解锁长条条', st.atlas.expressions.indexOf('stretch') !== -1);
  check('拉一拉后亲密值 16', st.exp === 16, st.exp);

  // ---- 戳一戳与首次升级 ----
  console.log('\n[3] 戳一戳 / 升级弹窗 / 换装扮');
  await page.mouse.click(c.x, c.y);
  await page.waitForTimeout(180);
  st = await getState(page);
  check('轻点触发戳一戳', st.stats.poke === 1 && st.atlas.expressions.indexOf('surprised') !== -1, st.stats);
  check('戳后亲密值 19', st.exp === 19, st.exp);
  await page.mouse.click(c.x, c.y);
  await page.waitForTimeout(420);
  st = await getState(page);
  check('第二下戳触发升级到第 2 级', st.exp === 20 && (await activeScreenId(page)) === 'screen-levelup', { exp: st.exp, sc: await activeScreenId(page) });
  const lv2 = await page.evaluate(() => ({
    level: document.getElementById('levelup-level').textContent,
    name: document.getElementById('levelup-name').textContent,
    unlock: document.getElementById('levelup-unlock').textContent
  }));
  check('升级弹窗文案正确', lv2.level === '第2级' && lv2.name === '捏捏学徒' && lv2.unlock === '解锁新饰品：红围巾', lv2);
  await shot(page, '06LevelUpModal');

  await page.click('#levelup-dress');
  await page.waitForTimeout(420);
  check('升级弹窗可跳转装扮弹层', (await activeScreenId(page)) === 'screen-dress', await activeScreenId(page));
  const scarfState = await page.evaluate(() => {
    const el = document.querySelector('.dress-card[data-accessory="scarf"]');
    return { exists: !!el, locked: el.classList.contains('is-locked'), current: el.classList.contains('is-current'), txt: el.innerText };
  });
  check('红围巾已解锁可佩戴', scarfState.exists && !scarfState.locked && !scarfState.current, scarfState);
  await shot(page, '07DressUpSheet');
  await page.click('.dress-card[data-accessory="scarf"]');
  await page.waitForTimeout(650);
  st = await getState(page);
  check('换上红围巾', st.accessory === 'scarf' && st.stats.dress === 1, { acc: st.accessory, dress: st.stats.dress });
  check('换装解锁亮晶晶且亲密值 25', st.atlas.expressions.indexOf('sparkle') !== -1 && st.exp === 25, { exp: st.exp });
  check('装扮弹层已关闭', (await activeScreenId(page)) === null);
  await shot(page, '08SparklingScarf');

  // ---- 连续戳 6 下：气鼓鼓 + 今日任务 ----
  console.log('\n[4] 连续戳 6 下 / 今日小任务');
  for (let i = 0; i < 6; i++) {
    await page.mouse.click(c.x, c.y);
    await page.waitForTimeout(130);
  }
  await page.waitForTimeout(260);
  st = await getState(page);
  check('连续戳 6 下触发气鼓鼓', st.atlas.expressions.indexOf('pout') !== -1, { combo: st.comboPoke, atlas: st.atlas.expressions });
  const afterPoke = await page.evaluate(() => ({
    bubble: document.getElementById('bubble').textContent,
    task: document.getElementById('task-text').textContent,
    done: window.NuonuoApp.getState().daily.done,
    face: window.NuonuoApp.getState().comboPoke
  }));
  check('今日小任务（戳一戳）完成', afterPoke.done === true && afterPoke.task.indexOf('已完成') !== -1, afterPoke);
  check('气鼓鼓气泡出现', /哼|鼓起|不理/.test(afterPoke.bubble), afterPoke);
  check('任务完成解锁暖融融', st.atlas.expressions.indexOf('cozy') !== -1);
  check('气鼓鼓解锁后亲密值 45', st.exp === 45, st.exp);
  await shot(page, '09PuffedUp');
  const t1 = await uiText(page);
  check('互动后可见文案仍无“游戏”与英文字母', t1.indexOf('游戏') === -1 && !/[A-Za-z]/.test(t1), t1.replace(/\s+/g, ' ').slice(0, 300));

  // ---- 喂食三次 ----
  console.log('\n[5] 喂食与满腹');
  await page.click('[data-action="open-feed"]');
  await page.waitForTimeout(420);
  check('喂食弹层打开', (await activeScreenId(page)) === 'screen-feed');
  const foodCards = await page.evaluate(() => document.querySelectorAll('#feed-grid .food-card').length);
  check('六种小食全部渲染', foodCards === 6, foodCards);
  await shot(page, '10FeedingSheet');
  await page.click('.food-card[data-food="strawberry"]');
  await page.waitForTimeout(760);
  st = await getState(page);
  check('喂草莓成功', st.stats.feed === 1 && st.fullness.count === 1, st.fullness);
  check('喂食解锁好满足并升到第 3 级', st.atlas.expressions.indexOf('yum') !== -1 && st.exp === 51 && (await activeScreenId(page)) === 'screen-levelup', { exp: st.exp, sc: await activeScreenId(page) });
  const lv3 = await page.evaluate(() => ({
    level: document.getElementById('levelup-level').textContent,
    name: document.getElementById('levelup-name').textContent,
    unlock: document.getElementById('levelup-unlock').textContent
  }));
  check('第 3 级弹窗文案正确', lv3.level === '第3级' && lv3.name === '贴贴小能手' && lv3.unlock === '解锁新饰品：姜饼蝴蝶结', lv3);
  await page.click('#levelup-ok');
  await page.waitForTimeout(350);
  check('喂食弹层已关闭并出现草莓气泡', (await activeScreenId(page)) === null && (await page.evaluate(() => document.getElementById('bubble').textContent)).indexOf('草莓') !== -1);
  await shot(page, '11EatStrawberry');

  // 第二口：热可可
  await page.click('[data-action="open-feed"]');
  await page.waitForTimeout(380);
  await page.click('.food-card[data-food="cocoa"]');
  await page.waitForTimeout(760);
  st = await getState(page);
  check('第二口热可可成功', st.stats.feed === 2 && st.fullness.count === 2 && st.exp === 55, { exp: st.exp, full: st.fullness });
  check('热可可气泡出现', (await page.evaluate(() => document.getElementById('bubble').textContent)).indexOf('热可可') !== -1 || (await page.evaluate(() => document.getElementById('bubble').textContent)).indexOf('暖') !== -1);

  // 第三口：小汤圆 → 圆滚滚 + 满腹
  await page.click('[data-action="open-feed"]');
  await page.waitForTimeout(380);
  await page.click('.food-card[data-food="tangyuan"]');
  await page.waitForTimeout(760);
  st = await getState(page);
  check('第三口小汤圆后今日吃饱', st.fullness.count === 3 && st.exp === 61, { full: st.fullness, exp: st.exp });
  check('解锁圆滚滚', st.atlas.expressions.indexOf('stuffed') !== -1);
  await shot(page, '12Plump');

  await page.click('[data-action="open-feed"]');
  await page.waitForTimeout(380);
  const fullSheet = await page.evaluate(() => ({
    status: document.getElementById('feed-status').textContent,
    disabled: document.querySelectorAll('#feed-grid .food-card.is-disabled').length,
    disabledAttr: document.querySelectorAll('#feed-grid .food-card[disabled]').length
  }));
  check('吃饱后喂食弹层禁用并提示', fullSheet.status.indexOf('吃饱') !== -1 && fullSheet.disabled === 6 && fullSheet.disabledAttr === 6, fullSheet);
  await shot(page, '13Full');
  await page.click('#screen-feed .sheet-close');
  await page.waitForTimeout(300);

  // ---- 手账占位、帮助、音效、分享提示 ----
  console.log('\n[6] 软团手账 / 帮助 / 音效 / 分享提示');
  const hasCol = await page.evaluate(() => !!(window.NuonuoCollection && typeof window.NuonuoCollection.open === 'function'));
  await page.click('[data-action="open-collection"]');
  await page.waitForTimeout(420);
  if (hasCol) {
    check('手账扩展模块可打开（V2）', (await activeScreenId(page)) === 'screen-collection', await activeScreenId(page));
    await shot(page, '14SoftJournal');
    const closeCol = await page.$('#screen-collection [data-action="close-collection"]');
    if (closeCol) await closeCol.click();
    await page.waitForTimeout(300);
  } else {
    check('手账占位弹层打开（v1 基线）', (await activeScreenId(page)) === 'screen-collection-stub', await activeScreenId(page));
    await shot(page, '14SoftJournalPlaceholder');
    await page.click('#screen-collection-stub .sheet-close');
    await page.waitForTimeout(260);
  }
  check('手账扩展接口已就绪（V2）或占位可关闭（v1）', hasCol
    ? await page.evaluate(() => typeof window.NuonuoCollection.open === 'function' && typeof window.NuonuoCollection.close === 'function')
    : (await activeScreenId(page)) === null);

  await page.click('[data-action="open-help"]');
  await page.waitForTimeout(380);
  check('帮助弹层打开', (await activeScreenId(page)) === 'screen-help');
  await shot(page, '15PlayTips');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(260);
  check('Esc 关闭弹层', (await activeScreenId(page)) === null);

  await page.click('#btn-sound');
  await page.waitForTimeout(150);
  st = await getState(page);
  const mutedUi = await page.evaluate(() => document.getElementById('btn-sound').classList.contains('muted'));
  check('音效可静音', st.muted === true && mutedUi === true);
  await page.click('#btn-sound');
  await page.waitForTimeout(150);
  st = await getState(page);
  check('音效可恢复', st.muted === false && !(await page.evaluate(() => document.getElementById('btn-sound').classList.contains('muted'))));

  await page.click('[data-action="share-app"]');
  await page.waitForTimeout(380);
  const notice1 = await page.evaluate(() => ({
    id: (document.querySelector('.screen.active') || {}).id,
    title: document.getElementById('notice-title').textContent,
    body: document.getElementById('notice-body').textContent
  }));
  check('浏览器预览点击分享弹出说明', notice1.id === 'screen-notice' && notice1.title === '分享给朋友', notice1);
  await shot(page, '16ShareGuide');
  await page.click('#notice-ok');
  await page.waitForTimeout(250);

  // 手账扩展接口（TRAE V2 完成后的钩子验证；v1 基线用临时替身验证 ui.js 的调用约定）
  if (!hasCol) {
    const hookOk = await page.evaluate(() => {
      window.__collectionOpened = false;
      window.NuonuoCollection = {
        open: function () {
          window.__collectionOpened = true;
          window.NuonuoUI.showScreen('screen-collection-stub');
        }
      };
      return true;
    });
    await page.click('[data-action="open-collection"]');
    await page.waitForTimeout(200);
    const hookCalled = await page.evaluate(() => window.__collectionOpened === true);
    check('存在 NuonuoCollection.open 时优先走扩展模块', hookOk && hookCalled);
    await page.evaluate(() => { window.NuonuoCollection = undefined; });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
  } else {
    await page.click('[data-action="open-collection"]');
    await page.waitForTimeout(420);
    const openedAgain = (await activeScreenId(page)) === 'screen-collection';
    if (openedAgain) {
      const closeCol2 = await page.$('#screen-collection [data-action="close-collection"]');
      if (closeCol2) await closeCol2.click();
      await page.waitForTimeout(280);
    }
    check('手账模块可重复打开并经关闭按钮退出', openedAgain && (await activeScreenId(page)) === null);
  }

  // ---- 刷新持久化 ----
  console.log('\n[7] 刷新持久化');
  await page.reload();
  await page.waitForTimeout(900);
  st = await getState(page);
  const persistedUi = await page.evaluate(() => ({
    coachHidden: document.getElementById('coach').classList.contains('hide'),
    level: document.getElementById('level-name').textContent,
    expText: document.getElementById('exp-text').textContent,
    task: document.getElementById('task-text').textContent,
    fillW: document.getElementById('exp-fill').style.width
  }));
  check('刷新后亲密值与等级保留', st.exp === 61 && persistedUi.level === '贴贴小能手', { exp: st.exp, ui: persistedUi });
  check('刷新后装扮保留', st.accessory === 'scarf');
  check('刷新后图鉴进度保留', st.atlas.expressions.length === 11, st.atlas.expressions);
  check('刷新后今日任务与饱腹保留', st.daily.done === true && st.fullness.count === 3);
  check('刷新后不再显示新手引导', persistedUi.coachHidden === true);
  check('刷新后经验条有宽度', persistedUi.fillW !== '0%' && persistedUi.fillW !== '', persistedUi.fillW);
  await shot(page, '17OutfitPersistsAfterRefresh');

  // ---- 触屏点击 ----
  console.log('\n[8] 触屏与桌面鼠标');
  await page.touchscreen.tap(c.x, c.y);
  await page.waitForTimeout(260);
  st = await getState(page);
  check('触屏轻点触发戳一戳', st.stats.poke >= 7, st.stats);

  check('全程无控制台错误或页面异常', logs.length === 0, logs);
  await ctx.close();

  /* ================= 二、闲置打瞌睡（真实等待 16 秒） ================= */
  console.log('\n[9] 静置 15 秒打瞌睡');
  const ctxIdle = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const pageIdle = await ctxIdle.newPage();
  const idleLogs = [];
  attachLogs(pageIdle, idleLogs);
  await pageIdle.goto(PAGE_URL);
  await pageIdle.waitForTimeout(16200);
  const idleState = await getState(pageIdle);
  const idleUi = await pageIdle.evaluate(() => ({
    bubble: document.getElementById('bubble').textContent,
    hasShow: document.getElementById('bubble').classList.contains('show')
  }));
  check('静置 15 秒解锁打瞌睡', idleState.atlas.expressions.indexOf('sleepy') !== -1, idleState.atlas.expressions);
  check('静置后出现困困气泡', idleUi.hasShow && /困|盹/.test(idleUi.bubble), idleUi);
  await shot(pageIdle, '18DozeOff');
  // 唤醒：轻点后恢复
  const cIdle = await blobPage(pageIdle);
  await pageIdle.mouse.click(cIdle.x, cIdle.y);
  await pageIdle.waitForTimeout(400);
  check('轻点唤醒并触发戳一戳', (await getState(pageIdle)).stats.poke === 1);
  check('闲置流程无报错', idleLogs.length === 0, idleLogs);
  await ctxIdle.close();

  /* ================= 三、小屏与桌面视口 ================= */
  console.log('\n[10] 多视口布局');
  const viewports = [
    { w: 360, h: 640, name: '19SmallScreen360x640', dpr: 2 },
    { w: 320, h: 568, name: '20SmallScreen320x568', dpr: 2 },
    { w: 1440, h: 900, name: '21Desktop1440x900', dpr: 1 }
  ];
  for (const vp of viewports) {
    const cV = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, deviceScaleFactor: vp.dpr });
    const pV = await cV.newPage();
    const vLogs = [];
    attachLogs(pV, vLogs);
    await pV.goto(PAGE_URL);
    await pV.waitForTimeout(850);
    const m = await pV.evaluate(() => {
      const app = document.getElementById('app').getBoundingClientRect();
      const canvas = document.getElementById('scene').getBoundingClientRect();
      const dock = document.querySelector('.dock').getBoundingClientRect();
      const hud = document.querySelector('.hud-card').getBoundingClientRect();
      const c = window.NuonuoScene.getBlobCenter();
      const title = document.querySelector('.brand-title').getBoundingClientRect();
      return {
        app: { x: app.x, y: app.y, w: app.width, h: app.height },
        sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
        sh: document.documentElement.scrollHeight, ch: document.documentElement.clientHeight,
        canvas: { top: canvas.top, h: canvas.height, w: canvas.width },
        dockBottom: dock.bottom,
        hudBottom: hud.bottom,
        blob: { x: canvas.left + c.x, y: canvas.top + c.y, r: c.r },
        titleTop: title.top,
        vw: window.innerWidth, vh: window.innerHeight
      };
    });
    check(vp.name + ' 无横向溢出', m.sw <= m.cw, m);
    check(vp.name + ' 无纵向溢出', m.sh <= m.ch, m);
    check(vp.name + ' 底部操作栏在视口内', m.dockBottom <= vp.h + 0.5, m.dockBottom);
    check(vp.name + ' 舞台高度充足', m.canvas.h >= 260, m.canvas.h);
    if (vp.w >= 520) {
      check(vp.name + ' 桌面端居中且宽度 480', Math.abs(m.app.w - 480) < 1 && Math.abs((m.app.x + m.app.w / 2) - vp.w / 2) < 1, m.app);
    } else {
      check(vp.name + ' 移动端铺满宽度', Math.abs(m.app.w - vp.w) < 1, m.app.w);
    }
    if (vp.w === 320) {
      const c2 = m.blob;
      await pV.mouse.move(c2.x, c2.y);
      await pV.mouse.down();
      await pV.waitForTimeout(400);
      await pV.mouse.up();
      check(vp.name + ' 小屏可正常捏一捏', (await getState(pV)).stats.squish === 1);
    }
    check(vp.name + ' 无报错', vLogs.length === 0, vLogs);
    await shot(pV, vp.name);
    await cV.close();
  }

  /* ================= 四、抖音宿主 tt 能力模拟 ================= */
  console.log('\n[11] 抖音宿主 tt 分享与启动参数（模拟）');
  const ctxTt = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const pageTt = await ctxTt.newPage();
  const ttLogs = [];
  attachLogs(pageTt, ttLogs);
  await pageTt.addInitScript(() => {
    window.__ttCalls = [];
    window.__shareMode = 'ok';
    window.__onShareCb = null;
    window.__onShowCb = null;
    window.tt = {
      canIUse: function (name) { return name === 'shareAppMessage' || name === 'onShareAppMessage' || name === 'getLaunchOptionsSync' || name === 'onShow'; },
      onShareAppMessage: function (cb) { window.__onShareCb = cb; },
      onShow: function (cb) { window.__onShowCb = cb; },
      getLaunchOptionsSync: function () { return { query: { from: 'share', lv: '3', acc: 'bow', d: '20261220' } }; },
      shareAppMessage: function (opts) {
        window.__ttCalls.push(opts);
        if (window.__shareMode === 'ok') { if (opts.success) opts.success(); }
        else if (window.__shareMode === 'cancel') { if (opts.fail) opts.fail({ errNo: 10502, errMsg: 'shareAppMessage:fail cancel' }); }
        else if (window.__shareMode === 'old') { if (opts.fail) opts.fail({ errNo: 10301, errMsg: 'shareAppMessage:fail' }); }
      }
    };
  });
  await pageTt.goto(PAGE_URL);
  await pageTt.waitForTimeout(950);
  const welcome = await pageTt.evaluate(() => ({
    bannerShow: document.getElementById('share-banner').classList.contains('show'),
    bannerText: document.getElementById('share-banner').textContent,
    passiveRegistered: typeof window.__onShareCb === 'function'
  }));
  check('分享进入显示欢迎横幅', welcome.bannerShow && welcome.bannerText === '好友派糯糯来给你抱抱啦！', welcome);
  check('已注册被动分享回调', welcome.passiveRegistered);
  await shot(pageTt, '22FriendShareWelcome');

  await pageTt.click('#btn-share');
  await pageTt.waitForTimeout(400);
  const call1 = await pageTt.evaluate(() => ({
    n: window.__ttCalls.length,
    query: window.__ttCalls[0] ? window.__ttCalls[0].query : '',
    toast: document.getElementById('toast').textContent
  }));
  check('点击分享同步调用 tt.shareAppMessage', call1.n === 1, call1);
  check('分享参数紧凑且合法', /^from=share&lv=\d+&acc=[a-z]+&d=\d{8}$/.test(call1.query), call1.query);
  check('分享成功提示', call1.toast.indexOf('分享成功') !== -1, call1.toast);

  const passive = await pageTt.evaluate(() => {
    const payload = window.__onShareCb({ channel: 'video' });
    return { hasQuery: !!(payload && payload.query), channel: payload && payload.channel };
  });
  check('被动分享返回 query 并透传 channel', passive.hasQuery && passive.channel === 'video', passive);

  await pageTt.evaluate(() => { window.__shareMode = 'cancel'; });
  await pageTt.click('#btn-share');
  await pageTt.waitForTimeout(300);
  const cancelToast = await pageTt.evaluate(() => document.getElementById('toast').textContent);
  check('取消分享不报错并友好提示', cancelToast.indexOf('没关系') !== -1, cancelToast);

  await pageTt.evaluate(() => { window.__shareMode = 'old'; });
  await pageTt.click('#btn-share');
  await pageTt.waitForTimeout(360);
  const oldNotice = await pageTt.evaluate(() => ({
    id: (document.querySelector('.screen.active') || {}).id,
    title: document.getElementById('notice-title').textContent,
    body: document.getElementById('notice-body').textContent
  }));
  check('旧版本分享失败码 10301 走降级提示', oldNotice.id === 'screen-notice' && oldNotice.title.indexOf('暂不支持') !== -1, oldNotice);
  await pageTt.click('#notice-ok');
  await pageTt.waitForTimeout(220);

  // onShow 携带新 query，去重逻辑：同一 query 不重复弹横幅
  const dedupe = await pageTt.evaluate(async () => {
    const banner = document.getElementById('share-banner');
    window.__onShowCb({ query: { from: 'share', lv: '3', acc: 'bow', d: '20261220' } });
    await new Promise(r => setTimeout(r, 50));
    return { shownAfterSame: banner.classList.contains('show') };
  });
  check('同一启动参数重复 onShow 不重复触发', dedupe.shownAfterSame === true, dedupe);
  check('抖音宿主模拟流程无报错', ttLogs.length === 0, ttLogs);
  await ctxTt.close();

  /* ================= 汇总 ================= */
  await browser.close();
  console.log('\n========================================');
  console.log('E2E_DONE passed=' + passed + ' failed=' + failed);
  if (failures.length) {
    console.log('FAILURES:\n' + failures.join('\n'));
  }
  console.log('SHOTS=' + fs.readdirSync(SHOT_DIR).length + ' dir=' + SHOT_DIR);
  process.exit(failed ? 1 : 0);
})().catch(err => {
  console.error('E2E_CRASH', err);
  process.exit(2);
});
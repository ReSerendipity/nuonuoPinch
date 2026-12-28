/* 捏捏糯糯 · 试玩演示视频录制（Playwright 真实操作录屏 → ffmpeg 转 mp4）
 * 用法：设置 NODE_PATH 指向 Playwright 所在 node_modules 后执行
 *   node tools/recordDemo.cjs
 * 输出：04ReleaseAssets/demoVideos/nuonuoPinchDemo.mp4
 */
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const PROJECT = path.resolve(ROOT, '..');
const PAGE_URL = 'file:///' + path.join(ROOT, 'index.html').replace(/\\/g, '/').replace(/[^\x00-\x7F]/g, c => encodeURIComponent(c));
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const FFMPEG = 'C:\\ProgramData\\chocolatey\\bin\\ffmpeg.exe';
const OUT_DIR = path.join(PROJECT, '04ReleaseAssets', 'demoVideos');
const REC_DIR = path.join(OUT_DIR, '_recTmp');
const OUT_MP4 = path.join(OUT_DIR, 'nuonuoPinchDemo.mp4');
const W = 390, H = 844;

fs.mkdirSync(OUT_DIR, { recursive: true });
if (fs.existsSync(REC_DIR)) fs.rmSync(REC_DIR, { recursive: true, force: true });
fs.mkdirSync(REC_DIR, { recursive: true });

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function blobPage(page) {
  return page.evaluate(() => {
    const r = document.getElementById('scene').getBoundingClientRect();
    const c = window.NuonuoScene.getBlobCenter();
    return { x: r.left + c.x, y: r.top + c.y, r: c.r };
  });
}

(async () => {
  const browser = await chromium.launch({ executablePath: EDGE, headless: true });
  const ctx = await browser.newContext({
    viewport: { width: W, height: H },
    deviceScaleFactor: 2,
    recordVideo: { dir: REC_DIR, size: { width: W, height: H } }
  });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('[pageerror]', e.message));
  await page.goto(PAGE_URL);
  await page.waitForTimeout(1000);
  const c = await blobPage(page);

  // 0) 首屏引导停留
  await sleep(2000);

  // 1) 捏一捏
  await page.mouse.move(c.x, c.y);
  await page.mouse.down();
  await sleep(780);
  await page.mouse.up();
  await sleep(900);

  // 2) 摸摸头五次（第 1 次解锁笑眯眯，第 5 次解锁羞答答）
  async function petStroke() {
    await page.mouse.move(c.x - 42, c.y - c.r * 0.82);
    await page.mouse.down();
    for (let i = 0; i < 6; i++) {
      await page.mouse.move(c.x - 42 + (i + 1) * 14, c.y - c.r * 0.82 + (i % 2) * 2);
      await sleep(30);
    }
    await page.mouse.up();
    await sleep(300);
  }
  await petStroke();
  await sleep(420);
  for (let i = 0; i < 4; i++) {
    await petStroke();
    await sleep(160);
  }
  await sleep(450);

  // 3) 拉一拉
  const px = c.x + c.r * 0.3;
  const py = c.y + c.r * 0.15;
  await page.mouse.move(px, py);
  await page.mouse.down();
  await page.mouse.move(px + 82, py + 26, { steps: 10 });
  await sleep(480);
  await page.mouse.up();
  await sleep(800);

  // 4) 轻戳两下 → 第 2 级升级弹窗（亲密值 20）
  await page.mouse.click(c.x, c.y);
  await sleep(210);
  await page.mouse.click(c.x, c.y);
  await sleep(1500);
  const lvShown = await page.evaluate(() => document.querySelector('.screen.active') && document.querySelector('.screen.active').id);
  if (lvShown !== 'screen-levelup') {
    const stDbg = await page.evaluate(() => window.NuonuoApp.getState());
    console.log('LEVELUP_NOT_SHOWN', lvShown, 'exp=' + stDbg.exp, 'pet=' + stDbg.stats.pet, 'pull=' + stDbg.stats.pull, 'poke=' + stDbg.stats.poke);
    await ctx.close();
    await browser.close();
    process.exit(1);
  }

  // 5) 升级弹窗 → 去看看新装扮 → 戴上红围巾
  await page.click('#levelup-dress');
  await sleep(1500);
  await page.click('.dress-card[data-accessory="scarf"]');
  await sleep(1800);

  // 6) 喂草莓 → 好满足表情
  await page.click('[data-action="open-feed"]');
  await sleep(1400);
  await page.click('.food-card[data-food="strawberry"]');
  await sleep(2000);

  // 7) 玩法小贴士
  await page.click('[data-action="open-help"]');
  await sleep(1600);
  await page.click('#screen-help .sheet-close');
  await sleep(650);

  // 7.5) 软团手账：图鉴 → 饰品 → 今日拍立得
  await page.click('[data-action="open-collection"]');
  await sleep(1400);
  await page.click('#screen-collection button[data-tab="accessories"]');
  await sleep(950);
  await page.click('#screen-collection button[data-tab="diary"]');
  await sleep(1700);

  // 7.6) V3 手账贴纸台：贴两张贴纸 → 滚到贴纸小盒 → 回到拍立得看贴纸效果
  await page.click('.sticker-btn[data-sticker="snow"]');
  await sleep(450);
  await page.click('.sticker-btn[data-sticker="heart"]');
  await sleep(950);
  await page.evaluate(() => {
    const sheet = document.querySelector('#screen-collection .collection-sheet');
    if (sheet) sheet.scrollTop = sheet.scrollHeight;
  });
  await sleep(1500);
  await page.evaluate(() => {
    const sheet = document.querySelector('#screen-collection .collection-sheet');
    if (sheet) sheet.scrollTop = 0;
  });
  await sleep(750);

  await page.click('#screen-collection [data-action="close-collection"]');
  await sleep(600);

  // 8) 结尾：再摸摸头
  await petStroke();
  await sleep(1400);

  const video = page.video();
  await ctx.close();
  const webmPath = await video.path();
  await browser.close();

  if (!fs.existsSync(webmPath)) {
    console.error('RECORD_FAIL no webm');
    process.exit(1);
  }
  const r = spawnSync(FFMPEG, ['-y', '-i', webmPath, '-c:v', 'libx264', '-preset', 'medium', '-crf', '21', '-pix_fmt', 'yuv420p', '-r', '30', '-movflags', '+faststart', '-an', OUT_MP4], { encoding: 'utf8' });
  if (r.status !== 0) {
    console.error('FFMPEG_FAIL', (r.stderr || '').slice(-800));
    process.exit(1);
  }
  const stat = fs.statSync(OUT_MP4);
  console.log('DEMO_VIDEO_OK', OUT_MP4, 'bytes=' + stat.size);
  try { fs.rmSync(REC_DIR, { recursive: true, force: true }); } catch (e) { /* ignore */ }
})();
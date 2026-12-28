/* 捏捏糯糯 · 文案与规范合规自检（配合官方 h5-validator 使用）
 * 检查点：
 *  1. 所有面向用户的静态中文文案不含“游戏”二字
 *  2. 所有面向用户的静态中文文案不含英文字母
 *  3. HTML 标题与 data.js 的 TITLE 一致（发布 name 另由打包清单核对）
 *  4. index.html 可见文本无“游戏”、无英文字母
 *  5. 关键 DOM 契约（核心互动与软团手账模块共用的选择器与全局接口）存在
 * 用法：node test/compliance.cjs
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
let passed = 0;
let failed = 0;
function check(name, cond, extra) {
  if (cond) { passed++; console.log('  ok  ' + name); }
  else { failed++; console.log('  FAIL ' + name + (extra ? ' :: ' + JSON.stringify(extra) : '')); }
}

const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const data = require(path.join(ROOT, 'js', 'data.js'));

// 1) HTML 标题与 DATA.TITLE 一致
const titleMatch = html.match(/<title>([^<]+)<\/title>/);
check('HTML 标题存在且与数据层标题一致', !!titleMatch && titleMatch[1] === data.TITLE, titleMatch && titleMatch[1]);
check('主标题与副标题为纯简体中文', !/[A-Za-z]/.test(data.TITLE + data.SUBTITLE) && (data.TITLE + data.SUBTITLE).indexOf('游戏') === -1);

// 2) HTML 可见文本（去 script/style 与标签）
const visibleHtml = html
  .replace(/<script[\s\S]*?<\/script>/g, '')
  .replace(/<style[\s\S]*?<\/style>/g, '')
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&[a-z]+;/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();
check('index.html 可见文本不含“游戏”', visibleHtml.indexOf('游戏') === -1, visibleHtml.match(/.{0,8}游戏.{0,8}/));
check('index.html 可见文本不含英文字母', !/[A-Za-z]/.test(visibleHtml), visibleHtml.match(/[A-Za-z]+/g));

// 3) data.js 所有含中文的字符串
const badStrings = [];
function walk(obj, pathStr) {
  if (typeof obj === 'string') {
    if (/[\u4e00-\u9fff]/.test(obj)) {
      if (obj.indexOf('游戏') !== -1) badStrings.push({ path: pathStr, reason: 'game-word', value: obj });
      if (/[A-Za-z]/.test(obj)) badStrings.push({ path: pathStr, reason: 'latin', value: obj });
    }
    return;
  }
  if (Array.isArray(obj)) { obj.forEach((v, i) => walk(v, pathStr + '[' + i + ']')); return; }
  if (obj && typeof obj === 'object') {
    Object.keys(obj).forEach(k => walk(obj[k], pathStr ? pathStr + '.' + k : k));
  }
}
walk(data, 'DATA');
check('data.js 中文文案不含“游戏”/英文字母', badStrings.length === 0, badStrings);

// 4) js/*.js 中的所有含中文的字符串字面量（单引号/双引号/模板字符串）
const jsFiles = ['audio.js', 'scene.js', 'platform.js', 'ui.js', 'collection.js']
  .concat(fs.existsSync(path.join(ROOT, 'js', 'stickers.js')) ? ['stickers.js'] : [])
  .concat(['main.js']);
const jsBad = [];
const jsAll = [];
for (const f of jsFiles) {
  const src = fs.readFileSync(path.join(ROOT, 'js', f), 'utf8');
  jsAll.push([f, src]);
  const re = /'([^'\n\\]*(?:\\.[^'\n\\]*)*)'|"([^"\n\\]*(?:\\.[^"\n\\]*)*)"/g;
  let m;
  while ((m = re.exec(src)) !== null) {
    const s = m[1] !== undefined ? m[1] : m[2];
    if (!/[\u4e00-\u9fff]/.test(s)) continue;
    if (s.indexOf('游戏') !== -1) jsBad.push({ file: f, reason: 'game-word', value: s });
    if (/[A-Za-z]/.test(s)) jsBad.push({ file: f, reason: 'latin', value: s });
  }
}
check('js 中文文案不含“游戏”/英文字母', jsBad.length === 0, jsBad);

// 5) 关键 DOM 契约（供 v1 与 TRAE 手账模块共用）
const requiredIds = [
  'app', 'scene', 'bubble', 'hint', 'coach', 'toast', 'share-banner',
  'level-dot', 'level-name', 'exp-fill', 'exp-text', 'daily-line', 'task-text',
  'feed-grid', 'feed-status', 'dress-grid',
  'screen-help', 'screen-feed', 'screen-dress', 'screen-collection', 'screen-collection-stub', 'screen-notice', 'screen-levelup',
  'collection-panel-expressions', 'collection-panel-accessories', 'collection-panel-diary',
  'notice-title', 'notice-body', 'notice-ok', 'levelup-level', 'levelup-name', 'levelup-unlock', 'levelup-dress', 'levelup-ok'
];
const missingIds = requiredIds.filter(id => html.indexOf('id="' + id + '"') === -1);
check('index.html 关键 id 齐全', missingIds.length === 0, missingIds);
const requiredActions = ['open-feed', 'open-dress', 'open-collection', 'open-help', 'share-app', 'toggle-sound', 'close-collection'];
const missingActions = requiredActions.filter(a => html.indexOf('data-action="' + a + '"') === -1);
check('index.html 底部与顶栏动作齐全', missingActions.length === 0, missingActions);

// 6) 脚本与样式加载顺序：collection.js 位于 ui.js 之后、main.js 之前；collection.css 位于 style.css 之后
const scriptOrder = ['js/data.js', 'js/core.js', 'js/audio.js', 'js/scene.js', 'js/platform.js', 'js/ui.js', 'js/collection.js', 'js/main.js'];
const indexes = scriptOrder.map(s => html.indexOf('src="' + s + '"'));
check('脚本按依赖顺序本地引入（含手账模块）', indexes.every(i => i !== -1) && indexes.every((v, i) => i === 0 || v > indexes[i - 1]), indexes);
const styleOrder = ['css/style.css', 'css/collection.css'];
const styleIdx = styleOrder.map(s => html.indexOf('href="' + s + '"'));
check('样式按顺序本地引入（含手账模块）', styleIdx.every(i => i !== -1) && styleIdx[1] > styleIdx[0], styleIdx);

// 7) 全局接口暴露检查（源码级）
const coreSrc = fs.readFileSync(path.join(ROOT, 'js', 'core.js'), 'utf8');
const uiSrc = fs.readFileSync(path.join(ROOT, 'js', 'ui.js'), 'utf8');
const sceneSrc = fs.readFileSync(path.join(ROOT, 'js', 'scene.js'), 'utf8');
const platformSrc = fs.readFileSync(path.join(ROOT, 'js', 'platform.js'), 'utf8');
const mainSrc = fs.readFileSync(path.join(ROOT, 'js', 'main.js'), 'utf8');
const collectionSrc = fs.readFileSync(path.join(ROOT, 'js', 'collection.js'), 'utf8');
check('暴露 NuonuoApp.getState', /NuonuoApp\s*=\s*\{[\s\S]*getState/.test(mainSrc));
check('暴露 NuonuoUI.showScreen / hideScreens / toast / showNotice', ['UI.showScreen', 'UI.hideScreens', 'UI.toast', 'UI.showNotice'].every(k => uiSrc.indexOf(k) !== -1));
check('暴露 NuonuoScene.drawPortrait / drawFoodIcon', sceneSrc.indexOf('NS.drawPortrait') !== -1 && sceneSrc.indexOf('NS.drawFoodIcon') !== -1);
check('暴露 NuonuoPlatform.share', platformSrc.indexOf('P.share') !== -1);
check('ui.openCollection 优先调用 NuonuoCollection.open', uiSrc.indexOf('global.NuonuoCollection') !== -1 && uiSrc.indexOf('NuonuoCollection.open') !== -1);
check('手账模块暴露 NuonuoCollection.open / close', /NuonuoCollection\s*=\s*\{[\s\S]*open\s*:/.test(collectionSrc) && /\bclose\s*:/.test(collectionSrc));
check('手账分享按钮在点击回调内同步调用 NuonuoPlatform.share', /addEventListener\('click'[\s\S]*?NuonuoPlatform\.share\(\)[\s\S]*?\}\)\;/.test(collectionSrc));
check('手账模块未使用 innerHTML 等禁用写法', !/innerHTML|outerHTML|insertAdjacentHTML|document\.write/.test(collectionSrc));

console.log('\nCOMPLIANCE_DONE passed=' + passed + ' failed=' + failed);
process.exit(failed ? 1 : 0);
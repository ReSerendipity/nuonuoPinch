# TRAE 任务书 · V3 增量「手账贴纸台」模块

> 用途：把下面「二、给 TRAE 的任务正文」整段粘贴到 TRAE CN 对话框执行。
> **执行结果（2026-12-20）**：本任务已由 TRAE 在真实会话中完成并留证（界面显示耗时 5m15s，5 条自测与官方校验器全部通过），真实记录见 `traeCreationRecord.md`，截图见 `traeSessionScreenshots/`；以下为发送时的原始任务书，正文保持原样。
> 说明：截至本任务书生成时，V1 核心互动（Canvas 软体糯糯、捏/拉/摸/戳、12 表情、喂食、7 饰品、等级、每日小笺/任务、音效、存档、分享兼容）与 V1.5「软团手账」（表情图鉴 / 饰品衣橱 / 拍立得手账）均已由助手完成并通过测试；**本任务只让 TRAE 增量实现「手账贴纸台」**，用真实开发过程与结果作为参赛帖「TRAE 创作记录」佐证。
>
> 背景说明（如实记录）：此前 V2「软团手账」原计划交给 TRAE，但执行会话时本机桌面自动化（omni_device_use）连续超时，Trae CN 未能被接管执行；为不耽误 12-22 截止并保证作品完整，手账模块由助手兜底完成，同时预留 `NuonuoStickers` 扩展钩子，将 TRAE 的增量任务调整为 V3「手账贴纸台」。**在 TRAE 真实完成之前，不得在参赛帖中声称贴纸台由 TRAE 完成。**

---

## 一、任务信息卡（给记录用，不粘贴给 TRAE）

| 项 | 内容 |
| --- | --- |
| 工程根目录 | `C:\Users\Doro\APP\repository\Douyin-InteractiveSpace\nuonuoPinch\02Prototype` |
| 本次增量 | V3「手账贴纸台」：在今日手账页给拍立得贴 5 种贴纸、计数、清空、本地持久化 |
| 允许改动 | 新建 `js/stickers.js`、`css/stickers.css`；`index.html` 仅新增 1 行 `<link>` 与 1 行 `<script>` |
| 禁止改动 | `js/data.js`、`core.js`、`audio.js`、`scene.js`、`platform.js`、`ui.js`、`collection.js`、`main.js`、`css/style.css`、`css/collection.css` |
| 验收脚本 | `02Prototype/test/stickersAcceptance.mjs`（执行前基线预期 fail；TRAE 完成后已通过：31 项） |
| 回归脚本 | `test/collectionAcceptance.mjs`（38 项）、`coreTest.cjs`（15 项）、`compliance.cjs`（18 项）、`e2e.cjs`（97 项）、官方 `h5-validator` |
| 留证要求 | 见同目录《traeEvidenceChecklist.md》；所有截图必须来自真实 TRAE 界面，禁止伪造与拼接 |

---

## 二、给 TRAE 的任务正文（以下整段粘贴）

```text
请在我已有的互动空间项目里完成一个增量模块「手账贴纸台」，只做这一个模块，不要改动已有逻辑。

【工程位置】
C:\Users\Doro\APP\repository\Douyin-InteractiveSpace\nuonuoPinch\02Prototype

【先读代码】
动手前请先通读这些文件，理解现有接口、风格与预留钩子：
- index.html（页面结构、脚本与样式加载顺序）
- css/style.css、css/collection.css（奶油暖冬配色变量与 .screen / .sheet / .btn-primary / .collection-panel 等样式）
- js/collection.js（重点：search「NuonuoStickers」与「redrawPolaroid」，理解 drawPolaroid 的拍立得画布尺寸 640×800、坐标分布、drawOn 调用位置，以及 open / setActiveTab 的调用时机）
- js/ui.js（NuonuoUI.showScreen / hideScreens / showToast / toast；底部「软团手账」按钮的打开链路）
- js/main.js（window.NuonuoApp.getState() 返回实时存档对象）
- test/stickersAcceptance.mjs（验收契约逐条可读，必须全部通过）
- test/collectionAcceptance.mjs（已有手账模块回归，不能被破坏）

【要实现的功能】
在「软团手账」弹层的「今日手账」标签页（#collection-panel-diary）里，新增一个「贴纸小盒」：把贴纸贴到拍立得画布上，并保存到本地。

1. 贴纸盒区域
   - 在 #collection-panel-diary 内（.diary-stage 之后即可）插入一个 .sticker-tray 容器，标题文案含「贴纸小盒」，副文案自拟（纯中文）。
   - 一行工具区：显示计数 #sticker-count，文案格式「已贴 n 张」（n 为 0–8），以及清空按钮 [data-action="clear-stickers"]，按钮文案「清空贴纸」。
   - 5 个贴纸按钮：<button type="button" class="sticker-btn" data-sticker="…"> 内含 <canvas class="sticker-art">（约 54×54 像素，用 2D 画图标）与纯中文名称：
       snow 雪花 / heart 爱心 / star 小星星 / cocoa 热可可 / sprout 小嫩芽
   - 图标必须用 Canvas 2D 画（雪花用线段、爱心用贝塞尔、小星星用五角星路径、热可可画小杯子、小嫩芽画两片叶子），不能用 emoji、图片或外部资源。

2. 贴纸数据与持久化
   - localStorage 键固定为 nuonuo_pinch_polaroid_stickers_v1，值为贴纸 id 的 JSON 数组，最多 8 张（例如 ["snow","heart"]）。
   - 读取时 try/catch 兜底：解析失败、非数组、含未知 id 一律忽略；写入也 try/catch 兜底（隐私模式或容量不足时用内存数组继续工作）。
   - 贴满 8 张后再点贴纸：不新增，用 NuonuoUI.showToast('拍立得贴满啦，先清空再贴吧') 提示（或类似纯中文文案）。

3. 点击贴纸
   - 在按钮的 click 监听器里同步完成：读取当前数组 → 未满 8 张则追加该 id → 写回 localStorage → 调用 NuonuoCollection.redrawPolaroid() 让拍立得重绘 → 更新 #sticker-count 文案。
   - 可选用 NuonuoAudio.play('tap') 播放轻音效；不要 setTimeout、不要 await。

4. 清空
   - 点击 [data-action="clear-stickers"] 调用 window.NuonuoStickers.clear()：数组置空、写回、重绘拍立得、计数更新为「已贴 0 张」。
   - 清空后拍立得必须与从未贴过贴纸时完全一致（无残留痕迹）。

5. 在拍立得画布上绘制贴纸：drawOn(ctx)
   - js/collection.js 的 drawPolaroid() 会在基础画面画完后调用 window.NuonuoStickers.drawOn(c)，传入的是 640×800 画布的 2D 上下文。
   - drawOn(ctx) 只需在 ctx 上叠加绘制：不要 clearRect、不要重置画布宽高、不要改 transform、不要填底色。
   - 按存储数组顺序逐张画贴纸，最多 8 张；尺寸约 42–52 像素，风格柔和（奶油暖冬配色、带细描边），使用固定槽位，避免遮挡糯糯的脸（脸大致在 x 190–450、y 180–450 区域）、照片区右上角等级徽标（约 x 434–578、y 108–152）以及照片下方的日期与小笺文字（y ≥ 560）。
     建议槽位（画布坐标，可微调但不要把贴纸画出画布）：
     [[96,146], [542,196], [84,306], [556,322], [100,468], [544,474], [236,494], [408,494]]
   - 贴在照片区域内的贴纸应清晰可见，与背景有区分；不要求旋转/阴影，但要有完成度。

6. 挂载接口 mount()
   - js/collection.js 会在切换到「今日手账」标签时调用 window.NuonuoStickers.mount()（面板是重建的，所以 mount 要保证 #collection-panel-diary 内始终只有一个 .sticker-tray）。
   - mount() 逻辑：找到 #collection-panel-diary；若其中已有 .sticker-tray 则只刷新计数文案并返回；否则创建并插入贴纸盒，绑定按钮点击、清空点击，读取当前数组刷新 #sticker-count。
   - mount() 可能被多次调用，必须幂等，不能重复绑定导致一次点击贴两张。

【必须遵守的 DOM 与接口契约（验收脚本逐条检查，不能改名字）】
- index.html 只新增两行引用，其他现有结构不要动：
  * 在 <link rel="stylesheet" href="css/collection.css"> 之后加：<link rel="stylesheet" href="css/stickers.css">
  * 在 <script src="js/collection.js"></script> 之后、<script src="js/main.js"></script> 之前加：<script src="js/stickers.js"></script>
- 新建 js/stickers.js，立即执行函数 + 严格模式，暴露：
  window.NuonuoStickers = { mount: function () { ... }, drawOn: function (ctx) { ... }, clear: function () { ... } };
- 贴纸盒结构（全部用 document.createElement / textContent / addEventListener，禁止 innerHTML）：
  * <div class="sticker-tray"> … </div> 位于 #collection-panel-diary 内；
  * 标题文字含「贴纸小盒」；计数元素 id="sticker-count"；清空按钮 data-action="clear-stickers"；
  * 5 个 <button type="button" class="sticker-btn" data-sticker="snow|heart|star|cocoa|sprout">，每个内含 <canvas class="sticker-art"> 与纯中文名称 雪花 / 爱心 / 小星星 / 热可可 / 小嫩芽。
- 持久化键：nuonuo_pinch_polaroid_stickers_v1；最多 8 张；刷新页面后仍保留并从 localStorage 恢复计数与贴纸画面。
- 可见文案纯简体中文：不含“游戏”二字，不含任何英文字母（包括按钮里不要写英文标签、不要写“×”没问题但不要写“V3”等），不使用 emoji；id / class / data-* 属性按契约用英文。
- 不要修改 js/collection.js、js/ui.js、js/main.js 等已有文件；如果发现需要改 collection.js 才能完成，请停下来在总结里说明原因，而不是自行改动（现有钩子已经够用）。

【视觉要求】
- 延续奶油暖冬风格：珊瑚色 #FF8E7A、深棕文字 #6A4636、描边 #F5DAC5 / #E9BFA0、暖白卡片 #FFFDF9、圆角 14–18px。
- 贴纸盒做成一张浅色小卡片（背景 #FFF7EE、1.5px 实线边框 #F5DAC5），移动端 3+2 或横向滚动均可，但不能让弹层或页面出现横向溢出（390 宽为主，320 宽也不能溢出）。
- 贴纸按钮可做按下反馈（:active 轻微下沉或缩放）；不要使用外部字体、图片、CDN。

【硬性技术约束（违反会被官方校验器拦截或被平台拒审）】
1. 纯离线：禁止 fetch / XMLHttpRequest / WebSocket / EventSource / iframe / window.open / location.href；禁止任何 http://、https:// 或 “//” 字符串（注释里也不要写网址）；资源只用相对路径，禁止以 “/” 开头的绝对路径。
2. 禁止：eval、new Function、setTimeout/setInterval 传字符串、Service Worker、alert/confirm/prompt/print、a[download]、document.cookie、document.referrer、innerHTML/outerHTML/insertAdjacentHTML/document.write、onXXX= 内联事件；不要调用任何 tt.* 接口。
3. 面向用户的文字（标题/按钮/提示/计数）纯简体中文：不含“游戏”、不含英文字母、不含 emoji。
4. 文件编码 UTF-8（无 BOM），代码注释可用中文；不新增图片、字体等二进制资源。
5. 不要改动 localStorage 的其它键（尤其是 nuonuo_pinch_state_v1）；贴纸只用自己的键。

【自测与交付（请在终端逐条执行并把真实输出贴到总结里）】
工作目录切到 C:\Users\Doro\APP\repository\Douyin-InteractiveSpace\nuonuoPinch\02Prototype，在 PowerShell 中执行：

1) 贴纸台验收（必须全部通过）：
   $env:NODE_PATH = "C:\Users\Doro\AppData\Roaming\npm\node_modules\@playwright\cli\node_modules"
   node test\stickersAcceptance.mjs
   期望最后一行：STICKERS_ACCEPTANCE_DONE passed=… failed=0（退出码 0）

2) 手账模块回归（不能破坏已有功能）：
   $env:NODE_PATH = "C:\Users\Doro\AppData\Roaming\npm\node_modules\@playwright\cli\node_modules"
   node test\collectionAcceptance.mjs
   期望最后一行：COLLECTION_ACCEPTANCE_DONE passed=38 failed=0

3) 核心单测与文案合规：
   node test\coreTest.cjs       期望 CORE_TESTS_DONE passed=15
   node test\compliance.cjs      期望 COMPLIANCE_DONE passed=18 failed=0（会扫描新增的 js/stickers.js 中文字符串）

4) 端到端全量回归（约 45 秒，含 16 秒静置等待，请耐心等完）：
   $env:NODE_PATH = "C:\Users\Doro\AppData\Roaming\npm\node_modules\@playwright\cli\node_modules"
   node test\e2e.cjs
   期望最后一行：E2E_DONE passed=97 failed=0

5) 官方互动空间校验器（必须是「所有校验通过」，零拦截错误）：
   node "C:\Users\Doro\AppData\Local\Doubao\User Data\Default\.doubao\agent_mode\workspace\.sessions\38461252090877954\agents\m_0cwrzND2Tzw\interactive-space-skill\interactive-space\scripts\h5-validator" --required index.html --max-size 8388608 "C:\Users\Doro\APP\repository\Douyin-InteractiveSpace\nuonuoPinch\02Prototype"

6) 以上任何一条有报错，请根据报错自行修复并重新跑，直到全部通过；不要通过修改验收脚本来绕过检查。

【完成后请总结】
- 新增 / 修改了哪些文件（文件名与改动要点）；
- 贴纸盒 UI 怎么搭的、5 种贴纸怎么用 Canvas 画的、drawOn 的槽位与绘制顺序、持久化与 8 张上限怎么处理；
- 五条自测命令的真实输出关键行（终端原文）；
- 遇到过什么问题、怎么定位和修复的。

不要执行任何发布、上传、提审、登录或联网操作，只做本地代码与本地验证。
```

---

## 三、验收口径与常见返工点（我方复核用）

| 验收脚本检查点 | 对应契约 | 常见返工原因 |
| --- | --- | --- |
| `css/stickers.css` / `js/stickers.js` 引用 | 文件与顺序 | `script` 放在 `main.js` 之后，或漏加 `link` |
| `window.NuonuoStickers.mount/drawOn/clear` | 全局接口 | 只定义了内部函数没挂到 `window` |
| `.sticker-tray` 在 `#collection-panel-diary` 内且唯一 | 挂载与幂等 | 每次 mount 都 append，点一次贴纸触发多次 |
| 5 个 `.sticker-btn[data-sticker]` + `.sticker-art` + 中文名 | 贴纸盒结构 | 用 emoji 或纯文字代替 canvas 图标 |
| `#sticker-count` 文案「已贴 n 张」 | 计数 | 写成「0/8」或英文 |
| `nuonuo_pinch_polaroid_stickers_v1` 为 JSON 数组、上限 8 | 持久化 | 写成对象、或没做 8 张上限 |
| 点击后画布 dataURL 变化 | 重绘链路 | 只改了计数没调用 `NuonuoCollection.redrawPolaroid()` |
| 刷新后计数与画面恢复 | 持久化 | drawOn 只读内存数组，刷新后丢失 |
| 清空后画布与无贴纸基线完全一致 | 清空 | 清空只清数组没重绘，或 drawOn 画了残留 |
| 可见文案无“游戏”/英文字母/emoji | 文案规范 | 写了「V3」「Tip」「已贴 0/8」等 |
| `collectionAcceptance` 仍 38 项全过 | 回归 | 修改了 collection.js 或影响了标签/分享按钮 |
| 官方校验零拦截 | 离线与安全 | 引入外链、`innerHTML`、`http` 字符串 |
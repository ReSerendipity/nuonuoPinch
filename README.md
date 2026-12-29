> **状态：暂时归档（Temporary Archive）｜2026-12-29**
>
> 本仓库处于 GitHub 只读归档状态。这是**暂时归档**，不是永久归档，也不代表项目终止。
> 归档期间，代码、提交历史以及已有的 Release / Pages 保持可访问；公开仓可克隆、Star、Fork，私有仓仅限现有协作者。不能提交代码、发起 Issue / PR、评论或发布新版本。
> 恢复开发时，由仓库所有者解除归档（unarchive），更新本声明，并同步修改治理台账中的 `lifecycle`。
> 治理口径见 [ReSerendipity/.github 治理规范 §15.7](https://github.com/ReSerendipity/.github/blob/main/governance/REPOSITORY_GUIDELINES.md)。

# 捏捏糯糯 · 冬日暖手小团子

> 抖音「互动空间」参赛作品（TRAE × 抖音互动空间创作活动 · B1 社区创作，可复用至 B2 视频流量激励）
> 形态：纯离线单页 H5（Canvas 软体角色 + 本地存档），无任何外链、无外部资源、无联网请求。

## 一、这是什么

一只叫「糯糯」的冬日软团子，住在你的手机屏幕里：

- **捏一捏**：按住不动约 0.2 秒，糯糯会被捏成扁扁饼，还发出「咕叽」声。
- **拉一拉**：按住往外拖，身体被拉成长条，松手弹三下。
- **摸摸头**：在头顶左右滑动，会眯眼笑、冒小爱心；累计 5 次解锁羞答答。
- **戳一戳**：轻点弹起；连续戳 6 下会气鼓鼓；再摸一摸才消气。
- **喂一口**：6 种冬日小食，每天限 3 口，喂饱变成圆滚滚。
- **换装扮**：7 件饰品随亲密等级 1–7 级解锁（小嫩芽→红围巾→姜饼蝴蝶结→毛线帽→小雪铃→星星发卡→云朵披风）。
- **软团手账**：12 种表情图鉴、7 件饰品衣橱、一张会自动生成的今日拍立得（可分享给朋友）。
- **手账贴纸台（V3，TRAE 增量完成）**：今日手账页「贴纸小盒」提供 5 种 Canvas 现画贴纸（雪花 / 爱心 / 小星星 / 热可可 / 小嫩芽），贴在拍立得留白槽位，计数「已贴 n 张」、清空贴纸、上限 8 张、本地持久化；避开糯糯的脸、等级徽标与底部文字。
- **每日小笺 + 每日小任务**：每天换一句心情话与一个小任务，完成后得亲密值。
- **静置陪伴**：15 秒不操作会抱着云朵打瞌睡；本地存档，刷新不丢装扮、进度与贴纸。
- **轻量合成音效**：首次手势后才初始化 WebAudio，可一键静音。

## 二、目录结构

```
Nuonuo-Pinch/
├─ README.md                      本文件
├─ 01Planning/
│  ├─ 01-eventRulesAndPlatformConstraints.md      B1/B2 规则与互动空间硬约束快照
│  ├─ 02-projectBriefAndGameplayDesign.md          角色、玩法循环、数值、手账与贴纸台设计
│  └─ 03-submissionChecklistAndProgress.md      参赛材料逐项对照 + 当前完成度 + 待办
├─ 02Prototype/                       可开发、可测试的源工程
│  ├─ index.html                 唯一页面（标题「捏捏糯糯」）
│  ├─ css/style.css              核心样式（奶油暖冬配色）
│  ├─ css/collection.css         软团手账样式
│  ├─ css/stickers.css           手账贴纸小盒样式（TRAE 新建）
│  ├─ js/data.js                 静态数据与全部文案
│  ├─ js/core.js                 纯逻辑（可在 Node 单测）
│  ├─ js/audio.js                WebAudio 合成音效
│  ├─ js/scene.js                Canvas 软体物理与绘制
│  ├─ js/platform.js             tt.* 兼容探测、分享与启动参数
│  ├─ js/ui.js                   HUD、弹层、喂食/装扮/升级
│  ├─ js/collection.js           软团手账（图鉴 + 拍立得）与 NuonuoStickers 预留钩子
│  ├─ js/stickers.js             手账贴纸台（TRAE 新建）
│  ├─ js/main.js                 启动入口与存档
│  ├─ test/                      自动化测试（见下）
│  └─ tools/                     build.cjs 构建打包、recordDemo.cjs 录屏
├─ 03DeployBuild/                 构建产物（13 文件 166,707 字节，可直接上传/部署）
├─ 04ReleaseAssets/
│  ├─ Nuonuo-Pinch.zip            发布用 zip（49,018 字节，≤ 8 MB，包内全 ASCII 文件名）
│  ├─ publishIcon300x300.png         抖音互动空间发布图标
│  ├─ screenshots/                26 张 2x 清晰成品截图（含贴纸台 25、贴纸小盒 26）
│  ├─ demoVideos/                 Nuonuo-PinchRemakeDemo.mp4（1 分 10 秒重制版）与 Nuonuo-PinchDemo.mp4（33.2 秒旧版试玩录屏）
│  ├─ videoCovers/                竖版 3:4、横版 4:3 视频封面
│  ├─ proofs/                     发布证明截图
│  ├─ traeTaskStickerStudio.md       V3 增量任务书（整段可粘贴给 TRAE）
│  ├─ traeEvidenceChecklist.md              真实 TRAE 截图/记录采集规范与打码记录（已完成）
│  ├─ traeCreationRecord.md             参赛帖第三部分（已按真实 TRAE 会话填写）
│  ├─ traeSessionScreenshots/     原图 original/ 14 张 + 发布打码版 public/ 14 张 + 截图索引与打码说明
│  └─ communityPostAndVideoCopyDraft.md       B1 帖子 + B2 视频文案（TRAE 部分已填真实材料）
└─ 05ExecutionReport.md                  本轮交付清单、测试结果、限制与后续步骤
```

## 三、本地运行与测试

直接用浏览器打开 `03DeployBuild/index.html`（或 `02Prototype/index.html`）即可离线试玩。

在 `02Prototype` 目录下执行测试（PowerShell）：

```powershell
# 1) 核心逻辑单测（15 项）
node test\coreTest.cjs

# 2) 文案与规范合规自检（18 项）
node test\compliance.cjs

# 3) 端到端全流程（Edge，97 项，约 45 秒，含 16 秒静置测试）
$env:NODE_PATH = "C:\Users\Doro\AppData\Roaming\npm\node_modules\@playwright\cli\node_modules"
node test\e2e.cjs

# 4) 软团手账契约验收（38 项）
$env:NODE_PATH = "C:\Users\Doro\AppData\Roaming\npm\node_modules\@playwright\cli\node_modules"
node test\collectionAcceptance.mjs

# 5) V3 手账贴纸台验收（31 项，TRAE 完成后已通过）
$env:NODE_PATH = "C:\Users\Doro\AppData\Roaming\npm\node_modules\@playwright\cli\node_modules"
node test\stickersAcceptance.mjs

# 6) 构建与打包（同步 03DeployBuild + 生成 Nuonuo-Pinch.zip）
node tools\build.cjs

# 7) 重录演示视频
$env:NODE_PATH = "C:\Users\Doro\AppData\Roaming\npm\node_modules\@playwright\cli\node_modules"
node tools\recordDemo.cjs
```

官方互动空间校验器（`h5-validator` 在本机 Agent 工作区的 interactive-space Skill 目录内）：

```powershell
$h5 = "C:\Users\Doro\AppData\Local\Doubao\User Data\Default\.doubao\agent_mode\workspace\.sessions\38461252090877954\agents\m_0cwrzND2Tzw\interactive-space-skill\interactive-space\scripts\h5-validator"
node $h5 --required index.html --max-size 8388608 "..\03DeployBuild"
node $h5 --required index.html --max-size 8388608 "..\04ReleaseAssets\Nuonuo-Pinch.zip"
```

## 四、当前状态（2026-12-20 晚）

| 项 | 状态 |
| --- | --- |
| 核心互动 + 软团手账（V1.5） | 已完成，测试全部通过 |
| V3 手账贴纸台（TRAE 真实增量完成） | ✅ 已完成并留证：新建 `css/stickers.css`、`js/stickers.js`，`index.html` 仅加两行引用；TRAE 界面显示 5m15s，五项自测与官方校验器一次通过；原图 14 张 / 发布版 14 张；`traeCreationRecord.md` 已填真实内容 |
| 成品截图 / 演示视频 / 300×300 图标 / 待部署工程 / zip | 已更新：26 张截图、33.2 秒演示视频（含贴纸台）、13 文件 166,707 字节待部署工程、49,018 字节 zip；官方 h5-validator 零拦截 |
| 发布图标 / 上传 / 试玩测试 / 提审 / 社区发帖 / B2 视频与提报表单 | **待用户本人执行**（或明确确认后由助手协助）；发布证明待审核通过后补，详见 `05ExecutionReport.md` |

> 说明：本作品为原创角色「糯糯」，不蹭「小火人」IP；作品内面向用户文案不含“游戏”二字、不含英文字母与 emoji。
> 参赛帖子中「TRAE 创作记录」已基于 2026-12-20 的真实 Trae CN 会话截图与输出填写；截图发布前请使用 `traeSessionScreenshots/public/` 的已打码副本。
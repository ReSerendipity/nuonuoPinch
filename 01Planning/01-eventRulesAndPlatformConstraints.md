# 01 · 活动规则与平台约束快照

> 依据：桌面指南《TRAE抖音与WorkBuddy创作活动完全指南_2026-12-17.md》第 3 节 B1/B2；TRAE 社区原帖 `https://forum.trae.cn/t/topic/611218`；官方互动空间 Skill（本机解压目录 `interactive-space`）及 `h5-validator`。
> 时间基准：2026-12-20（周日晚）。规则以官方最新通知为准。

## 一、B1 抖音互动空间 · 社区创作（本次主投）

| 项 | 要求 |
| --- | --- |
| 截止 | **2026-12-22**；12-25 前公示发奖 |
| 发帖位置 | TRAE 社区「案例与作品」板块 |
| 标题格式 | `【TRAE × 抖音互动空间创作活动】＋作品名称` |
| 话题 | `TRAE玩转互动空间` |
| 前置硬条件 | 作品**必须通过抖音审核并上线**后才能投稿（先试玩测试 → 提审 → 上线） |
| 帖子四部分 | ① 作品介绍（名称、玩法、体验结果）② 作品展示（试玩录屏 / GIF / 演示视频任选一种，可配截图）③ **TRAE 创作记录**（TRAE 完成的功能与修改 + 开发截图/关键对话）④ 发布证明（抖音创作者中心「发布结果」截图，须保留作品名称 + 审核通过状态） |
| 选题方向 | 官方重点推荐“小火人捏捏/撸撸”软弹方向；亦可玩梗测试、休闲收集、生活工具、图像创作。**核心原则：先做好一个核心玩法，把操作、反馈、结果录清楚** |
| 奖励 | 第 1–5 名各 300 元京东卡或 Insta360 麦克风；50 名各 1500 TRAE 积分 |
| 账号边界 | 登录、上传、提审、发帖、填表等账号动作须用户本人操作或明确确认；无人工审核不得发布 |

## 二、B2 抖音互动空间 · 视频流量激励（可复用，长期有效）

| 项 | 要求 |
| --- | --- |
| 作品前提 | 必须基于**已上线**的互动空间作品 |
| 视频 | **20 秒以上、公开可见**的真实玩法视频 |
| 话题 | `#互动空间创意集结` `#TRAE玩转互动空间` |
| 锚点 | 发布页「添加标签」→「小程序」→ 搜「互动空间广场」→ 找到自己的作品 →「将此页添加到视频」 |
| 正文 | 写清 TRAE 帮你完成了什么（哪些玩法、功能或改动），可补充亮点/教程 |
| 提报表单 | `https://bytedance.larkoffice.com/share/base/shrcnKKohtksvBFElIXVya2a7kb`（抖音视频链接 + 发布前事项确认） |
| 激励 | 平台优质视频最高 5 万次曝光 DOU+；TRAE 首期择优 100 个作品各 100 DOU+（额度投完为止） |

> B2 三要素缺一不可：已上线作品 + 公开可见视频 + 挂载作品锚点。本作品的 30 秒演示视频已按“真实操作录屏”准备，上线后可直接发布并挂锚点（文案见 `04ReleaseAssets/communityPostAndVideoCopyDraft.md`）。

## 三、抖音互动空间平台硬约束（官方 Skill / h5-validator）

### 3.1 产物与包

- 单个 `index.html`，或根目录含 `index.html` 的 zip；大小 ≤ **8,388,608 字节**（约 8 MB）。
- 包内文件名、目录名、zip 名仅允许 ASCII 英文、数字、下划线、连字符（`nuonuoPinch.zip` 符合）。
- 发布需 zip + **300×300 图标**。
- `<title>`、页面主标题、抖音发布 `name` 严格一致：本作均为 **捏捏糯糯**。

### 3.2 纯离线与禁用项

- 禁止 `fetch` / `XMLHttpRequest` / `WebSocket` / `EventSource` / `iframe` / `window.open` / `location.href`。
- 禁止任何外链、CDN；源码内不得出现 `http://`、`https://`、`//` 字符串（内联 SVG 不写 `xmlns`）。
- 禁止：`eval`、`new Function`、字符串定时器、Service Worker、`alert/confirm/prompt/print`、`a[download]`、`document.cookie`、`document.referrer`、`innerHTML/outerHTML/insertAdjacentHTML/document.write`、`onXXX` 内联事件、原生定位/剪贴板/媒体采集。
- 交互一律 `addEventListener` + `createElement` + `textContent`；弹层自绘 `.screen`，同一时刻仅一个 `.screen.active`。

### 3.3 文案与体验

- 面向用户文案**禁止“游戏”二字**；纯简体中文，不含英文字母、外文、emoji（数字与中文标点可用）。
- 竖屏优先、触控安全区、双端适配（320 宽小屏不横向溢出，桌面居中不破版）。
- `tt.*` 使用须低版本兼容探测 + 错误码兜底；`tt.shareAppMessage` 必须在点击手势的同步调用栈里。

### 3.4 发布链路（MCP，须用户确认）

- MCP：`interative_content_mcp`（`https://vcreate.douyin.com/mgplatform/api/apps/interact_content/mcp`，OAuth 2.1）。
- 工具：`get_upload_token` / `modify_game_app` / `submit_audit_game_app` / `query_game_app_list`。
- 参数：`biz_id=3`（互动空间）、`biz_platform_type=1`、`package_type=1`、`screen_direction=1`（竖屏）。
- 状态：1 草稿 / 2 审核中 / 3 拒绝 / 4 上线 / 5 下线。
- 创建、更新、提审均须用户明确确认；未报名权限错误会提示报名链接（默认 `https://bytedance.larkoffice.com/share/base/form/shrcnEyRfMORxiHJj2BReaBF0Ys`）；平台管理页 `https://vcreate.douyin.com/console/interaction/`。
- **本轮未调用上述任何账号/发布接口**，只在本地生成可上传的 `03DeployBuild/` 与 `nuonuoPinch.zip`。
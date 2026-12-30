# 第九夜：长廊突围 · TapTap Play 轻量试玩版

**线上入口**：<https://play.taptap.com/p/uwmbfv-ninth-night-gallery-breakout>  
**平台 ID**：`u-89fzshy7b7` · code `uwmbfv` · 线上快照 `11b8c04ca24db8f12ba1`

> 这是《第九夜》的 **TapTap Play 平台适配试玩切片**，不是仓库根目录那个 471 MB 的 R17 完整 WebGL2 单文件。完整版见 [GitHub Pages 在线体验](https://nurburgring-zhang.github.io/ninth-night/) 与 [R17 Release](https://github.com/Nurburgring-Zhang/ninth-night/releases/tag/v17.0.0-r17)。

## 为什么需要单独的适配版

TapTap Play 的信息流游戏在受限 iframe 沙盒中运行：平台要求游戏自动演示、点按接管、发送 `ready` 与每秒状态心跳、通过平台存储保存、暂停时停止绘制，并限制初始包体与单文件体积。R17 附件是一个 471 MB 的离线 WebGL2 单文件，超过平台单文件 8 MB / 整包 32 MB 的限制，也没有沙盒适配与信息流自动演示，因此不能直接上传。

本目录是在 **不改动、不缩小 R17 原发行文件** 的前提下，为 TapTap Play 从零编写的独立轻量试玩，沿用《第九夜》的青铜车马馆、黑帆海盗与木箱/火箭的玩法母题。

## 玩法

- 俯视单房间生存射击：角色自动瞄准并开火，玩家负责走位、关键时刻闪避与火箭清场。
- **移动**：触屏左半屏拖动虚拟摇杆；桌面 `WASD` / 方向键，或鼠标在画面上按住拖动。
- **闪避**：点右下「闪避」或按 `Space`；短暂无敌，可穿过子弹与海盗。
- **火箭**：点「火箭」或按 `E` / `F`；自动瞄准最近敌群，爆炸半径内的木箱与海盗会被同时清理。
- **自动开火**：范围内最近敌人会被 K-18 自动锁定；木箱会挡住子弹，需要先打碎或绕开。
- **敌人**：持弯刀的海盗近身劈砍；火枪手保持距离、蓄力后射击；第 4 波首领「黑帆」会发射三向扇形弹幕。
- **补给**：打碎木箱或击败敌人有概率掉落生命补给与火箭充能；生命上限 100，火箭初始 2 发、上限 3 发。
- **流程**：三波海盗（4、5、7 人）→ 首领「黑帆」+ 2 名海盗 → 「黎明已至」；无论胜利或阵亡都显示战果并可直接重开。
- **自动演示**：`mode: ai` 时由游戏内 AI 实时操作同一套规则，约 17 秒打完一轮、自动重开；画面叠加虚拟摇杆、白色触点与按键按下状态，便于信息流观众一眼看懂操作。
- **接管**：`mode: human` 时按 `takeover: "fresh"` 开启一轮全新对局，保证接手即可操作。最佳战果经平台 `feedStore` 保存，自动演示不写入玩家存档。

## 文件

| 文件 | 作用 |
| --- | --- |
| `index.html` | 舞台、HUD、虚拟摇杆、闪避/火箭/结算按钮与内联样式 |
| `game.js` | 游戏循环、AI 演示、输入、平台桥接、碰撞、音效与 Canvas 绘制 |
| `xd-i18n.js` | 官方 Starter 自带的本地化辅助（未改动） |
| `locales/zh-CN.json` / `locales/en.json` | 简体中文与英文的完整标题、简介、玩法、操作和 UI 文案 |
| `game.json` | 平台配置与模型署名 |
| `cover.webp` | 600×800 封面，取自本切片自动演示第 3 波的实机画面 |

无外部请求、无 CDN、无图片字体等运行时资源；全部图形由 Canvas 2D 代码绘制，音效由 WebAudio 实时合成。

## 本地验证

```powershell
# 需要 Node 18+；质量自检另需 Chromium 与 playwright-core（可通过 XD_QUALITY_PLAYWRIGHT / XD_QUALITY_BROWSER 指定）
node ..\tools\taptap-play.mjs check . --json
node ..\tools\taptap-play.mjs dev . --port 8795        # 本地真实沙盒预览
node ..\tools\taptap-play.mjs quality . --quick --json
```

本次实测结果：

- `check`：退出码 0，**0 个阻断项**；7 个文件、161,739 字节；初始传输估算约 59.7 KB（上限 1.5 MB）。
- 真实沙盒预览：Demo 第 1 轮约 17 秒获胜并重开，第 2 轮约 35 秒再次获胜；无页面异常；点击「开玩」后立即进入人类新局，指针拖动、火箭、空格、结算与「再次行动」均实测生效。
- `quality --quick`：退出码 0；`consider = 0`；首帧在 `run` 后约 21 ms 出现画面，输入确认延迟 0–10 ms，暂停后主线程繁忙度约 1%。报告剩余的一条自动 `fix` 为 `errors.runtime: navigator.serviceWorker … sandboxed`；同版本官方 Starter 模板在相同环境复现同一条报错，来源是本地自检宿主注入而非本游戏代码（本游戏未访问 `serviceWorker`）。因此不宣称 `reviewWouldSendBack = 0`，完整记录见 [`../evidence/taptap-play-quality.json`](../evidence/taptap-play-quality.json)。
- 未申请平台「推荐 / For You」，仅发布社区直达链接；未做真机与真实信息流投放验证。

## 模型署名

`game.json` 中 `devModel` 与 `modelCredits` 均为 `deepseek-v4-flash`，角色 `original`，负责本切片的玩法设计、代码、Canvas 绘制、合成音效与中英文文案。未提供 Token 用量计数（环境未暴露计费计量），因此没有编造 `usage` 数字。

## 与完整 R17 的边界

- 本目录只有 2D 俯视切片；完整 R17 的第一人称 3D、九层关卡、15 把枪、实时光影、600 幅展品画作、十套原创配乐与 8K 摄影不在本切片中。
- 本切片只复用《第九夜》的题材、角色名称与玩法母题；代码、音效、图形均为本切片新写，未复制 R17 源码或二进制素材进平台包。
- 如需继续更新线上版本，请先使用 `taptap-play pull .` 同步，再改代码、重新验证并发布。

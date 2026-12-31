<div align="center">

<img src="media/screenshots/01-title.jpg" alt="第九夜 · NINTH NIGHT R19 标题画面" width="100%">

# 第九夜 · NINTH NIGHT

### R19 — 单人第一人称战役 · 生存射击 · WebGL 2

九层海上孤堡，十四处花径与海堤。十首原创组曲，十五把可选枪械，一间真的会被打碎的展厅。

[![在线游玩](https://img.shields.io/badge/PLAY%20ONLINE-R19-e6b574?style=for-the-badge&labelColor=07141c)](https://nurburgring-zhang.github.io/ninth-night/)
[![离线单文件](https://img.shields.io/badge/DOWNLOAD-471%20MB%20HTML-8fd8d2?style=for-the-badge&labelColor=07141c)](https://github.com/Nurburgring-Zhang/ninth-night/releases/tag/v19.0.0-r19)
[![视频](https://img.shields.io/badge/WATCH-战斗与破坏-ef7b5a?style=for-the-badge&labelColor=07141c)](media/ninth-night-combat-destruction.mp4)

[**进入在线体验页**](https://nurburgring-zhang.github.io/ninth-night/) · [**直接开始游戏**](https://nurburgring-zhang.github.io/ninth-night/play/) · [**下载 R19 离线 HTML**](https://github.com/Nurburgring-Zhang/ninth-night/releases/tag/v19.0.0-r19) · [**观看战斗破坏视频**](media/ninth-night-combat-destruction.mp4)

> **当前发布**：GitHub Pages 在线版与 Release 离线版已更新到 **R19**（BUILD 19.00），R17 保留为[上一版 Release](https://github.com/Nurburgring-Zhang/ninth-night/releases/tag/v17.0.0-r17)。[TapTap Play 轻量试玩版《第九夜：长廊突围》](https://play.taptap.com/p/uwmbfv-ninth-night-gallery-breakout) 同步更新到快照 `645fa06799d57720a09a`，加入「长廊 → 花径晨露 → 海堤夜潮」三段主题夜色；它仍是独立的 2D 俯视切片，**不是** R19 完整版，也不含完整的 3D 花径与海堤外景。

</div>

---

## 立即游玩

| 入口 | 地址 | 说明 |
| --- | --- | --- |
| **在线体验页** | <https://nurburgring-zhang.github.io/ninth-night/> | 落地页：R19 实机截图、花径与海堤外景、战斗破坏视频、操作说明与下载 |
| **在线直接游玩 R19** | <https://nurburgring-zhang.github.io/ninth-night/play/> | 与 R19 附件逐字节一致的完整单文件，在浏览器中直接运行 |
| **离线单文件 R19** | [Releases · v19.0.0-r19](https://github.com/Nurburgring-Zhang/ninth-night/releases/tag/v19.0.0-r19) | 下载 `NinthNight-R19.html`，断网双击即可游玩 |
| **上一版 R17** | [Releases · v17.0.0-r17](https://github.com/Nurburgring-Zhang/ninth-night/releases/tag/v17.0.0-r17) | 旧版离线文件保留；在线入口已切换到 R19 |
| **TapTap Play 试玩** | <https://play.taptap.com/p/uwmbfv-ninth-night-gallery-breakout> | 《第九夜：长廊突围》— R19 主题夜色版轻量 2D 俯视切片（约 166 KB），自动演示、触屏与键鼠可玩 |
| **GitHub 仓库** | <https://github.com/Nurburgring-Zhang/ninth-night> | 源码、测试、站点、取证材料与构建说明 |

> **关于首次加载**：R19 把代码、600 幅馆藏图像、模型、贴图与 10 套配乐全部封在一个 HTML 里，共 **471,393,188 字节（约 471 MB）**。在线版需要先下载完整文件；R19 将预热带按字节量与主线程耗时分批，并在低内存或软件渲染环境限制首批房间数量，但首次载入仍可能需要较长时间，请预留时间并在加载完成前不要关闭页面。推荐使用开启硬件加速的桌面浏览器、支持 WebGL 2 与独立显卡。

### 版本与校验

| 项目 | 值 |
| --- | --- |
| 项目名 | 第九夜（NINTH NIGHT） |
| 版本 | **R19** / BUILD 19.00（基线 R18「花径与海堤」） |
| 发行文件 | `NinthNight-R19.html` · **471,393,188 字节** |
| SHA-256 | `c9850d8f4a9204ffec71e1162725f8a0d3037bc6adf7c4b10fcf263f97e73c3f` |
| 内嵌源码包 | `nn-project`（Base64 ZIP，1,153,316 字节，SHA-256 `087f8acee00068c338abd7f18d400c988d5d0d5de35d153fb9fe5b2c7973d9c7`） |
| 源码 / 文档 / 测试 | 354 个文件（`src/` 147、`tests/` 153、`docs/` 35 及清单/工具/审计等） |
| 可从发行文件恢复的开发资源 | 731 项（600 幅画作、图标、10 首配乐、模型与贴图流） |

### 从 R17 到 R19：本次更新了什么

- **R18「花径与海堤」**：在九层战役与「城堡全景」之外加入可游的城堡内庭、花径、海堤、岛岸、瀑布与山谷。新增 14 种花卉（单花直径 9–105 毫米，近景模板合计约 51,070 朵）、庭院 14 个陈设点与外海 30 座石座；所有新增景物与城堡共用岸线、地表高度与水体质感。九层室内也继续补充机械铭牌、釉面与金属高光、屏风铰链、织物缝边、书脊、盆景与花器细节，原有碰撞与破坏流程继续生效。
- **R19 启动与穿门**：把室外、角色与武器等预热工作分批提交，按字节量与主线程耗时切片；低内存/软件渲染环境限制首批房间数量与贴图数量；穿门前后优先预取两端房间与即将进入的可见空间，反向返回时优先复用缓存；不通过自动降低贴图来掩盖显存压力。
- **R19 画面与反馈**：题匾加入九种楼层题字、金属饰边、双侧花押与印章；挂画背板、角花与镶边合入原画框网格；按物体类型补充局部遮蔽、方向深度、原始法线与材质响应；开火点跟随武器骨骼，并限制贴墙时把光源放到墙后。主菜单新增「R19 开发审计」入口，可直接在游戏内查看各项验收目标、实测结果与仍待验证的部分。
- **R19 已知开放项**：`audit19.json` 明确把同一块独立显卡上的三次冷启动/穿门急转、超过 50 ms 的长帧排查，以及暗部层次、远景陈设延迟、雨夜逆光、攻击特效叠加与 8K 导出留给下一轮；本仓库不把这些项目宣称为已验收完成。

### TapTap Play 上架的是哪一版？

TapTap Play 的信息流游戏运行在受限沙盒中，要求自动演示、点按接管、状态心跳、平台存储，并限制单文件不超过 8 MB、整包不超过 32 MB。R19 附件为 471 MB 的完整单文件，不能直接上传到该平台；上线的 [《第九夜：长廊突围》](https://play.taptap.com/p/uwmbfv-ninth-night-gallery-breakout) 是同一世界观下独立编写的轻量 2D 俯视射击切片。随 R19 发布，切片同步更新了与新作主题呼应的三段俯视场景（仅视觉与波次横幅，不改变规则、数值与判定）：

- 单房间俯视射击：自动瞄准开火，拖动 / `WASD` 走位，`Space` 或「闪避」穿过弹幕，`E` 或「火箭」引爆木箱与敌群。
- 三波海盗 + 首领「黑帆」，击倒黑帆即过关；木箱可被双方火力打碎并掉落生命或火箭补给；胜利/失败后可立即重开，最佳战果经平台存储保存。
- 信息流内自动演示约 17 秒完成一轮并自动重开；点按接管时开启一轮全新的可玩对局，约 1 秒内可操作。
- **R19 场景更新**：第 1 波「长廊」为原来的青铜车马馆；第 2–3 波「花径晨露」加入青绿晨光、苔色、五瓣小花与飘落花瓣；首领战「海堤夜潮」变为青蓝月色、右上小月、流动潮线与浪沫光点，首领横幅同步更新；封面也换成更新后的花径实机画面。
- 7 个文件、166,140 字节，首次传输估算约 60.6 KB，无外部 CDN；当前线上快照 `645fa06799d57720a09a`（`live`，平台快照检查 `passed`，在原游戏 `u-89fzshy7b7` 上更新，未新建重复游戏）；上一快照 `11b8c04ca24db8f12ba1`。
- 更新后本地真实沙盒预览：Demo 两轮分别约 19 秒、17.5 秒获胜并自动重开，无页面异常；点击「开玩」后人类新局可拖动、发射火箭、结算并重开。`check` 0 阻断；`quality --quick` 退出码 0，`consider = 0`，`demoCheck` 4 项 met / 0 项 attention，仍仅余官方 Starter 也可复现的自检宿主 `serviceWorker` 注入报错。
- 适配版源码与平台说明见 [`taptap-play/README.md`](taptap-play/README.md)，自检摘要见 [`evidence/taptap-play-quality.json`](evidence/taptap-play-quality.json)，上线回执见 [`evidence/taptap-play-publish.json`](evidence/taptap-play-publish.json)；R17 版记录保留为同目录 `*-r17.json`。

---

## 游戏简介

> 暴雨锁住海面，九层展馆在孤堡里次第亮起。你是林舟，循着失踪妹妹的呼救，穿过万国城的九夜回响——如今，长廊之外的花园与海堤也已开放。

《第九夜》是一款可以离线运行的中文单人第一人称射击游戏。战场是一座名为**万国城**的海上博物馆：从「群像长廊」的古典雕塑与油画开始，一层层走过夜宴厅、工场、乐园、书院、剧场、总部、秘藏与寝宫，最后在天台登上救援直升机「海燕号」。

每一层都有新的展厅主题、新的敌人编成与首领。你需要在陈设与廊柱之间找掩体、听声辨位、管理弹药并选择路线。最特别的是，这里的大部分展厅不是不可动的布景：木柜、木障、石雕、展柜玻璃、陶瓷、纸张与织物都有各自的耐久、碎裂方式与残骸，子弹可以先把木板打出孔洞再穿过去，火箭弹则能把一整片展陈掀翻在地。

### 九层行动

| 层 | 主题 | 守关首领 | 原创组曲 | 主要音色 |
| --- | --- | --- | --- | --- |
| 01F | 群像长廊 | 黑帆 | 铜像初醒 | 新古典轻音乐、抒情弦乐 |
| 02F | 万国夜宴 | 屠夫 | 银烛盛宴 | 室内流行乐、圆舞曲 |
| 03F | 机心工场 | 铆钉 | 齿轮脉冲 | 工业电子、节奏弦乐 |
| 04F | 不夜乐园 | 纠察长 | 霓虹不眠 | 合成器流行乐 |
| 05F | 失语书院 | 删改者 | 无言之卷 | 暗色浪漫主义交响 |
| 06F | 留声剧场 | 领唱 | 绯幕挽歌 | 哥特与巴洛克管弦乐 |
| 07F | 越洋总部 | 执行官 | 越洋暗流 | 电子低音、碎拍 |
| 08F | 千宫秘藏 | 空冠侍卫 | 空冠重铸 | 旋律重金属、哥特交响 |
| 09F | 众梦寝宫 | 僵尸王 | 九夜终焉 | 金属、哥特、交响、暗色电子 |
| RF | 天台 · 撤离 | 登机撤离 | 海上破晓 | 登机后一次性播放的尾声 |

### 花径与海堤 · 十四处观景

主菜单进入「城堡全景」，模型加载后点「入园」。用 `[` `]` 或右侧「下一景」前后切换，`0` 或 `G` 返回全景；拖动旋转、滚轮缩放。十四处观景位依次为：

**听泉亭 · 亭上听泉 · 玉璧莲座 · 白鹤亮翅 · 双耳青花尊 · 星轨 · 花径晨露 · 莲前春色 · 潮汐竖琴 · 孔雀开屏 · 逐浪金帆 · 海堤藏珍 · 瀑下听潮 · 溯源**

在战役中，内庭的窗会看到同一座花园，外窗朝向岛岸与瀑布；天台撤离使用同一套空间坐标。另有九层室内题匾、挂画装裱、局部遮蔽与材质响应在 R19 中继续细化。

### 核心特色

- **九层孤堡，一场完整的撤离**：每层 140 个编号分区，12 米见方的分区以宽拱、折角与交错门洞相连；击败首领后返回蓝色升降台，第九夜之后在天台靠近「海燕号」互动登机。
- **十四处花园与山水观景**：从内庭花径、莲池玉璧、青铜竖琴到孔雀、瀑布、海堤石座与溯源河谷；14 种花卉按花茎、花径、花瓣与叶形分别建模，远景自动合并细节。
- **十五把枪，四个槽位**：每个战斗楼层有三座蓝色悬挂武器架，按 `1–4` 把任意型号装入槽位。旧枪保留剩余弹药，同一把枪换位时弹匣与备弹一起移动。
- **九位机制不同的首领**：连发、横移、护甲、折返、蓄力、增援、召唤……每一层都要求不同的走位与换弹时机。
- **材质化的破坏系统**：木作、石材、金属、玻璃、陶瓷、纸张与织物有各自的碎裂表现；破片受重力、墙面反弹、堆叠与承重关系约束，可以继续打穿、翻越或踩上去。打碎灯具会让房间变暗。
- **会观察与倾听的敌人**：守卫依赖视线与听觉，枪声、疾跑、换弹与玻璃碎裂都会被听见；失去目标后，他们会去你最后暴露的位置搜索。
- **记录仪、摄影与审计**：`F6` 进入摄影模式，可单击对焦、拖动取景、滚轮变焦；`F8` 显示实时帧时间与渲染负载；主菜单「R19 开发审计」列出 24 项验收目标与实测记录。设备允许时可分块输出 7680 × 4320 静帧。
- **十套原创器乐组曲**：每层一套，含探索、追击、首领战三个可循环乐段，共 48 kHz 立体声 MP3，随单文件离线提供；设置内可按层试听。

#### 十五把枪械

| 类别 | 型号 |
| --- | --- |
| 卡宾枪 | K-18 · AR-42 游隼 · CX-24 斥候 |
| 冲锋枪 | V-36 · W-50 蜂群 · KX-28 雨燕 |
| 手枪 | P-9 · H-7 白犀 · TX-22 夜莺 |
| 霰弹枪 | S-6 · H-4 破城 · SP-10 狩猎 |
| 重机枪 | G-90 海狮 · MT-120 铁卫 · HX-72 雷神 |

---

## 实机画面

以下画面均由 **R19 引擎实时渲染**，来自本次重建与取证运行（非概念图、非后期拼接）。点击体验页中的图片可放大查看。

### 01 · 标题画面

<img src="media/screenshots/01-title.jpg" alt="R19 标题画面：暴雨与海浪中的海上孤堡，救援直升机掠过城堡上空，右下角有 R19 开发审计按钮" width="100%">

*R19 标题画面。菜单包含开始行动、九层藏品录、行动档案、城堡全景与游戏设置；右下角可直接打开「R19 开发审计」。*

### 02 · 第一层入口 · 青铜车马馆

<img src="media/screenshots/02-exploration.jpg" alt="第一层青铜车马馆：第一人称持 K-18 卡宾枪，面前是石雕、木柜、武器架与拱廊" width="100%">

*真正的第一层出生点：石雕、木柜、蓝色武器架、拱廊与指向下一道门的金色菱形。HUD 左侧为本层小地图，右下为当前武器与弹药。*

### 03 · 举镜交战

<img src="media/screenshots/03-firefight.jpg" alt="举镜瞄准海盗守卫的瞬间：瞄准镜中有金色枪口焰，左侧生命值为 93" width="100%">

*举镜下的 K-18：准星中是海盗守卫，枪口焰在瞄准镜里亮起。首发射击命中胸口，守卫生命从 65 降到 31；HUD 生命值从 100 降到 93。*

### 04 · 火箭弹爆破

<img src="media/screenshots/04-rocket-explosion.jpg" alt="火箭弹在展厅中爆炸：橙黄色火球升腾，石雕与木板碎片被抛向空中" width="100%">

*一枚火箭弹直接命中木质掩体：爆炸冲击波同时掀翻木作、石雕、展柜与台面小件，屏幕边缘出现受击红晕。*

### 05 · 余波

<img src="media/screenshots/05-aftermath.jpg" alt="爆炸后的展厅：破碎的石雕基座、木框和散落板件堆在地板上" width="100%">

*爆炸结束后，残骸留在地板上继续碰撞、滑动和堆叠。没有“一键清理”，也没有把布景换回完好状态。*

### 06 · 花径晨露（R18 起新增观景位）

<img src="media/screenshots/06-garden-path.jpg" alt="花径晨露：近景红色郁金香、羽扇豆与水仙，中景亭子与鹿形雕塑，背景为万国城拱窗" width="100%">

*从「城堡全景 → 入园」进入的第 7 处观景位。近景模板按品种布置郁金香、羽扇豆与水仙，花园的同一片区域也会在战役内庭窗外出现。*

### 07 · 潮汐竖琴

<img src="media/screenshots/07-tide-harp.jpg" alt="潮汐竖琴：内庭水畔的青铜卷边竖琴、琴弦与弦柱，背景有树木、亭台与城堡拱窗" width="100%">

*青铜卷边、琴弦、弦柱与青色釉面，位于内庭水畔。*

### 08 · 孔雀开屏

<img src="media/screenshots/08-peacock.jpg" alt="孔雀开屏：蓝绿色孔雀展开层层尾翎，立于海堤石座，背后是山崖瀑布与海面帆船" width="100%">

*三层尾翎、眼斑、颈羽与冠羽；背景是山崖瀑布、海堤石座与帆船。*

### 09 · 溯源

<img src="media/screenshots/09-citadel-estuary.jpg" alt="溯源：从高山湖与河谷上方俯瞰万国城北侧，城堡建筑群、瀑布、青色水道与山体相连" width="100%">

*从高山湖回望城堡北侧：岛屿、山谷、水体与建筑群共用同一片岸线与高度场。*

---

## 战斗与破坏视频

[![R19 战斗与破坏实机视频预览](media/combat-destruction-preview.gif)](media/ninth-night-combat-destruction.mp4)

> **点击上方动图或右侧链接观看完整 MP4：** [`media/ninth-night-combat-destruction.mp4`](media/ninth-night-combat-destruction.mp4)  
> 也可在 [在线体验页](https://nurburgring-zhang.github.io/ninth-night/#video) 直接播放。

| 项目 | 实测值 |
| --- | --- |
| 时长 / 帧率 | 10.43 秒 · 30 fps · 313 帧 |
| 分辨率 / 编码 | 1280 × 720 · H.264 · AAC 音频 · MP4 |
| 文件大小 | 11,641,562 字节（约 11.1 MiB） |
| 配乐 | 第一层原创组曲《铜像初醒》第二乐段节选，带淡入淡出 |
| 渲染环境 | Firefox 无头模式（Playwright）；WebGL 报告为 ANGLE NVIDIA GeForce GTX 980 D3D11 |
| 截图与视频来源 | R19 源码 + 从 R19 发行文件还原资源的测试构建（仅多出 `__TEST__` 调试钩子） |

### 视频里发生了什么

| 时间 | 画面与实际游戏状态 |
| --- | --- |
| 0:00 – 0:02.6 | 从第一层入口视角扫过展厅，转向窗边的海盗守卫 |
| 0:02.9 | K-18 第一发命中胸口，守卫生命 65 → 31；玩家生命 100 → 93（被守卫击中一次） |
| 0:03.5 | 第二发命中，守卫倒下，`击杀 = 1`，`命中 / 射击 = 2 / 2` |
| 0:03.6 – 0:05.2 | 击杀后的短暂停留，转向木质掩体 |
| 0:05.6 | 使用火箭筒（`Game.useGadget('rocket')`），道具计数 2 → 1 |
| 0:05.9 | 爆炸命中：`broken` 从 0 升到 22、`shattered` 升到 3、`moved` 升到 26；玩家被近距爆炸波及，生命 93 → 59 |
| 0:06.0 – 0:10.4 | 慢移镜头查看废墟；破片继续下落、碰撞、堆叠，最终 `debrisSpawned = 471`，同时活跃峰值 288 片 |

**整段取证汇总（来自 [`media/capture-meta.json`](media/capture-meta.json)）：**

- 玩家开火 **3 发**，命中 **2 发**，击倒 **1** 名守卫（第三发为火箭筒，计入 `shots` 但不计入枪械命中）
- 玩家生命 **100 → 59**（守卫命中一次，火箭近距爆炸自伤）
- 被破坏陈设 **22 件**（全部发生在火箭爆炸后，0 件在之前交手中被击坏）；被掀翻或移位 **26 件**；玻璃类物件碎裂 **3 件**
- 破片累计生成 **471 片**，同时活跃峰值 **288 片**
- 取证逐帧计数：`debrisActive` 在爆炸后数帧达到 288，随后随破片沉降逐步回落

### 取证说明（请先读）

这段视频证明的是**真实战斗与破坏规则在 R19 引擎里实际运行**，不是完整通关录像，也不是实时帧率测试：

1. **取景为测试编排，不是自然游玩录像。** 取证使用 R19 源码构建的 `__TEST__` 测试版本（`window.lab` 调试钩子），与发行版的区别只在调试入口；资源、渲染、武器、伤害、AI、物理与音乐代码相同。为了让 10 秒内能稳定看到交战与爆破，测试把首层其余 59 名敌人标记为已击倒，将 1 名海盗守卫放到起始展厅窗边，并把玩家放回真正的第一层出生点、重置生命与弹药。
2. **镜头与输入是脚本驱动的真实调用。** 镜头朝向由逐帧脚本控制；射击经真实 `input.shoot` 与 `game.step`，守卫按真实 AI 视线、开火与伤害规则行动，火箭弹经真实 `Game.useGadget('rocket')` 发射并走完整弹道与爆炸，不使用预设动画或合成特效。
3. **逐帧录制。** 以固定 30 fps 时间步推进 313 帧并逐帧保存画面，再用 FFmpeg 编码；因此**不能据此推断真机帧率**。片中的配乐是游戏内置原创组曲；由于逐帧截图不采集声卡输出，视频**没有人声、枪声与爆炸的原声**，也没有另行合成假枪声。
4. **只证明这一段。** 这次取证验证了首层 HUD、瞄准、守卫发现与还击、伤害、生命、死亡、武器计数、火箭弹、材质碎裂、残骸碰撞与配乐资源加载；没有在这次取证里完整通关九层，也没有在浏览器中逐一试射全部 15 把枪或走完全部 14 处观景位（外景另行截图）。

---

## 操作说明

### 键盘与鼠标

| 动作 | 按键 |
| --- | --- |
| 移动 / 疾跑 / 蹲伏 | `W` `A` `S` `D` / `Shift` / `C` |
| 跳跃、翻越或跳下 | `Space`（蹲下时对可承重平台使用可登上） |
| 左右探身 | `Q` / `E` |
| 射击 / 举镜瞄准 / 屏息 | 鼠标左键 / 鼠标右键 / 举镜时按 `Shift` |
| 换弹 / 切枪 | `R` / `1–4`、`Tab`、滚轮 |
| 从武器架取枪 | 靠近并抬头瞄准实物，按 `1–4` 装入对应槽位 |
| 手雷 / 火箭弹 / 诱饵雷 | `5` / `6` / `7`（或鼠标中键投手雷） |
| 互动 / 战术灯 | `F` / `V` |
| 贴靠 / 卧倒 / 格挡 / 近战 | `T` / `B` / 按住 `G` / `X` |
| 闪避 / 跳跃 | `Z` 配合 `A` 或 `D` / `Space` |
| 楼层地图 / 行动档案 | `M` / `I` |
| 摄影模式 / 实时性能 / 暂停 | `F6` / `F8` / `P` 或 `Esc` |
| 全景观景：上一景 / 下一景 / 返回全景 | `[` / `]` / `0` 或 `G`（也可点右侧「下一景」） |
| R19 开发审计 | 主菜单右下角「R19 开发审计」 |

浏览器无法锁定鼠标指针时：按住鼠标左键拖动，或用方向键转向；按住鼠标左键或 `Y` 射击。完整键位与机制说明也可在游戏内暂停菜单的「操作说明」中查看。

### 触屏

- 左下虚拟摇杆移动，推到底疾跑；滑动空白区域或按住「射击」键转向并射击。
- 右侧按键提供射击、瞄准、切枪、装填、互动、左探、右探、蹲伏与屏息。
- 点「战术」切换为闪避、卧倒、格挡、贴靠、近战、攀越、登上等动作；点武器信息卡上的槽位可把悬架武器装入枪位。
- 手雷、火箭弹、诱饵雷按钮可直接使用。
- 城堡全景的观景工具条在触屏下提供放大、缩小、复位、环绕与「入园 / 下一景」按钮。

### 存档与备份

进度与设置写入当前浏览器的本地存储，不同浏览器、隐私窗口、文件路径或访问地址可能彼此隔离。r18 的 9 个旧存档槽保留迁移，R19 继续验证换枪、读档与楼层连续性。主菜单「行动档案 → 备份与恢复」可把当前进度导出为 JSON，或在另一路径下预览后恢复；恢复会替换最近存档，并取已开放楼层与已收集档案的并集。

---

## 工程结构与复现

### 一个单文件，也是一份可还原的工程

发行版 HTML 里有一段 `<script type="application/zip" id="nn-project">`，装着完整的源码、文档、测试、清单与 `tools/index19.json`。其余二进制素材（600 幅 JPEG、图标、10 首 MP3、73 个 GLB、47 张贴图/HDRI 等）按页面编码分块存放。`tools/restore19.py` 会按清单把 **731 项资源逐项恢复并校验 SHA-256**，之后就能用锁定的 npm 依赖重新构建出与 R19 发行文件**逐字节相同**的 HTML。

本次在 Windows、Node **v25.2.1**、npm **11.18.0**、Python 3.12 下实测：

```text
python -X utf8 tools/restore19.py release/NinthNight-R19.html
Verified and restored 731 assets

npm ci --no-audit --no-fund
added 3 packages in 1s

OUT=... node build.mjs
Built ...rebuilt-R19.html 471393188

R19 附件    SHA-256: c9850d8f4a9204ffec71e1162725f8a0d3037bc6adf7c4b10fcf263f97e73c3f
重建产物    SHA-256: c9850d8f4a9204ffec71e1162725f8a0d3037bc6adf7c4b10fcf263f97e73c3f
→ 完全一致（471,393,188 字节）
```

`tests/verify.mjs`（`OUT=release/NinthNight-R19.html`）退出码 0：

```text
PASS 10 embedded suites
PASS 120 channels 416 pages 282798241 raw bytes
PASS combat reports, 600 embedded artworks, artwork, 9 distinct tactic labels, prop bounds, offline asset URLs and release checks.
c9850d8f4a9204ffec71e1162725f8a0d3037bc6adf7c4b10fcf263f97e73c3f
```

### 从头复现

前置条件：Node.js 22 或更高（本次用 Node 25.2.1 验证）、Python 3（仅用于恢复资源）、Git。建议在全新目录操作，避免覆盖已有改动。

```powershell
git clone https://github.com/Nurburgring-Zhang/ninth-night.git
cd ninth-night

# 1. 把 R19 Release 资产放到 release/ 目录（或使用你自己的发行文件路径）
gh release download v19.0.0-r19 --pattern NinthNight-R19.html --dir release

# 2. 从发行文件恢复全部开发资源（逐项校验 SHA-256）
python -X utf8 tools/restore19.py release/NinthNight-R19.html

# 3. 安装锁定依赖并重新构建
npm ci
$env:OUT = "rebuilt.html"; node build.mjs

# 4. 核对：应输出 471393188 字节与相同的 SHA-256
Get-Item rebuilt.html | Select-Object Length
Get-FileHash -Algorithm SHA256 rebuilt.html

# 5. 资源与发行文件校验
$env:OUT = "release/NinthNight-R19.html"; node tests/verify.mjs
```

Linux / macOS 等价命令：

```bash
python3 tools/restore19.py release/NinthNight-R19.html
npm ci
OUT=rebuilt.html node build.mjs
sha256sum rebuilt.html
OUT=release/NinthNight-R19.html node tests/verify.mjs
```

> `build.mjs` 默认直接输出 `NinthNight-R19.html`。为避免覆盖刚下载的原始文件，上面用 `OUT` 输出到 `rebuilt.html`。`tools/restore19.py` 恢复出的二进制资源目录（`assets/*.jpg`、`collection/*.glb`、`textures/*`、`music/*.mp3` 等）已被 `.gitignore` 排除，不占用 Git 仓库空间。

### 回归测试

`package.json` 的 `npm test` 调用 `bash tests/run19.sh`。本次在 Windows 上直接按 `run19.sh` 的顺序执行了 **27 个 Node 进程**，其中 **24 个退出码 0**，完整输出保存在 [`evidence/run19.log`](evidence/run19.log)。**3 个进程失败，原因不是游戏断言失败，而是 Windows 无法运行 POSIX 专用的着色器反射脚本**：

| 脚本 | 结果 | 原因 |
| --- | --- | --- |
| `frame19`、`salvageShaders14`、`inside18` | 退出码 1（未通过） | 测试经 `tests/reflect.py → tests/mesa.py` 调用 Python `resource` 模块，Windows 无该 POSIX 模块；属于测试环境限制，未计为通过 |

其余 **24 个进程全部退出 0**，包括：

| 范围 | 脚本 | 结果摘录 |
| --- | --- | --- |
| R19 专项 | `junction19`、`budget19`、`perf19`、`tactics19`、`attack19`、`exterior19`、`carving19` | 全部退出 0；`exterior19` 通过；`budget19`/`perf19` 输出实测预算与帧时记录 |
| 流式与声音 | `stream19`（`CHECK_BEAM=1` 与 `ROUTE_ONLY=1` 两种模式） | 两种模式均退出 0 |
| R18 外景与室内 | `craft18`、`botany18`、`fjord18` | 全部退出 0；植物、山水、工艺检查通过 |
| 武器与手感 | `armory17`、`guns17`、`racks17`、`score17`、`intensity17`、`fit15`、`handling15`、`quality13` | 全部退出 0；`armory17` 报告 15 把枪 × 4 槽位 = 60 次配对流程；`handling15` 覆盖 270 次换弹/逐发入膛周期 |
| 其他 | `pacing13`、`retune13`、`wreckage14`、`replay19` | 全部退出 0；`replay19` 完成三档难度全流程脚本回放 |

在有 Linux 或 WSL 的环境中，建议运行完整的 `npm test` 以补齐 3 个着色器反射测试；本次 Windows 结果不宣称 `run19.sh` 全绿。机器可读摘要见 [`evidence/build-summary.json`](evidence/build-summary.json)。

### 仓库结构

```text
.
├─ README.md                      本文件
├─ build.mjs / packing.mjs        单文件构建与资源打包计划
├─ package.json / package-lock.json  v19.0.0（esbuild 0.28.2、three 0.180.0）
├─ src/                          147 个游戏、渲染、物理、AI、外景与界面模块
├─ assets/                        画作与展品清单（JSON）；二进制图像由 restore19.py 恢复
├─ collection/ textures/ music/   模型/贴图/配乐的资源清单；二进制资源不入 Git
├─ tests/                        153 个回归、模拟、画面与浏览器测试脚本（含 run19.sh、offline19.py、tour18.py）
├─ tools/                         restore19.py、archive19.py、index19.json 等
├─ docs/                         SPEC-R17/R18/R19 等 35 份规格、设计与许可文档
├─ audit19.json / report19.mjs   R19 的开发审计数据与游戏内审计页
├─ site/                         GitHub Pages 在线体验页（落地页 + 视频 + 截图）
├─ .github/workflows/pages.yml   Release 验证 → Pages 部署工作流
├─ media/
│  ├─ screenshots/               9 张 R19 实机截图（5 张室内/标题 + 4 张花径与海堤）
│  ├─ ninth-night-combat-destruction.mp4
│  ├─ combat-destruction-preview.gif
│  ├─ poster.jpg
│  └─ capture-meta.json          313 帧 R19 取证元数据
├─ evidence/                      R19 重建、校验、回归、公网复验与 TapTap Play 记录
├─ release/                       发行说明（471 MB HTML 作为 Release 资产）
└─ taptap-play/                  TapTap Play 轻量试玩《第九夜：长廊突围》
```

### GitHub Pages 工作流

`.github/workflows/pages.yml` 由手动 `workflow_dispatch`（`--ref main`）触发。GitHub Pages 环境的保护规则只允许 `main` 分支部署，从 Release tag 触发的运行会在 deploy 步骤被拒绝（本次 R19 首次 tag 运行 `52910203940` 即因此失败，随后手动运行 `52910323047` 成功），所以工作流已移除 `release: published` 自动触发，发布 Release 后需手动运行一次：

1. 检出仓库里的 `site/`（落地页、R19 截图、视频）；
2. 用 `gh release download v19.0.0-r19` 取回 `NinthNight-R19.html`；
3. 核对字节数 `471393188` 与 SHA-256 `c9850d8f…f97e73c3f`；
4. 重命名为 `site/play/index.html`，与落地页一起打包上传；
5. 部署到 GitHub Pages，得到 `/` 体验页与 `/play/` 在线游戏。

这样既绕开了 GitHub 普通 Git 单文件 100 MiB 的限制，又保证线上运行的正是 R19 附件本身，不是重新剪裁的精简版。R17 的旧版 Release 保留，但 Pages 在线版随本流程切换到 R19。

---

## 验证记录与已知限制

### 本次已实际验证

| 验证项 | 证据 |
| --- | --- |
| 附件一致 | `D:\第九夜\NinthNight-R19.html` 与 `release/NinthNight-R19.html` 均为 **471,393,188 字节**，SHA-256 `c9850d8f…f97e73c3f` |
| 源码还原与重建 | `tools/restore19.py` 恢复 **731 项**资源；`npm ci` 后重建输出字节数与 SHA-256 与 R19 附件完全一致（[`evidence/build-summary.json`](evidence/build-summary.json)） |
| 发行文件校验 | `OUT=release/NinthNight-R19.html node tests/verify.mjs` 退出码 0，校验 10 套配乐、120 条资源通道、416 个分页、282,798,241 原始字节、600 幅画作与发行检查（[`evidence/verify-r19.log`](evidence/verify-r19.log)） |
| Node 回归 | 27 个进程中 24 个退出 0；`frame19`、`salvageShaders14`、`inside18` 因 Windows 缺少 POSIX `resource` 模块未通过，未计为通过（[`evidence/run19.log`](evidence/run19.log)） |
| 真实浏览器进入首层 | Firefox 无头 + 本地 HTTP + R19 测试构建，1280×720，画质档 1、渲染比例 1；从点击「进入万国城」到 `lab.mode === 'play'` 与 HUD 可见约 **115.9 秒**（R19 预热量较 R17 增加；R17 同条件约 51 秒） |
| 实机战斗与破坏 | 313 帧取证：真实开火 3 发、击杀 1、爆炸破坏 22 件、移位 26 件、玻璃类碎裂 3 件、累计破片 471、峰值活跃 288（[`media/capture-meta.json`](media/capture-meta.json)） |
| R18/R19 外景观景 | 同一 R19 测试构建中从主菜单进入「城堡全景」→「入园」，依次切换至 14 处观景位并保存「花径晨露」「潮汐竖琴」「孔雀开屏」「溯源」等截图；无页面异常 |
| TapTap Play 轻量版 | 更新后的切片 `live`，快照 `645fa06799d57720a09a`，平台检查 `passed`，7 文件 / 166,140 字节；本地真实沙盒两轮 Demo 约 19 秒、17.5 秒获胜并重开，人类接管/拖动/火箭/结算/再战实测通过，无页面异常；`quality --quick` 退出码 0，`consider = 0`，`demoCheck` 4 met / 0 attention；仅剩官方 Starter 同复现的宿主 `serviceWorker` 报错。本轮没有把 R19 的完整 3D 外景移植为 2D 切片内容。证据：[`evidence/taptap-play-quality.json`](evidence/taptap-play-quality.json)、[`evidence/taptap-play-publish.json`](evidence/taptap-play-publish.json) |

### 公网更新后复验（2026-12-31）

部署完成后由独立脚本 `research/verify-live.mjs`（不随仓库分发，使用 Playwright Firefox 无头）对公网实际页面复测，**13/13 项通过**，机器可读记录与截图见 [`evidence/live-verification.json`](evidence/live-verification.json)、[`evidence/live-landing.jpg`](evidence/live-landing.jpg)、[`evidence/live-play-home.jpg`](evidence/live-play-home.jpg)、[`evidence/live-play-ingame.jpg`](evidence/live-play-ingame.jpg)、[`evidence/live-taptap-play.jpg`](evidence/live-taptap-play.jpg)。

| 目标 | 公网实测 |
| --- | --- |
| GitHub Pages 体验页 | HTTP 200，标题「第九夜 · NINTH NIGHT R19 — 在线游玩」；**10 张**实机/外景图片全部加载成功；4 个 `/play/` 内链、3 个 TapTap Play 链接、`#garden` 花径新景区块、`assets/combat.mp4` 视频源均存在；1440×900 无横向溢出；控制台错误 0 |
| 公网在线完整版 `/play/` | HTTP 200；运行的是 R19 附件原版（`window.lab === undefined`、10 套配乐、600 幅画作）；导航后约 **120.6 秒**出现标题菜单，标题为「第九夜 · NINTH NIGHT R19」，菜单识别到「R19　开发审计」入口；点击设置→选画质档 1/渲染比例 1→开始→进入后约 **116.8 秒**进入第一层（全程约 **238.0 秒**）；HUD 显示「青铜车马馆 / 击败黑帆 · 41 区 / Lv.1 1 / K-18 卡宾枪」，WebGL 上下文未丢失，页面异常 0 |
| TapTap Play 公网页 | HTTP 200；实际运行中的沙盒 iframe 地址为 `https://games.tap.dev/u-89fzshy7b7/645fa06799d57720a09a/?lang=en&_xd_input=1`（正是本次更新快照）；iframe 内 `Ninth Night: Gallery Breakout` 正在自动运行，`Wave 1 / 4`、`Score 100`，Canvas 798×766；页面卡片简介已显示 R19 轻量试玩新版本文案 |

说明：公网完整版首次载入耗时明显长于本地（R19 含 471 MB 单文件与大量首层预热）；上述 120.6 秒与 116.8 秒来自本次测试网络环境，不代表其他地区、设备或后续访问的速度。复验时采用的是 Firefox；未在 Chromium 中完成同样的公网全流程。

### 必须在交付时说明的限制

1. **R19 审计自身列出的开放项**：`audit19.json` 的 `next` 明确要求下一轮在同一块独立显卡上测试三次冷启动与穿门急转、排查超过 50 ms 的帧，并继续检查暗部层次、远景陈设延迟、雨夜逆光、攻击特效叠加与 8K 导出。本次发布没有把这些项目补测为“已通过”。
2. **浏览器范围**：本次 R19 的本地取证与公网验收使用 Firefox；未在 Chromium 自动化中完成 R19 全流程复验。原工程文档面向桌面 Chromium；R17 发布时本机 Edge/Chromium 自动化曾出现 `Network service crashed`。因此不宣称 R19 已在所有浏览器验证。
3. **3 个回归脚本未在 Windows 通过**：见上表；它们依赖 POSIX `resource` 模块，需要在 Linux / WSL 中复跑才能补齐。`tests/offline19.py` 的完整 Chromium 离线流程也未在本机执行。
4. **视频不是实时 FPS 证据**：视频以固定 30 fps 逐帧步进生成，且是单房间编排取景，无枪声原声。请勿从视频时长或帧率推断游戏在特定硬件上的实时帧率。
5. **未做的验证**：本次没有重新人工通关九层，没有逐一在浏览器中试射 15 把枪，没有做真机触屏帧率、8K 输出、音乐听感或长时间稳定性测试；14 处观景位虽逐一切换并截图部分景点，但未对每个景点的全部细节逐项验收。
6. **TapTap Play 是独立切片**：约 166 KB 的 2D 俯视试玩不是这个 471 MB 完整 R19 的缩小版；它的「花径晨露 / 海堤夜潮」只是同一间俯视长廊的青绿/青蓝主题换色、地面小花、花瓣与潮线装饰，不包含完整 R19 的 3D 花径与海堤外景、14 处观景位或战役关卡。其自检里仍有一条官方 Starter 也可复现的自检宿主 `serviceWorker` 注入报错（详见 [`evidence/taptap-play-quality.json`](evidence/taptap-play-quality.json)）。
7. **素材与授权**：原始源码包没有附带覆盖整个项目的 `LICENSE` 文件，因此本仓库不擅自新增开源许可证。Three.js 与 meshoptimizer 的 MIT 许可保留在 [`docs/THREE-LICENSE.txt`](docs/THREE-LICENSE.txt)、[`docs/MESHOPT-LICENSE.md`](docs/MESHOPT-LICENSE.md) 及发行 HTML 注释中；绘画来源记录在 `assets/art.json`，馆藏参考与制作说明在 `docs/`。除明文许可的第三方组件外，源码、美术、音乐与文本的权利归原权利人；公开转发、商用或再分发前请先确认你拥有相应授权。

---

## 致谢与来源

- 引擎与基础库：Three.js r180（MIT）、meshoptimizer / glTF Transform（MIT，见 `docs/MESHOPT-LICENSE.md`）。
- 建筑与艺术参考：香波堡、大都会修道院分馆、The Met Open Access 等，详见 `docs/production.md`、`docs/exterior.md` 与 `assets/art.json` 的逐件出处。游戏内关卡、人物、舞台与故事为独立制作。
- 原创配乐：十套器乐组曲，具体起点/循环点/增益记录在 `src/movements17.js`，随单文件离线提供。
- R17–R19 规格与回归资料：`docs/SPEC-R17.md`、`docs/SPEC-R18.md`、`docs/SPEC-R19.md`、`audit19.json`、`docs/gameplay.md`、`docs/combat.md`、`docs/production.md`。

<div align="center">

**今晚，第九夜。**

[在线游玩 R19](https://nurburgring-zhang.github.io/ninth-night/play/) · [下载 R19 离线版](https://github.com/Nurburgring-Zhang/ninth-night/releases/tag/v19.0.0-r19) · [返回顶部](#第九夜--ninth-night)

</div>

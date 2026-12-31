<div align="center">

<img src="media/screenshots/01-title.jpg" alt="第九夜 · NINTH NIGHT R17 标题画面" width="100%">

# 第九夜 · NINTH NIGHT

### R17「九夜回响」— 单人第一人称战役 · 生存射击 · WebGL 2

九层海上孤堡，十首原创组曲，十五把可选枪械，一间真的会被打碎的展厅。

[![在线游玩](https://img.shields.io/badge/PLAY%20ONLINE-GitHub%20Pages-e6b574?style=for-the-badge&labelColor=07141c)](https://nurburgring-zhang.github.io/ninth-night/)
[![离线单文件](https://img.shields.io/badge/DOWNLOAD-471%20MB%20HTML-8fd8d2?style=for-the-badge&labelColor=07141c)](https://github.com/Nurburgring-Zhang/ninth-night/releases/tag/v17.0.0-r17)
[![视频](https://img.shields.io/badge/WATCH-战斗与破坏-ef7b5a?style=for-the-badge&labelColor=07141c)](media/ninth-night-combat-destruction.mp4)

[**进入在线体验页**](https://nurburgring-zhang.github.io/ninth-night/) · [**直接开始游戏**](https://nurburgring-zhang.github.io/ninth-night/play/) · [**下载离线 HTML**](https://github.com/Nurburgring-Zhang/ninth-night/releases/tag/v17.0.0-r17) · [**观看战斗破坏视频**](media/ninth-night-combat-destruction.mp4)

<!-- TAPTAP_STATUS_START -->
> **发布状态（2026-12-31）**：GitHub Pages 在线体验页、GitHub Release 离线单文件、[TapTap Play 轻量试玩版《第九夜：长廊突围》](https://play.taptap.com/p/uwmbfv-ninth-night-gallery-breakout) 均已上线。TapTap Play 上架的是为本平台单独适配的轻量俯视射击试玩，**不是**下方 471 MB 完整 R17 单文件；完整版请使用 GitHub Pages 或离线下载。
<!-- TAPTAP_STATUS_END -->

</div>

---

## 立即游玩

| 入口 | 地址 | 说明 |
| --- | --- | --- |
| **在线体验页** | <https://nurburgring-zhang.github.io/ninth-night/> | 落地页：实机截图、战斗破坏视频、操作说明与下载 |
| **在线直接游玩** | <https://nurburgring-zhang.github.io/ninth-night/play/> | 与附件逐字节一致的 R17 单文件，在浏览器中直接运行 |
| **离线单文件** | [Releases · v17.0.0-r17](https://github.com/Nurburgring-Zhang/ninth-night/releases/tag/v17.0.0-r17) | 下载 `NinthNight-R17.html`，断网双击即可游玩 |
| **TapTap Play 试玩** | <https://play.taptap.com/p/uwmbfv-ninth-night-gallery-breakout> | 《第九夜：长廊突围》— 单独的轻量俯视射击切片，约 162 KB，自动演示、触屏与键鼠可玩 |
| **GitHub 仓库** | <https://github.com/Nurburgring-Zhang/ninth-night> | 源码、测试、站点、取证材料与构建说明 |

> **关于首次加载**：发行版把代码、600 幅馆藏图像、模型、贴图与 10 套配乐全部封在一个 HTML 里，共 **471,134,023 字节（约 471 MB）**。在线版需要先下载完整文件；无论在线还是离线，载入都要读取整份文件并预热首层，请预留时间，不要在加载完成前关闭页面。推荐使用开启硬件加速的桌面浏览器、支持 WebGL 2 与独立显卡。游戏也内置触屏摇杆与按键，但大文件与高画质在手机上的实际表现取决于设备，本次未做真机性能验收。

### 版本与校验

| 项目 | 值 |
| --- | --- |
| 项目名 | 第九夜（NINTH NIGHT） |
| 版本 | R17「九夜回响」 / BUILD 17.00 |
| 发行文件 | `NinthNight-R17.html` · 471,134,023 字节 |
| SHA-256 | `235a03d640d32d0e4232bf3d96493c491e4b9f339d52de5941fe68f13037222b` |
| 内嵌源码包 | `nn-project`（Base64 ZIP，1,058,921 字节，SHA-256 `be6efb54…5af5ee9`） |
| 源码 / 文档 / 测试 | 324 个文件 |
| 可从发行文件恢复的开发资源 | 731 项（600 幅画作、图标、10 首配乐、模型与贴图流） |

### TapTap Play 上架的是哪一版？

TapTap Play 的创作分发规则要求游戏在受限沙盒里自动运行一段演示、点一下交给玩家、首屏轻量，并对单文件与整包体积设有限制（单文件 8 MB、整包 32 MB）。附件是一个 471 MB 的单文件 WebGL2 战役，既超过上传限制，也没有平台所需的 `feed` 适配、自动演示与沙盒存档，因此**不能把附件直接改名上传**。

已上线的 [《第九夜：长廊突围》](https://play.taptap.com/p/uwmbfv-ninth-night-gallery-breakout) 是同一世界观下**独立编写的 TapTap Play 轻量试玩切片**：

- 单房间俯视射击：自动瞄准开火，拖动 / `WASD` 走位，`Space` 或「闪避」穿过弹幕，`E` 或「火箭」引爆木箱与敌群。
- 三波海盗 + 首领「黑帆」，击倒黑帆即过关；木箱可被双方火力打碎并掉落生命或火箭补给；胜利 / 失败后可立即重开，最佳战果通过平台存储保存。
- 在信息流里进入后立即自动演示：约 17 秒完成一轮并自动重开；玩家点按接管时开启一轮全新的可玩对局，约 1 秒内可操作。
- 代码、绘制和音效全部为本切片重新实现，共 7 个文件、161,739 字节；首次传输估算约 59.7 KB，不加载 R17 的 471 MB 素材，也不使用外部 CDN。
- 完整 R17 的九层战役、15 把枪、3D 场景与 600 幅馆藏图像没有被移植进这个切片；要玩完整版请走上面的 GitHub Pages / Release。

适配版源码与平台说明见 [`taptap-play/README.md`](taptap-play/README.md)，本地预检与自检摘要见 [`evidence/taptap-play-quality.json`](evidence/taptap-play-quality.json)，上线回执见 [`evidence/taptap-play-publish.json`](evidence/taptap-play-publish.json)。

---

## 游戏简介

> 暴雨锁住海面，九层展馆在孤堡里次第亮起。你是林舟，循着失踪妹妹的呼救，穿过万国城的九夜回响。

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

### 核心特色

- **九层孤堡，一场完整的撤离**：每层 140 个编号分区，12 米见方的分区以宽拱、折角与交错门洞相连；击败首领后返回蓝色升降台，第九夜之后在天台靠近「海燕号」互动登机。
- **十五把枪，四个槽位**：每个战斗楼层有三座蓝色悬挂武器架，按 `1–4` 把任意型号装入槽位。旧枪保留剩余弹药，同一把枪换位时弹匣与备弹一起移动。
- **九位机制不同的首领**：连发、横移、护甲、折返、蓄力、增援、召唤……每一层都要求不同的走位与换弹时机。
- **材质化的破坏系统**：木作、石材、金属、玻璃、陶瓷、纸张与织物有各自的碎裂表现；破片受重力、墙面反弹、堆叠与承重关系约束，可以继续打穿、翻越或踩上去。打碎灯具会让房间变暗。
- **会观察与倾听的敌人**：守卫依赖视线与听觉，枪声、疾跑、换弹与玻璃碎裂都会被听见；失去目标后，他们会去你最后暴露的位置搜索。
- **电影感记录仪与 8K 摄影**：`F6` 进入摄影模式，可单击对焦、拖动取景、滚轮变焦；设备允许时可分块输出 7680 × 4320 静帧。`F8` 显示实时帧时间、P95 与渲染负载。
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

以下画面均由 **R17 引擎实时渲染**，来自本次重建与取证运行（非概念图、非后期拼接）。点击体验页中的图片可放大查看。

### 01 · 标题画面

<img src="media/screenshots/01-title.jpg" alt="标题画面：暴雨与海浪中的海上孤堡，救援直升机掠过城堡上空" width="100%">

*标题画面。菜单包含开始行动、九层藏品录、行动档案、城堡全景与游戏设置。*

### 02 · 第一层入口 · 青铜车马馆

<img src="media/screenshots/02-exploration.jpg" alt="第一层青铜车马馆：第一人称持 K-18 卡宾枪，面前是石雕、木柜、武器架与拱廊" width="100%">

*真正的第一层出生点：石雕、木柜、蓝色武器架、拱廊与指向下一道门的金色菱形。HUD 左侧为本层小地图，右下为当前武器与弹药。*

### 03 · 举镜交战

<img src="media/screenshots/03-firefight.jpg" alt="举镜瞄准海盗守卫的瞬间：瞄准镜中有金色枪口焰，左侧生命值为 93" width="100%">

*举镜下的 K-18：准星中是海盗守卫，枪口焰在瞄准镜里亮起。首发射击命中胸口，守卫生命从 65 降到 31；HUD 生命值从 100 降到 93。*

### 04 · 木质掩体被击碎

<img src="media/screenshots/04-wood-destruction.jpg" alt="红色木柜被子弹击碎：木板倾斜飞出、木屑四散，地面落着弹壳" width="100%">

*木质障碍在前几发子弹中先被打出弹孔，随后整块板件倾斜飞出。画面中可见飞散的木板、木屑、弹壳与枪口火星。*

### 05 · 火箭弹爆破

<img src="media/screenshots/05-rocket-explosion.jpg" alt="火箭弹在展厅中爆炸：橙黄色火球升腾，石雕与木板碎片被抛向空中" width="100%">

*一枚火箭弹直接命中木质掩体：爆炸冲击波同时掀翻木作、石雕、展柜与台面小件，屏幕边缘出现受击红晕。*

### 06 · 余波

<img src="media/screenshots/06-aftermath.jpg" alt="爆炸后的展厅：破碎的石雕基座、木框和散落板件堆在地板上" width="100%">

*爆炸结束后，残骸留在地板上继续碰撞、滑动和堆叠。没有“一键清理”，也没有把布景换回完好状态。*

---

## 战斗与破坏视频

[![战斗与破坏实机视频预览](media/combat-destruction-preview.gif)](media/ninth-night-combat-destruction.mp4)

> **点击上方动图或右侧链接观看完整 MP4：** [`media/ninth-night-combat-destruction.mp4`](media/ninth-night-combat-destruction.mp4)  
> 也可在 [在线体验页](https://nurburgring-zhang.github.io/ninth-night/#video) 直接播放。

| 项目 | 实测值 |
| --- | --- |
| 时长 / 帧率 | 10.43 秒 · 30 fps · 313 帧 |
| 分辨率 / 编码 | 1280 × 720 · H.264 High · AAC 音频 · MP4 |
| 文件大小 | 11,392,155 字节（约 10.9 MiB） |
| 配乐 | 第一层原创组曲《铜像初醒》第二乐段节选，带淡入淡出 |
| 渲染环境 | Firefox 无头模式（Playwright）；WebGL 报告为 ANGLE NVIDIA GeForce GTX 980 D3D11 |
| 截图与视频来源 | R17 源码 + 原发行文件还原资源的测试构建（仅多出 `__TEST__` 调试钩子） |

### 视频里发生了什么

| 时间 | 画面与实际游戏状态 |
| --- | --- |
| 0:00 – 0:02.6 | 从第一层入口视角扫过展厅，转向窗边的海盗守卫 |
| 0:02.9 | K-18 第一发命中胸口，守卫生命 65 → 31；玩家生命 100 → 93（被守卫击中一次） |
| 0:03.5 | 第二发命中，守卫倒下，`击杀 = 1`，`命中 / 射击 = 2 / 2` |
| 0:03.6 – 0:05.2 | 击杀后的短暂停留，转向木质掩体 |
| 0:05.6 | 使用火箭筒（`Game.useGadget('rocket')`），道具计数 2 → 1 |
| 0:05.9 – 0:06.0 | 爆炸命中；`broken` 从 1 升到 22，木作、石雕、展柜一起解体；玩家被自己的近距爆炸波及，生命 93 → 59 |
| 0:06.0 – 0:10.4 | 慢移镜头查看废墟；破片继续下落、碰撞、堆叠 |

**整段取证汇总（来自 [`media/capture-meta.json`](media/capture-meta.json)）：**

- 玩家开火 **3 发**，命中 **2 发**，击倒 **1** 名守卫（第三发为火箭筒，计入 `shots` 但不计入枪械命中）
- 玩家生命 **100 → 59**（守卫命中一次，火箭近距爆炸自伤）
- 被破坏陈设 **23 件**（其中 1 件在交火中被击坏，22 件毁于火箭爆炸）
- 被掀翻或移位 **26 件**；玻璃类物件碎裂 **4 件**（全程合计）
- 破片累计生成 **491 片**，同时活跃峰值 **288 片**
- 破片在爆炸后继续下落、反弹与堆叠；`debrisActive` 在爆炸后数帧达到容量上限 288，并随沉降逐步回落

### 取证说明（请先读）

这段视频证明的是**真实战斗与破坏规则在 R17 引擎里实际运行**，不是完整通关录像，也不是实时帧率测试：

1. **取景为测试编排，不是自然游玩录像。** 取证使用 R17 源码构建的 `__TEST__` 测试版本（`window.lab` 调试钩子），与发行版的区别只在调试入口；资源、渲染、武器、伤害、AI、物理与音乐代码相同。为了让 10 秒内能稳定看到交战与爆破，测试把首层其余 59 名敌人标记为已击倒，将 1 名海盗守卫放到起始展厅窗边，并把玩家放回真正的第一层出生点、重置生命与弹药。
2. **镜头与输入是脚本驱动的真实调用。** 镜头朝向由逐帧脚本控制；射击经真实 `input.shoot` 与 `game.step`，守卫按真实 AI 视线、开火与伤害规则行动，火箭弹经真实 `Game.useGadget('rocket')` 发射并走完整弹道与爆炸，不使用预设动画或合成特效。
3. **逐帧录制。** 以固定 30 fps 时间步推进 313 帧并逐帧保存画面，再用 FFmpeg 编码；因此**不能据此推断真机帧率**。片中的配乐是游戏内置原创组曲；由于逐帧截图不采集声卡输出，视频**没有人声、枪声与爆炸的原声**，也没有另行合成假枪声。
4. **只证明这一段。** 这次取证验证了首层 HUD、瞄准、守卫发现与还击、伤害、生命、死亡、武器计数、火箭弹、材质碎裂、残骸碰撞与配乐资源加载；没有在这次取证里完整通关九层，也没有在浏览器中逐一试射全部 15 把枪。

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

浏览器无法锁定鼠标指针时：按住鼠标左键拖动，或用方向键转向；按住鼠标左键或 `Y` 射击。完整键位与机制说明也可在游戏内暂停菜单的「操作说明」中查看。

### 触屏

- 左下虚拟摇杆移动，推到底疾跑；滑动空白区域或按住「射击」键转向并射击。
- 右侧按键提供射击、瞄准、切枪、装填、互动、左探、右探、蹲伏与屏息。
- 点「战术」切换为闪避、卧倒、格挡、贴靠、近战、攀越、登上等动作；点武器信息卡上的槽位可把悬架武器装入枪位。
- 手雷、火箭弹、诱饵雷按钮可直接使用。

### 存档与备份

进度与设置写入当前浏览器的本地存储，不同浏览器、隐私窗口、文件路径或访问地址可能彼此隔离。主菜单「行动档案 → 备份与恢复」可把当前进度导出为 JSON，或在另一路径下预览后恢复；恢复会替换最近存档，并取已开放楼层与已收集档案的并集。

---

## 工程结构与复现

### 一个单文件，也是一份可还原的工程

发行版 HTML 里有一段 `<script type="application/zip" id="nn-project">`，装着完整的源码、文档、测试、清单与 `tools/index17.json`。其余二进制素材（600 幅 JPEG、图标、10 首 MP3、73 个 GLB、47 张贴图/HDRI 等）按页面编码分块存放。`tools/restore17.py` 会按清单把 **731 项资源逐项恢复并校验 SHA-256**，之后就能用锁定的 npm 依赖重新构建出与发行文件**逐字节相同**的 HTML。

本次在 Windows、Node **v25.2.1**、npm **11.18.0**、Python 3.12 下实测：

```text
python -X utf8 tools/restore17.py release/NinthNight-R17.html
Verified and restored 731 assets

npm ci --no-audit --no-fund
added 3 packages in 1s

OUT=... node build.mjs
Built ...NinthNight-R17.html 471134023

原始文件 SHA-256: 235a03d640d32d0e4232bf3d96493c491e4b9f339d52de5941fe68f13037222b
重建文件 SHA-256: 235a03d640d32d0e4232bf3d96493c491e4b9f339d52de5941fe68f13037222b
→ 完全一致
```

### 从头复现

前置条件：Node.js 22 或更高（本次用 Node 25.2.1 验证）、Python 3（仅用于恢复资源）、Git。建议在全新目录操作，避免覆盖已有改动。

```powershell
git clone https://github.com/Nurburgring-Zhang/ninth-night.git
cd ninth-night

# 1. 把 Release 资产放到 release/ 目录（或直接使用你自己的发行文件路径）
gh release download v17.0.0-r17 --pattern NinthNight-R17.html --dir release

# 2. 从发行文件恢复全部开发资源（逐项校验 SHA-256）
python -X utf8 tools/restore17.py release/NinthNight-R17.html

# 3. 安装锁定依赖并重新构建
npm ci
$env:OUT = "rebuilt.html"; node build.mjs

# 4. 核对：应输出 471134023 字节与相同的 SHA-256
Get-Item rebuilt.html | Select-Object Length
Get-FileHash -Algorithm SHA256 rebuilt.html

# 5. 资源与发行文件校验
$env:OUT = "release/NinthNight-R17.html"; node tests/verify.mjs
```

Linux / macOS 等价命令：

```bash
python3 tools/restore17.py release/NinthNight-R17.html
npm ci
OUT=rebuilt.html node build.mjs
sha256sum rebuilt.html
OUT=release/NinthNight-R17.html node tests/verify.mjs
```

> `build.mjs` 默认直接输出 `NinthNight-R17.html`。为避免覆盖刚下载的原始文件，上面用 `OUT` 输出到 `rebuilt.html`。`tools/restore17.py` 恢复出的二进制资源目录（`assets/*.jpg`、`collection/*.glb`、`textures/*`、`music/*.mp3` 等）已被 `.gitignore` 排除，不占用 Git 仓库空间。

### 回归测试

`package.json` 的 `npm test` 调用 `bash tests/run17.sh`。本次 Windows 环境里的 Git Bash 包装器找不到 `node`，因此直接在工作目录逐个运行了 `run17.sh` 中的 23 个 Node 回归脚本，**23/23 退出码 0**；完整输出保存在 [`evidence/run17.log`](evidence/run17.log)。在 Linux/macOS 或 Node 正常位于 PATH 的 Git Bash 中可以直接运行：

```bash
npm test
```

本次运行覆盖：

| 范围 | 脚本（节选） | 结果 |
| --- | --- | --- |
| 武器与枪架 | `armory17`（15 把枪 × 4 槽位 = 60 次配对开火/换弹/转移/补给完整报告）、`guns17`、`racks17`、`score17`、`intensity17` | 全部退出 0；`armory17` 输出 `shots:60, hits:60, reloads:60, transfers:60, stows:60` |
| 武器手感与交互 | `handling15`、`transfer16`、`fit15`、`bench16` | 全部退出 0 |
| 展陈、破坏与显示 | `displays16`、`exhibits16`、`studyShapes16`、`stock16`、`gadgets16` | 全部退出 0；`gadgets16` 确认火箭/手雷爆炸、玻璃波次与诱饵雷触发 |
| 建筑与导航 | `walls16`、`landscape15`、`doors16`、`nav16`、`team16`、`adjacent16` | 全部退出 0；`doors16` 报告 `gates:2916, routes:8748, fail:0` |
| 存档与回放 | `quality13`、`turn16`、`replay16` | 全部退出 0；`replay16` 完成三档难度全流程脚本回放 |

`node tests/verify.mjs`（`OUT=release/NinthNight-R17.html`）退出码 0，输出见 [`evidence/verify.log`](evidence/verify.log)：

```text
PASS 10 embedded suites
PASS 120 channels 416 pages 282798241 raw bytes
PASS combat reports, 600 embedded artworks, artwork, 9 distinct tactic labels, prop bounds, offline asset URLs and release checks.
235a03d640d32d0e4232bf3d96493c491e4b9f339d52de5941fe68f13037222b
```

完整机器可读摘要见 [`evidence/build-summary.json`](evidence/build-summary.json)。

### 仓库结构

```text
.
├─ README.md                      本文件
├─ build.mjs / packing.mjs        单文件构建与资源打包计划
├─ package.json / package-lock.json
├─ src/                           134 个游戏、渲染、物理、AI 与界面模块
├─ assets/                        画作与展品清单（JSON）；二进制图像由 restore17.py 恢复
├─ collection/ textures/ music/   模型/贴图/配乐的资源清单；二进制资源不入 Git
├─ tests/                         132 个回归、模拟、画面与浏览器测试脚本
├─ tools/                         资源恢复、归档、构建辅助脚本
├─ docs/                          规格、设计、来源与第三方许可说明
├─ site/                          GitHub Pages 在线体验页（落地页 + 视频 + 截图）
├─ .github/workflows/pages.yml    Release 验证 → Pages 部署工作流
├─ media/
│  ├─ screenshots/                6 张 README / 落地页实机截图
│  ├─ ninth-night-combat-destruction.mp4
│  ├─ combat-destruction-preview.gif
│  ├─ poster.jpg
│  └─ capture-meta.json           313 帧取证元数据
├─ evidence/                      重建、校验与回归日志
├─ release/README.md              发行文件说明（471MB HTML 作为 Release 资产）
└─ taptap-play/                   TapTap Play 平台适配试玩（如已发布，见该目录说明）
```

### GitHub Pages 工作流

`.github/workflows/pages.yml` 在 `release: published` 或手动触发时运行：

1. 检出仓库里的 `site/`（落地页、截图、视频）；
2. 用 `gh release download v17.0.0-r17` 取回 `NinthNight-R17.html`；
3. 核对字节数 `471134023` 与 SHA-256 `235a03d6…37222b`；
4. 重命名为 `site/play/index.html`，与落地页一起打包上传；
5. 部署到 GitHub Pages，得到 `/` 体验页与 `/play/` 在线游戏。

这样既绕开了 GitHub 普通 Git 单文件 100 MiB 的限制，又保证线上运行的正是附件本身，不是重新剪裁的精简版。

---

## 验证记录与已知限制

### 本次已实际验证

| 验证项 | 证据 |
| --- | --- |
| 附件一致 | 原附件与 `release/NinthNight-R17.html` 均为 471,134,023 字节，SHA-256 `235a03d6…37222b` |
| 源码还原与重建 | 恢复 731 项资源；`npm ci` 后重建输出字节数与 SHA-256 与原附件完全一致（[`evidence/build-summary.json`](evidence/build-summary.json)） |
| 发行文件校验 | `OUT=release/NinthNight-R17.html node tests/verify.mjs` 退出码 0，校验 10 套配乐、120 条资源通道、416 个分页、282,798,241 原始字节、600 幅画作与发行检查（[`evidence/verify.log`](evidence/verify.log)） |
| Node 回归 | `run17.sh` 中 21 个脚本 + `turn16` + `replay16` 共 23 个进程全部退出 0（[`evidence/run17.log`](evidence/run17.log)） |
| 真实浏览器进入首层 | Firefox 无头 + 本地 HTTP + 测试构建，1280×720，画质档 1、渲染比例 1；从点击「进入万国城」到 `lab.mode === 'play'` 与 HUD 可见约 **51.0 秒**（含测试环境素材预热） |
| 实机战斗与破坏 | 313 帧取证：真实射击 3 发、击杀 1、爆炸破坏 23 件、移位 26 件、玻璃类碎裂 4 件、峰值活跃破片 288（[`media/capture-meta.json`](media/capture-meta.json)） |
| 落地页 | Firefox 桌面 1440×900 与移动 390×844 渲染检查：页面无横向溢出、6 张图片全部加载、无控制台异常；公网落地页 HTTP 200，内链含 `/play/` 与 TapTap Play，视频源 `assets/combat.mp4` 正常 |
| **公网在线版实玩（未使用测试钩子）** | 对 `https://nurburgring-zhang.github.io/ninth-night/play/` 独立访问：Firefox 载入附件原版（`window.lab === undefined`，10 套配乐、600 幅画作）；导航后约 **31.4 秒**出现标题菜单，点击设置→开始→进入后约 **51.8 秒**进入第一层，总计约 **83.7 秒**；HUD 显示「青铜车马馆 / 击败黑帆 · 41 区 / Lv.1 1 / K-18 卡宾枪」，WebGL 上下文未丢失，页面异常 0。证据：[`evidence/live-verification.json`](evidence/live-verification.json)、[`evidence/live-play-ingame.jpg`](evidence/live-play-ingame.jpg) |
| **TapTap Play 上线与复验** | `taptap-play publish` 退出码 0：游戏 `u-89fzshy7b7`、快照 `11b8c04ca24db8f12ba1`、状态 `live`、快照检查 `passed`、7 文件 / 161,739 字节（[`evidence/taptap-play-publish.json`](evidence/taptap-play-publish.json)）。公网页面 HTTP 200，沙盒 iframe 正在运行 Wave 1、分数 100、Canvas 798×766（[`evidence/live-taptap-play.jpg`](evidence/live-taptap-play.jpg)）。`check` 0 阻断；`quality --quick` 退出码 0，`consider = 0`，唯一自动 `fix` 为自检宿主注入的 `serviceWorker` 异常（官方 Starter 同环境复现；[`evidence/taptap-play-quality.json`](evidence/taptap-play-quality.json)） |

### 必须在交付时说明的限制

1. **Chromium 本机自动化异常**：本次在 Windows 上尝试用 Edge 134 / Chromium 159 无头或前台加载 R17，页面在启动数秒内被关闭。捕获到的浏览器日志为 `Network service crashed or was terminated, restarting service`。因此本次实机取证改用 Firefox；没有在 Chromium 中完成本版本的复验，也不能把该现象单独归因于游戏代码或浏览器。原工程文档面向桌面 Chromium，建议实际游玩时优先尝试开启硬件加速的最新版 Chrome / Edge / Firefox。
2. **在线版与体验页**：公网验收在 Firefox 无头模式下完成，13/13 项检查通过（见 [`evidence/live-verification.json`](evidence/live-verification.json)）：落地页 HTTP 200、6 张实机图加载、导航与 TapTap Play 链接存在；公网完整版无调试钩子并实际进入第一层，TapTap Play 公网沙盒帧自动运行。首次在线加载受网络影响（本次公网导航到菜单 31.4 秒，进入首层又需 51.8 秒）；本机自动化不能替代真实用户网络、其他浏览器与真机体验。
3. **未做的验证**：本次没有重新人工通关九层，没有逐一在浏览器中试射 15 把枪，没有做真机触屏帧率、8K 输出、音乐听感或长时间稳定性测试。既有 Node 测试覆盖了完整战役逻辑回放（三档难度）与大量几何/配置检查，但这与实机体验不等价。
4. **视频不是实时 FPS 证据**：视频以固定 30 fps 逐帧步进生成，且是单房间编排取景，无枪声原声。请勿从视频时长或帧率推断游戏在特定硬件上的实时帧率。
5. **手机浏览器**：游戏确有触屏界面与响应式 HUD，但 471 MB 的文件体量与高档位渲染对移动设备不友好；在线玩建议使用桌面设备。TapTap Play 上的试玩版本是单独的轻量适配版，不是这个 471 MB 单文件的缩小版或完整版。
6. **素材与授权**：原始源码包没有附带覆盖整个项目的 `LICENSE` 文件，因此本仓库不擅自新增开源许可证。Three.js 与 meshoptimizer 的 MIT 许可保留在 [`docs/THREE-LICENSE.txt`](docs/THREE-LICENSE.txt)、[`docs/MESHOPT-LICENSE.md`](docs/MESHOPT-LICENSE.md) 及发行 HTML 注释中；绘画来源记录在 `assets/art.json`，馆藏参考与制作说明在 `docs/`。除明文许可的第三方组件外，源码、美术、音乐与文本的权利归原权利人；公开转发、商用或再分发前请先确认你拥有相应授权。

---

## 致谢与来源

- 引擎与基础库：Three.js r180（MIT）、meshoptimizer / glTF Transform（MIT，见 `docs/MESHOPT-LICENSE.md`）。
- 建筑与艺术参考：香波堡、大都会修道院分馆、The Met Open Access 等，详见 `docs/production.md`、`docs/exterior.md` 与 `assets/art.json` 的逐件出处。游戏内关卡、人物、舞台与故事为独立制作。
- 原创配乐：十套器乐组曲，具体起点/循环点/增益记录在 `src/movements17.js`，随单文件离线提供。
- R17 规格与回归资料：`docs/SPEC-R17.md`、`docs/SPEC-R16.md`、`docs/gameplay.md`、`docs/combat.md`、`docs/production.md`。

<div align="center">

**今晚，第九夜。**

[在线游玩](https://nurburgring-zhang.github.io/ninth-night/play/) · [下载离线版](https://github.com/Nurburgring-Zhang/ninth-night/releases/tag/v17.0.0-r17) · [返回顶部](#第九夜--ninth-night)

</div>

# 第九夜 · NINTH NIGHT R17「九夜回响」

单人第一人称战役 · 生存射击 · 离线 WebGL 2 单文件。

## 下载与游玩

- **在线体验页**：https://nurburgring-zhang.github.io/ninth-night/
- **直接在线游玩**：https://nurburgring-zhang.github.io/ninth-night/play/
- **离线文件**：`NinthNight-R17.html`（471,134,023 字节）
- **SHA-256**：`235a03d640d32d0e4232bf3d96493c491e4b9f339d52de5941fe68f13037222b`

下载后使用开启硬件加速的桌面浏览器（Chrome / Edge / Firefox，支持 WebGL 2）打开。首次加载需读取完整 471 MB 文件并预热首层，请耐心等待，不要在加载完成前关闭页面。也可在游戏主菜单「行动档案 → 备份与恢复」导出/导入进度。

## R17 要点

- 九层孤堡 + 天台撤离，九位机制不同的首领。
- 15 把枪械（卡宾枪 / 冲锋枪 / 手枪 / 霰弹枪 / 重机枪各 3 把），每层三座蓝色武器悬架，四个槽位自由装填；旧枪保留弹药。
- 手雷、火箭筒、诱饵雷；木质、石质、玻璃、陶瓷等材质化破坏，残骸受重力、墙面反弹与支撑关系约束。
- 十套原创器乐组曲，每层含探索、追击、首领战三段；48 kHz 立体声随单文件离线提供。
- 摄影模式、8K 分块输出（设备允许时）、实时帧时记录、键鼠与触屏操作、本地存档备份。

## 本仓库与可复现性

发行 HTML 内嵌 `nn-project` 源码包。`tools/restore17.py` 可从这份发行文件逐项恢复并校验 731 项开发资源；`npm ci && node build.mjs` 重建后得到与本文件**逐字节相同**的 SHA-256。

- 仓库与完整 README：https://github.com/Nurburgring-Zhang/ninth-night
- 战斗与破坏实机视频：https://github.com/Nurburgring-Zhang/ninth-night/blob/main/media/ninth-night-combat-destruction.mp4
- 回归记录：`evidence/run17.log`（23 个 Node 测试进程退出码 0）、`evidence/verify.log`（资源与发行校验通过）

完整操作说明、实机截图、取证边界与已知限制见仓库 README。

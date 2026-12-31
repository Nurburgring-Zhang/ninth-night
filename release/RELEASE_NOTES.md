# 第九夜 · NINTH NIGHT R19

单人第一人称战役 · 生存射击 · 离线 WebGL 2 单文件。

## 下载与游玩

- **在线体验页**：https://nurburgring-zhang.github.io/ninth-night/
- **直接在线游玩**：https://nurburgring-zhang.github.io/ninth-night/play/
- **离线文件**：`NinthNight-R19.html`，471,393,188 字节
- **SHA-256**：`c9850d8f4a9204ffec71e1162725f8a0d3037bc6adf7c4b10fcf263f97e73c3f`

下载后使用开启硬件加速的桌面浏览器（Chrome / Edge / Firefox，支持 WebGL 2）打开。首次加载需读取完整 471 MB 文件并预热首层；R19 已把预热带分批并限制低内存环境首批房间数量，但仍请耐心等待，不要在加载完成前关闭页面。进度可在主菜单「行动档案 → 备份与恢复」导出与导入。

## R19 要点（基线 R18「花径与海堤」）

- **花径与海堤**：主菜单「城堡全景 → 入园」，十四处观景位（听泉亭、亭上听泉、玉璧莲座、白鹤亮翅、双耳青花尊、星轨、花径晨露、莲前春色、潮汐竖琴、孔雀开屏、逐浪金帆、海堤藏珍、瀑下听潮、溯源）。14 种花卉、近景模板合计约 51,070 朵；庭院 14 个陈设点，外海 30 座石座；城堡、花园、瀑布、湖岸与山谷共用同一片地理。
- **启动与穿门**：预热按字节量和主线程耗时分批；低内存/软件渲染环境限制首批房间数量与贴图数量；穿门优先预取两端房间与即将可见的空间，反向返回时优先复用缓存；不靠自动降纹理掩盖显存压力。
- **题匾与画面**：九种楼层题字、金属饰边、双侧花押与印章；挂画背板、角花与镶边合入原画框；补充局部遮蔽、方向深度、原始法线与材质响应；开火点跟随武器骨骼，贴墙时不把光源放到墙后。
- **游戏内审计**：标题画面右下角新增「R19 开发审计」，列出 24 项验收目标与实际结果；其中同一块独立显卡上的三次冷启动/穿门急转、超过 50 ms 的长帧排查、暗部层次、远景陈设延迟、雨夜逆光、攻击特效叠加和 8K 导出仍列为下一轮待验证项。

## 延续的完整战役

- 九层海上孤堡 + 天台撤离，九位机制不同的首领；每层 140 个编号分区。
- 15 把可选枪械（卡宾枪 / 冲锋枪 / 手枪 / 霰弹枪 / 重机枪各 3 把），每层三座蓝色武器悬架，四槽位自由装填；旧枪保留弹药。
- 手雷、火箭筒、诱饵雷；木作、石材、金属、玻璃、陶瓷、纸张与织物的材质化破坏；残骸受重力、碰撞与支撑约束；可翻越/登上/贴靠的可交互掩体。
- 十套原创器乐组曲，每层含探索、追击、首领战三个可循环乐段；48 kHz 立体声随单文件离线提供。
- 摄影模式、F6 取景、F8 帧时记录、设备允许时的 8K 分块输出、键鼠与触屏界面、本地存档备份。

## 本仓库与可复现性

R19 发行 HTML 内嵌 `nn-project` 源码包（1,153,316 字节，354 个文件）。`tools/restore19.py` 可从这份发行文件逐项恢复并校验 731 项开发资源；`npm ci && node build.mjs` 重建后得到与本文件**逐字节相同**的 SHA-256。`tests/verify.mjs` 退出码 0；27 个 Node 回归进程中 24 个在 Windows 退出 0，`frame19`、`salvageShaders14`、`inside18` 因 Windows 缺少 POSIX `resource` 模块未通过（需在 Linux / WSL 复跑，不计为通过）。

- 仓库与完整 README：https://github.com/Nurburgring-Zhang/ninth-night
- R19 战斗与破坏实机视频：https://github.com/Nurburgring-Zhang/ninth-night/blob/main/media/ninth-night-combat-destruction.mp4
- 公网验收记录：https://github.com/Nurburgring-Zhang/ninth-night/blob/main/evidence/live-verification.json
- TapTap Play 轻量试玩《第九夜：长廊突围》仍在线：https://play.taptap.com/p/uwmbfv-ninth-night-gallery-breakout （独立 2D 俯视切片，不包含 R19 完整版与外景新内容）

完整操作说明、实机截图、花径与海堤外景、取证边界与已知限制见仓库 README。

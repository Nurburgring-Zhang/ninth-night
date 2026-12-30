# 第九夜 · R8

九层城堡的单人第一人称战役。每层有 36 间相连的房间，寻找档案和补给，击败本层首领后返回升降台。第九层之后在天台撤离。

## 开始游戏

发行文件为 NinthNight-R8.html。完整下载后，使用开启硬件加速的桌面 Chrome 或 Edge 打开本地文件。资源和代码都在 HTML 内，游玩不需要网络或安装 Node。首次启动需要读取大文件，加载新楼层时需编译材质。手机上的文件管理器和聊天应用内置预览可能不允许本地 HTML 执行 JavaScript。需支持 WebGL 2，建议使用独立显卡。在同一浏览器、同一文件路径下继续游戏。旧版存档在浏览器允许的同一存储区可复用，不保证跨浏览器和跨文件路径迁移。

| 操作 | 键鼠 |
| --- | --- |
| 移动、疾跑、蹲伏 | WASD、Shift、C |
| 射击、举镜、屏息 | 左键、右键、举镜时按 Shift |
| 探身、贴靠或解除贴靠 | Z / X、T |
| 卧倒或起身、爬行 | B、卧倒时 WASD |
| 向左或向右侧闪 | A 或 D 配合 K |
| 格挡、近战 | 按住 G、H |
| 跳跃、翻越或跳下 | J，靠近可翻越的物体并面向边沿 |
| 登上可承重的表面 | U，站稳后可以射击，移动到边沿可落地 |
| 实时性能 | F8 或游戏设置 |
| 换弹、换武器 | R、数字 1 至 4、Q、滚轮 |
| 互动、灯光、地图、摄影、暂停 | E、F、M、V、Esc 或 P |

触屏左侧摇杆移动，右侧滑动转向。点「战术」切换战术键，点「登上」停在可站立的表面，点「攀越」翻到另一侧或跳下，点「枪械」切回。贴靠低掩体后举镜可探出，较高遮挡仍需移到边缘再探身。格挡针对迎面的近身攻击。需要考虑耐力、动作恢复和落地空间。禁止浏览器锁定指针时，可按住左键拖动或用方向键转向，空格射击。

## R8 变化

- 菜单可在大部分模型读入之前响应。窗口右下角显示离线数据进度。载入房间会等待所需表面和模型，较晚楼层可能仍需等待。首次打开仍要读取整个文件。不要在进度完成前关闭页面。
- 主菜单进入「行动档案 → 备份与恢复」，导出当前进层记录、收集档案和开放楼层。换路径或设备后，从这里选 JSON，按预览确认恢复。新备份会替换进层记录，已开放楼层和已收集档案取并集。设置留在原设备。可以先备份本机进度。旧版没有导出按钮，R8 仅可在能读到同一浏览器存储时自动继承旧存档。
- 二至七层各加一处双人哨，守卫观察后可交替警戒、换位和压低身形。最后两层近战敌人能从同伴侧面绕行。细节见 docs/squad8.md。
- 四把武器的手掌及指腹随装填机构移动。手枪空仓时滑套后停，霰弹枪连续装填时保持支撑手。弹壳脱离镜头后参与场景碰撞，每层至多保留最近 64 枚。命中木材、金属、玻璃、织物和石材时，反馈音色不同。
- 12 套外露面部增加独立轮廓、眼神及皮肤材质。36 个双窗房间能从两个方向投光，家具遮住窗光，桌面及玻璃随光线和视角变化。详见 docs/actor8.md、skin8.md 和 light8.md。
- 工作线程为预建建筑及工作台生成两级三角形索引，供命中特效查询。战斗伤害仍由原有射线和角色判定计算。没有切换低精度模型。
- docs/continuity8.md 整理了历史脉络、约束和未解决事项。

## 工程与构建

使用 Node.js 22 或更高版本，在本目录运行下列命令。构建时需要安装依赖，发布后的 HTML 包含这些运行时依赖。默认输出到本目录，环境变量 OUT 可以指定其他完整文件路径。

```sh
npm ci
node build.mjs
node tests/verify.mjs
```

- src/game.js、session.js、maneuvers.js 分别管理界面输入、战役状态与战术动作。plan.js 与 barricade.js 使用相同的箱体尺寸。
- src/rig.js、bipedArms.js、rigMotion.js、sole.js、fallSupport.js、operator.js 管理人物装配、手臂及腿部解算、触地和第一人称联动。
- src/palace.js、carver.js、irradiance.js、contact.js、finish.js 管理几何生成、房间缓存、分层光照和接触遮蔽。pack.js 管理单文件中的二进制资源。首房可在后台构建，若工作线程不可用则回到相同的同步构建过程。
- src/imprint.js、propsWorkshop.js、propsDressing.js、propsObjects.js 管理印字、工位和物件。assets、collection、textures 内的原始资产及清单均为构建必需。docs 内保留原始创作、来源与许可资料，历史设计记录可能早于 R8，当前键位以本说明和游戏内帮助为准。

## 回归测试

```sh
node tests/run.mjs > tests/run.json
node tests/plan.mjs
node tests/tactics.mjs
npm test
node tests/moves6.mjs
node tests/anatomy.mjs
node tests/arms6.mjs
node tests/stride6.mjs
node tests/streams.mjs
node tests/props.mjs
node tests/architecture.mjs
node tests/material-response.mjs
node tests/effects.mjs
```

tests/run.json 是固定随机种子的战役模拟记录，含三档难度及重复回放。tests/verify.mjs 会将每份嵌入的二进制资产与原件逐字节比较。tests/interaction.py 使用 Playwright 驱动桌面与触屏网页输入，隔离了 WebGL。tests/offline.py 直接从本地加载发行 HTML，用 Chromium 软件渲染器逐帧执行。两个脚本都支持通过环境变量 CHROME 指定 Chromium 可执行文件，后者支持通过 GAME 指定发行文件。测试用的帧推进方式无法用于测量玩家电脑的实际帧率。

可选离屏渲染测试需要 Linux EGL、Mesa GLES 3、Python、FFmpeg、可用的中文字体以及 Node 包 @napi-rs/canvas 和 sharp。浏览器测试另需 Python 包 playwright。以下命令在安装这些测试依赖后执行。

```sh
bash tests/offscreen.sh 1 fight reload
bash tests/offscreen.sh 5 pair
bash tests/offscreen.sh 7 desk glass stance
bash tests/offscreen.sh 7 traverse
node tests/portraits6.mjs /tmp/nn8-poses guard:1 heavy:3 runner:8 boss:9
```

## 浏览器复测

在已安装 Playwright 的环境中，用 CHROME 指向 Chromium 可执行文件。GAME 默认为当前目录的发行 HTML。以下命令分别检查桌面、触屏和本地备份。fallback 禁用鼠标锁定和音频，帧调度由脚本控制。

```sh
python tests/offline.py tour fallback
python tests/offline.py touch fallback
python tests/offline.py backups fallback
```

## 实测范围与限制

测试源程序、数值报告与日志在 tests 目录。代码中的 6、7、8 表示对应测试或功能的引入版本。本次执行项目见 tests/audit-r8.json。战役为脚本模拟，几何检查覆盖全部房间。浏览器实跑只覆盖开局的操作路径。每个房间的具体物件、所有动作组合和不同操作系统没有逐一人工通关审看。

角色采用程序建模和分段蒙皮。手指接触仍依赖握姿曲线，倒地采用关节与支撑面近似，未使用全身布娃娃或动作捕捉。攀爬限于经过判定的表面。支撑手的自动化检查测量指定接触点，无法保证所有装备在所有视角下互不穿插。屏幕空间反射遇到画面以外的物体仍会淡出。软件渲染路径保留既有的分辨率与阴影策略，无法据此推断独立显卡或手机帧率。

## 历史与画面复查

docs/NinthNight-Fieldbook.html 是最初的 20 页设定集。docs/history-index.md 列出此前的 24 份交付物。docs/continuity8.md 整理了各轮指令、保留内容和待验证项。新增的楼层复查页使用 src/campaign.js 的房间名、门道、档案和补给位置。查看楼层图不会影响游戏进度。源码包带有 evidence 目录中的 24 帧，可以直接复建复查页。

```sh
node tools/review8.mjs
python tests/review8.py
python tests/audio8.py
python tests/all8.py
```

最后一条命令逐项重跑 34 个 Node 回归脚本，失败时返回非零退出码。它不覆盖包内报告。网页及音频检查另需本机 Chromium 与 Python Playwright。音频检查在单独页面导入实际声音模块并测量 Web Audio 输出。交互、离线游戏、画面及音频需要分别验证。

重新生成全部静帧时，可在安装 @napi-rs/canvas 0.1.100 与 sharp 0.35.6 等可选依赖的 Linux 测试环境中执行下面的命令。渲染涉及随机数、字体与驱动，复测产生的图像可能略有不同。默认目录为 evidence。若要保留原图，先将 STILLS 指向另一个目录。第一次一层渲染的举镜动作与换弹重叠，因此最后单独拍摄了一层举镜。重复帧只保留最后一次的结果。

```sh
export W=1000 H=563 RES=1.18
bash tests/offscreen.sh 1 fight reload
bash tests/offscreen.sh 1 ads
bash tests/offscreen.sh 2 desk
bash tests/offscreen.sh 3 hero
bash tests/offscreen.sh 4 desk
bash tests/offscreen.sh 5 pair
bash tests/offscreen.sh 6 desk
bash tests/offscreen.sh 7 desk corner
bash tests/offscreen.sh 8 hero
bash tests/offscreen.sh 9 hero
```

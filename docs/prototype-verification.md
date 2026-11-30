# 原型验证记录

日期：2026-10-29。当前交付为 Babylon.js 3D 版本；最初 2D 验证不作为当前 3D 验收证据。

## 自动检查

`npm test`：9 组测试通过。

- 自动输入选择优先内置麦克风，显式设备/系统默认选择得到保留；权限与读取失败分别显示恢复信息。
- YIN 输入覆盖 44.1/48 kHz、90/130/220/360/700 Hz、不同音量和谐波、静音及确定性噪声。
- 对数映射、嘴部移动路径碰撞、食物仅消费一次、身体变胖、连击倍率和漏吃断连击。
- 连续速度增长、积分路程、按鱼干单调增加的胖瘦参数。
- 小炒扣血、音高环成功/失败、死亡停止、不同帧率模拟时间一致。
- 使用参考高度控制器跑原始完整关卡：存活到 60 秒，7 环通过，鱼干超过 60 份；新局重置。

`npm run build` 和 `git diff --check` 通过。Babylon.js 主包约 1.06 MB / gzip 259 KB，其他 shader 等模块按需加载；构建存在包体积提醒，未做深度引擎裁剪。

## 麦克风问题证据与恢复

用户截图显示 Chrome 已获得权限，但当前设备为 Olympia 手机麦克风；macOS 提示该麦克风断开。另一截图确认内置麦克风可以收到声音，但个人音域校准会阻挡进入游戏。按用户要求，已删除音域采集/校准，改为固定 100–400 Hz 直接玩。

浏览器模拟复现：输入轨道在获取时已 muted，旧代码仍进入校准，等待“连接中断”断言失败。现在在进入游戏前检查轨道状态，运行中继续检查，避免漏掉早于监听器注册的设备中断。

Playwright CLI + 浏览器内 Web Audio 合成信号验证通过：

1. 显式选择不可用设备，显示“麦克风连接中断”。
2. 切换另一个模拟设备，直接进入声控游戏，不出现采集按钮。
3. 140 Hz、320 Hz 信号通过真实 AnalyserNode 和 YIN 链路进入游戏输入提示。
4. 派发设备结束事件，立即暂停；选择键盘继续后能恢复游戏；返回首页释放音频。

自动优先内置和手动偏好保存均已实现。首次授权前设备名称不可见时，授权后再次查找内置设备。测试中的媒体源和设备列表为模拟，不代表实物麦克风、系统权限或手机连续互通完成了硬件验收。

## 浏览器与画面

使用本机 Chromium 运行 Babylon.js WebGL2；检查第三人称跑道、Kenney Cube Pets 角色、透视、光照和模型伸缩。键盘试玩 6.5 秒后确认吃到 8 份鱼干、胖胖值增加；空格暂停时计时冻结，继续后恢复。截图保存在本地 `output/playwright/`，不入版本库。

## 未覆盖

- 真实麦克风录入质量、不同人声与嘈杂环境，需要真人试玩；没有录制或保存用户音频。
- 尚未完成 Edge / Safari / Firefox 和低端 GPU 验收。
- 完整关卡自动通过是逻辑可达性验证，不代表玩家觉得难度和爽快感已经合适。
- 原型无音效、移动端触控、外部美术资产和线上部署。


## 多角色与演出回归（2026-10-29）

- 六个 CC0 GLB 已核对 body、四肢和 idle/run/gesture-negative 动画通道；左右选择双向循环测试通过。
- 13 项 Node 测试通过；TypeScript 类型检查通过。
- Chromium 实测方向键循环、鼠标箭头选择狐狸、键盘开跑使用所选角色；入场截图确认原始体型亮相。
- 实测入场空格跳过、暂停/恢复、自然扣血死亡进入特写、结束后结算、重开再次入场及 Esc 回菜单。
- 截图：output/playwright/entry-compact.png、death-closeup.png。截图不提交。
- 本轮未重新验证真人麦克风输入；未增加角色专属技能，各角色共用判定与数值。


## 随机无尽模式

- 15 项测试通过；20 个随机种子各模拟 360 秒，输入变化限制为真实键盘速度。验证跨五区域并循环后仍可继续、模型数据窗口有界、同种子可复现、不同种子布局不同。
- 无固定终点，只有生命归零结束；HUD/结算显示距离、区域和轮次。
- Kenney 场景素材逐个保留官方许可证。所有新装饰几何改为官方 GLB 或 Particle Pack 贴图。
- 本轮未重新验证真人麦克风，长程生存验证使用自动化受限输入，不等同于真人难度体验。

## 天气与背景层次

- 17 项测试通过，涵盖所有场景模型/许可证/天气贴图随包发布、五区天气配置、交界权重连续与无尽随机路线。
- 每个区域配置独立的粒子、风向、雾距、主光和环境光；最后 80 米逐渐混合，下一区域接续不会清空整屏。
- 新增 31 个 Kenney 模型；近景/远景共享固定 24 个回收场景块，不随游玩时长无限增长。
- 独立禁用热更新的浏览器用于逐区画面验证，避免开发期间的自动刷新打断检查。

## 键盘默认玩法与直接升降

- 主菜单“开始奔跑”默认键盘；麦克风入口移到实验玩法。
- 空格 / W / ↑ 抬高，S / ↓ 降低，Esc 暂停；松手保持高度。
- 键盘位移按物理子步计算，短暂起步缓动，松手及反向不保留目标高度拖尾。
- 19 项自动测试通过，新增起步、松手、反向、上下边界与 20/120 FPS 一致性验证。
- 类型检查通过；真实浏览器验证默认开始、跳过入场、空格输入保持游玩、Esc 暂停通过。未进行长时间人工手感评估。

## 音效与循环音乐

- 6 个 Kenney Interface Sounds 音效、2 个 drakzlin Action 循环音乐，原文件和来源许可随仓库保留。
- 21 项自动测试通过。声音测试覆盖交互前不启动、死亡提示不被停止 BGM 吞掉、暂停、静音、麦克风抑制、重复帧不重播拾取、区域音乐切换和失焦清理。
- 浏览器真实 Web Audio 验证：8 个文件成功解码，全部 RMS > 0；两段音乐各约 48 秒；游戏中恰有一个循环音源，暂停后为 0；静音状态刷新后保留，静音时不创建 AudioContext。
- 自动化未代替实际扬声器/耳机试听，最终音色与混音舒适度仍需人工体验。
- 本轮生产打包两次长时间停在 transforming，已停止等待；未将生产构建记为通过。本地 Vite + 浏览器 Web Audio 链路通过。

## 死亡演出修正

- 移除死亡瞬间 180 度转身、侧倾和线性缩身；保留死亡前的身高与胖瘦。
- 原素材 gesture-negative 动作只播一次，最后 20% 停留；结算不循环摇头。
- 1.25 秒演出先对准角色，再绕至侧前方；镜头取景按身高放宽。关闭死亡抖动和持续红屏；减少动态效果时不移动镜头。
- 21 项测试、类型检查通过。浏览器检查全部六种动物、额外最低/最高身高，共 28 个关键帧；核对旋转、体型、最终姿态稳定性，并检查截图。减少动态效果镜头不动检查通过。
- 本地默认 Vite 热更新服务出现 ECANCELED read 崩溃；本次预览改用 `/tmp/tapir-weather-vite.mjs` 的无 HMR 服务运行在 5173，后续源码修改需要重启该服务。

## 高分屏清晰度

- 根因：旧硬件缩放 `max(1, DPR/1.5)` 将 Retina 画布降采样。浏览器复现 DPR=2、CSS 1280×720 时缓冲仅 960×540。
- 修正为设备像素比倒数，最高 2 倍；保留 MSAA。窗口 resize / ResizeObserver 更新尺寸，帧开始时检测仅 DPR 变化；引擎销毁时移除监听。
- 23 项自动测试通过，包括 1/1.25/1.5/2/3 DPR、密度单独变化与监听清理。
- 浏览器验证：DPR1→1280×720；DPR2→2560×1440；CSS 960×600→1920×1200；仅 DPR 切到1.5→1440×900；DPR3仍封顶2560×1440。GUI纹理逐项匹配画布，硬件抗锯齿开启。
- 高分屏 GPU 像素处理量增加；本轮未进行长时间低性能设备帧率测试。

## HUD 社区素材替换

- 引入 Kenney UI Pack – Adventure 1.0（Double PNG）和 Game Icons（White/2x），均为作者发布的 CC0 资源。原许可、来源、原文件名已保留。
- HUD 改为得分/生命面板、独立旅程面板与进度条、紧凑暂停/设置/声音图标；菜单按钮统一素材，取消全屏顶部渐变遮罩和 HUD 文本厚重投影。
- 浏览器验证默认开跑、图标暂停/键盘继续、M 静音图标切换通过。显示夹具验证生命 1/3、分数 12,780、熔火地狱区域，全部引用图片加载成功；截图检查菜单、游玩与填充数据布局。
- 底部按键提示使用同套面板保证浅色跑道上的对比度。本轮未进行移动端触屏长时间测试。

## 环境光与场景阴影（2026-10-30）

- 引入 Poly Haven / Greg Zaal 的 Kloppenheim 06 原始 1K HDR（CC0），用于材质环境光，不替换卡通背景。原文件 MD5 与来源记录随仓库保留。
- 添加 ACES 色调映射、分区域环境光强度、2048 PCF 阴影；阴影投射只收集角色和附近场景模型，回收节点同步注销。
- 浏览器复现实例 receiveShadows 设置无效警告，确认 Babylon 实例从 source mesh 继承；改为模板加载后设置共享源模型。最终浏览器控制台无错误或警告。
- 神庙截图发现自阴影条纹，调整 bias / normalBias 和阴影强度后明显减少；提高地狱跑道底色与补光，避免近景道路接近纯黑。
- 24 项测试、类型检查通过。浏览器检查五区及第二圈截图 lighting-0.png 至 lighting-5.png；HDR ready，阴影贴图 2048×2048，第二圈森林 124 个投影 mesh。
- 额外跳转 16 个区域位置（跨三圈）：所有模板接收阴影，投影列表中的 disposed mesh 始终为 0；场景 mesh 在 425–803 间、注册节点在 136–303 间随区域变化，没有逐圈累积趋势。这是场景切换回收检查，不代表连续长时间性能验收。
- 未验证低端 GPU 帧率、WebGL1 降级及生产构建。整体画面仍有大块空地、重复景观与天际线单调问题，本轮不视为“高级感”目标完成。

## 场景密度与层次（2026-10-30）

- 森林连续岩壁改为错落树林和偶发岩石，增加近景花草/灌木簇；其余区域补充各自已有素材。没有新增自制装饰模型，也没有新增下载依赖。
- 24 项测试和类型检查通过。浏览器截图检查五区域及第二圈森林（scenery-0.png 至 scenery-5.png），玩法中心保持清晰；检查发现统一拓宽地面遮住熔岩，随后改为按区域平滑恢复原宽度。
- 16 个区域切换样本：mesh 533–1743、注册节点 184–590，随区域复杂度变化，未出现逐圈增长；已销毁对象不留在阴影列表。
- 当前 Chromium、1280×720、森林静态场景中采样 120 帧：帧间隔中位数和 P95 均约 16.7ms，引擎约 60 FPS。该证据仅代表本机短时静态场景，不代表低端 GPU 或连续移动加载性能。
- 装饰数量增加会增加模型遍历及投影开销。天堂/神庙的主体组合仍较重复，角色选择主菜单和演出也需要继续做整体审美验收；本轮不宣布高级感目标完成。

## 神庙与天堂组合变化（2026-10-30）

- 两区各四种按种子选择的近景组合：神庙含完整建筑、柱廊、倒塌遗迹、庭院；天堂含金门、小圣殿、雪树庭院、星形雕塑。继续使用已有 Kenney 原模型，不加入自制装饰几何。
- 截图 composition-2.png / composition-3.png 验证近景轮廓和跑道可见性。天堂云精灵从普通透明改为 additive，截图 cloud-additive.png 确认灰黑烟雾变为明亮云雾；不改变火焰混合方式。
- 类型检查通过。连续场景测试从 1280m 移动至 1565m，900 帧，跨神庙/天堂交界；本机中位数和 P95 帧间隔均约 16.7ms，最多 855 个 mesh、固定 24 个场景块、投影列表 disposed mesh 始终 0。测试为视觉/回收夹具，会恢复生命，不能视为真实玩家生存测试。
- 本轮尚未验证所有种子下的模型重叠，也未完成低端设备性能、生产打包和主菜单整体质感验收。

## 主菜单信息层级与入场衔接（2026-10-30）

- Babylon GUI 主菜单增加左侧半透明深色阅读区；原名称分两行排版，保留完整用户文案。开始奔跑作为主按钮，操作说明/实验玩法/素材制作并排为辅助入口。
- 角色介绍采用现有 UI Adventure 九宫格背景；调整菜单镜头，使角色与选择箭头分离。进入游戏、演出和其他弹层时介绍背景隐藏。
- 浏览器检查菜单、角色切换和开始截图（menu-final.png / menu-pig.png / menu-started.png）。真实键盘切换、Tab/Enter 开始、空格跳过、Esc 暂停/返回、鼠标操作说明均通过；类型检查通过。
- 入场跳过原本会立即拉长角色但缓慢拉远镜头，截图出现角色出框。现记录上一帧演出状态，入场切入游玩时立即采用跑步镜头，最终截图角色完整入镜。
- 1280×720 已检查。窄屏布局、全部辅助入口和六角色全套演出未在本轮重新验收；不据此宣布整体质感目标完成。

## 生产产物完整流程（2026-10-30）

- 当前代码 `npm run build` 成功（TypeScript + Vite），Vite 阶段约 7 秒，产物约 14MB。这条新证据取代此前生产构建未完成的状态。
- 构建仍提示主 JS chunk 约 1.90MB（gzip 约 464KB）；不通过提高警告阈值掩盖。尚未验证弱网首次加载。
- 使用 `vite preview` 在 4173 上测试 dist，网络中没有 `/src/` 模块请求；六角色各自自然完成入场、开跑、暂停、恢复、返回菜单通过。
- 重载监听期间无页面异常、无 HTTP >=400；65 个 GLB、8 个音频资源请求成功。音频已请求不等于本轮人工试听验收。
- 960×600 菜单截图检查无文字溢出；原始 1280×720 六角色暂停截图存在 production-character-0.png 至 production-character-5.png。
- 同一局未操作自然结束，结算为 840 分/38 鱼干/19 最长连击/3 穿环，再跑一局正确返回入场演出。首个等待窗口超时后检查确认该局仍在游玩，继续观察同一局，没有重开。自然死亡动画关键帧未在本轮捕获，不能将结算截图代替动画验收。
- 全部 24 项测试再次通过。整体审美、弱网首屏和低端设备仍未全面达标，目标继续保持未完成。

## 结算成绩展示（2026-10-30）

- 新增专用 Babylon GUI 结算展示：原 Kenney 奖杯图标、九宫格面板、大号分数、已有 C/B/A/S 等级、距离/鱼干/连击/穿环四项统计及成长值；重开与返回并列。
- `finish()` 使用真实 Run 数据调用结算展示，aria-label 包含距离、区域、轮次和统计；通用弹层帮助文案改为 Tab/Enter/Esc，去掉暂停页内“Esc 暂停”的歧义。
- 浏览器显示夹具检查零分与 12,780 分、1280×720 和 960×600；检查两按钮键盘回调分别触发 retry/menu，切到其他 screen 后结算背景隐藏。截图 result-0.png / result-12780.png / result-960.png。
- 类型检查及最新生产构建通过。此轮结算截图是数据夹具，真实自然死亡→结算→重开流程的前一轮证据仍有参考价值，但未代替新结算页的再次端到端运行。

## 穿环与拾取反馈（2026-10-30）

- 反馈按鱼干数、穿环数、受伤序号分别触发，避免穿环复用普通拾取样式。穿环使用原 Kenney circle_01 光环及薄荷色星点，拾取金色、受伤橙红；反馈粒子使用独立渲染层，避免被伸长身体遮挡。
- 浏览器可执行断言：鱼干触发 1 个系统，随后穿环总数 3；重复 update 20 次仍为 3；2.5 秒后系统归零、纹理数恢复 20；新 Run 清理未完特效。减少动态效果时速度拖线 emitRate 为 0，脚步与爆发粒子减量。
- 截图 feedback-pulse-front.png 验证独立层上的光环可见；早期普通层截图光环被身体遮挡，已修正。截图为反馈夹具，不是完整自然穿环录像。
- 24 项测试通过。首次修改类型检查通过；追加反馈渲染层后的类型检查尚在 session 24971 中。生产构建 session 83884 / PID 48243 在 transforming 阶段仍活跃，未因等待超时重启；构建启动后又补了 renderingGroupId，故该次结果也不能单独证明最终源码产物，后续需核对或重建。

## 反馈最终源码构建复核（2026-10-30）

- 继续轮询上一轮现存类型检查和构建进程，均正常退出 0；没有因观察超时重启。
- 首个构建耗时约 271.6 秒，产物含 gate-pulse 但缺少最后追加的 renderingGroupId=1，因此明确不作为最终源码交付证据。
- 待旧进程结束后重新执行 npm run build，退出 0，Vite 阶段约 621ms；直接检查 dist 主脚本 transient 方法，确认包含 renderingGroupId=1 及 gate-pulse。最终源码类型检查与生产打包均通过。
- 大 chunk 警告仍存在；此轮未添加弱网性能证据，也未以构建成功代替整体美术验收。

## 城市车辆资产（2026-10-30）

- 从 Kenney 本人在 OpenGameArt 的 Car Kit 3.1 发布页获取原包，核对 CC0 原始许可，保存三种原始 GLB、配套 Textures/colormap.png、来源说明。
- 城市按种子选择轿车/出租车/配送车，分布于街边空隙。继承场景块回收和附近阴影，不改变跑道碰撞规则。
- Chromium 实景 cars-1.png 检查；该城市窗口 20 辆车的包围盒均在跑道 x=±3.5 之外（最近约 ±4.69），底部 y≈0；无模型/贴图加载错误。
- 24 项测试、类型检查与生产构建通过。尚未穷举所有种子的车辆/街边道具重叠，也未完成弱网首屏评估。

## 城市停车与绿化避让（2026-10-30）

- 浏览器对 20 个种子进行世界坐标包围盒检查，复现车辆与灌木、树木、路锥重叠；不是车辆驶入跑道，而是街边装饰随机区与停车位重合。
- 将绿化基点限制在场景块前半段 z=-5..-1，给 z=6.5 的停车位留出空间；保留原随机调用次数、车辆种类及数量。
- 相同 20 个种子复验，车辆与建筑/树木/灌木/路锥/垃圾箱/路灯/遮阳伞在 XZ 平面两方向同时超过 0.1 的重叠数为 0；每窗口仍有 11–21 辆车。截图 city-parking-clear.png 已检查。
- 本轮类型检查首次退出 137（没有编译诊断，原因尚未确认），确认已结束后重新执行，session 9323 仍运行；不把它记为通过。改动后的生产包未重建，开发预览已更新。

### HUD visual hierarchy and original input prompts (2026-10-30)

- Removed repeated dark HUD panels; score, life, fish and combo remain on the left, with a narrow journey indicator at top center. Added text shadows for open-scene contrast.
- Imported three unchanged Double PNG keyboard glyphs from Kenney Input Prompts (OpenGameArt archive, bundled CC0 license); preserved source links and added in-game credits. Keyboard mode shows graphic prompts; experimental voice mode retains device status text.
- Browser: actual menu → entry skip → play → pause → resume passed. M mute state and icon matched. Populated HUD asserted 12,780 score and life opacities 1/0.2/0.2; all images loaded. Keyboard/voice hint visibility assertions passed.
- Inspected screenshots at 1280×720 and 960×600 (`hud-playing.png`, `hud-refresh-960.png`). The latter uses a HUD fixture over a frozen forest scene; it does not verify hell scenery. No mobile portrait or real microphone check in this change.
- Initial build exited 137 in tsc without a TypeScript diagnostic. A separate typecheck passed. Latest full build is tracked separately until completion; do not infer full-build success from the browser checks.
- Follow-up: full production build from the HUD change completed successfully (session 80491). Six world/HUD snapshots were captured, including the second forest cycle. Heaven exposed weak white-text contrast, so a subsequent correction switches top HUD text to dark ink on bright skies and adds a compact original Kenney backing behind key prompts. This follow-up requires its own validation.
- Contrast follow-up verified: reran all six world/HUD snapshots; inspected heaven rendering with dark top text and backed key icons. Runtime assertions passed for forest 120m, heaven 1470m, hell 1920m, and hell→forest transition at 2240m. Voice mode hides both key glyphs and their backing while showing status text.
- Latest `npm run build` passed (session 10939, 695ms Vite phase); main chunk is still ~1.91 MB before gzip, with the existing size warning. This confirms build validity, not low-end GPU or weak-network performance.

### Character silhouette experiment rejected (2026-10-30)

- Inspected Cube Pets mesh vertices and run animation channels. Legs have authored translation/rotation/scale channels; the observed shape problem is not evidence of accumulated leg-position drift.
- Tried a waist taper plus belly-weighted girth in `deformCat`, tested all six assets at height 5.2 and 80 fish. The unit suite (25 tests for that experiment) and build passed, but visual inspection of the pig showed a long angular pear silhouette, not a convincing improvement. Reverted the deformation and its experimental test completely.
- First cat screenshot was incomplete due to asynchronous scene readiness; it is not visual acceptance evidence. Six finite-bounds assertions only establish valid numbers, not good appearance. This experiment does not establish improved character quality.
- Next character work needs a deliberate treatment of the stretched mesh segment, with stable head and mouth height and visually inspected low/middle/high poses; coefficient-only taper is not sufficient.

### Heaven: suspended road and authored island supports (2026-10-30)

- Heaven now fades out the continuous roadside banks, exposing the lower blue plane. The fade follows the existing 80m biome blend and restores banks on exit. Warmed the road and reduced the lower plane's color brightness to separate it from white platforms.
- Near heaven compositions now stand on the existing Kenney Platformer Kit `block-snow-overhang-large` model, resized to 8×9m with its top aligned to y=0. No newly fabricated decorative model or new asset dependency.
- Browser world-bounds checks at 1260/1310/1350/1470/1720/1760/1800/2250m passed: island supports stay outside x ±3.5, tops align within .01m, bank visibility follows 1→.5→0 and 0→.5→1, and near supports recycle from 24 at 1470m to zero at 2250m. Checks use one deterministic seed, not exhaustive seeds.
- Captured and inspected final `output/playwright/hud-biome-3.png`; white island tops, warm road and blue lower background are now distinguishable. Latest `npm run build` passed (861ms Vite phase). Existing ~1.91MB main chunk warning remains. Low-end GPU and natural full-run acceptance remain outside this check.

### Height gates: remove scaffold, add authored halo and explicit states (2026-10-30)

- Removed the 6m poles, horizontal arms and floor stripe. Gates retain a crisp gameplay rim, now accompanied by the existing original Kenney `circle_01` halo; two existing `pillar-square` models mark the crossing location.
- Ring color follows actual alignment (±.22m), successful crossing or missed crossing. Passed rings fade over 4m, with a modest expansion disabled for reduced motion. Collision/score thresholds remain unchanged in core.
- Browser assertions passed for aligned/neutral/success/miss states, .5 opacity at 2m behind, reduced-motion scale 1, and gate removal. Inspected final forest screenshot `gates-authored.png`; halo alone was too faint, so the crisp rim was retained. Other biome readability and natural run scoring were not revalidated in this change.
- Latest production build passed (session 8062); existing main chunk size warning remains.

### Gate cross-biome review and city road orientation (2026-10-30)

- Captured gates at the same relative distance/alignment in forest, city, temple, heaven and hell. Inspected city/heaven/hell screenshots; neutral and aligned rims remain distinguishable. This is a static readability check, not full natural gameplay acceptance.
- Cross-biome review exposed transverse pale bands in the city: Road Kit `road-straight` runs along its local X axis. Rotated the model before computing bounds, fitted the outer tile to world-space 7×10m, and aligned the top at .012m. This preserves the original road asset/material.
- Browser assertion across all 20 recycled road tiles confirmed 7m width, 10m length, .012m top, and contiguous adjacent Z bounds within .001m. Inspected corrected city screenshot `gate-biome-1.png`; repeated transverse strips are gone.
- Latest `npm run build` passed (session 46243). Character movement/art direction remains undecided; an optional preference question was asked, and no gameplay paradigm change was made pending a reply.

### Keyboard retry after asset failure (2026-10-30)

- Reproduced by aborting `animal-cat.glb`, removing the fault, pressing Tab then Enter: the failure screen remained because the key handler returned before calling `ui.key` while `ready=false`.
- The not-ready branch now forwards modal button keys to `ui.key` while still preventing gameplay actions from running. No load or movement rules changed.
- Browser held one model until progress showed 68/69, released it to reach menu, aborted it on a fresh load, confirmed the failure screen persisted, then restored the request and recovered using the actual Tab/Enter retry action (no scripted reload for recovery). Network/console errors during the aborted request are intentional fault injection.
- Latest full build passed (session 38486, Vite 670ms); diff whitespace check passed. This is recovery UX validation, not evidence that overall visual quality is finished.

### Entry/death musical cues (2026-10-30)

- Replaced Interface Sounds maximize/close cues with Kenney Music Jingles `jingles_pizzi04.ogg` and `jingles_hit15.ogg`, at runtime gains .28/.35. Kept existing lifecycle: no repeated cue per frame, death cue survives music stop, pause/background/mute/voice mode silence audio.
- Official pack page confirms CC0; official archive download returned 403. Selected files and mirror license inventory fetched from pinned game-forge commit 2b25427358dbfb6badd47f658ba71a6de748e548 and verified against Git blob hashes. Audio README records the distinction between mirror provenance and inaccessible original archive.
- Added non-repetition assertions for entry and death cues to audio lifecycle test. All 24 tests passed. Full build passed (683ms Vite phase).
- Browser decoded all eight shipped soundtrack buffers with non-zero RMS; one BGM loop active during play, zero after pause; mute persisted across reload without creating an AudioContext. These verify playback infrastructure, not subjective speaker/headphone listening quality. No claim of auditory acceptance is made.

### Main-menu composition and UI Pack buttons (2026-10-30)

- Replaced hard-edged left menu shade with a canvas gradient that tracks GUI texture width; character and scene now remain visible through the transition. Existing title and character copy preserved.
- Buttons now use the existing original Kenney UI Pack yellow/grey PNGs with their 192×64 nine-patch bounds, dark labels, and the existing hover/focus behavior. Increased character description font to 18, left-aligned it, removed its text shadow, and reduced card opacity.
- Browser covered character selection, start/entry skip, play, pause and return. A prior coordinate-based controls click missed at 960px; replaced its acceptance with actual Tab/Tab/Enter navigation and verified the controls screen opened.
- All six descriptions measured below available height at 960×600 and 1280×720; screenshots inspected. Main-menu gradient resizes without a new renderer or DOM overlay. Mobile portrait and high-DPR screenshot checks were not repeated.
- Production build passed (4.72s Vite phase); current main chunk size warning remains.

### Multi-cycle rendering and restart resource check (2026-10-30)

- Real browser at 1280×720, DPR 1, WebGL 2: 1,200 requestAnimationFrame iterations with .25s simulation steps (15× simulation stress) reached 5,984.95m. Health was restored for coverage; this does not test natural survival/balance.
- After 30 warm-up frames: frame interval median 16.7ms, p95 16.8ms, max 16.8ms. These are measurements of this browser/device, not a low-end GPU guarantee. Data saved in `output/playwright/fullcycle-stress.json`.
- All sampled scenery slot counts were 24; no disposed shadow caster was referenced. Materials rose from 54 to 102 during initial biome use and then stayed at 102 across subsequent regions. Mesh and particle counts changed with biome and transient effects rather than increasing monotonically.
- Five consecutive restarts with the same seed each settled to exactly 1741 meshes, 102 materials, 21 textures, 9 particle systems, 1 before-render observer and 24 scenery slots. No accumulation found in this bounded check.
- No speculative performance code changes were made: this run did not establish a bottleneck. Remaining quality work includes character stretch silhouette, stronger scene art direction, and real audio listening; this does not mark the overall goal complete.

## HUD typography and grouping — 2026-10-30
- Inspected actual Volt UI and Hyper Casual UI previews: did not adopt either whole kit (dark RPG / saturated mobile styling). No paid assets purchased.
- Integrated unchanged Kenney Future font from the existing Kenney UI Pack 2.0 archive for score, combo and result totals. Load before entering menu; failure falls back to system font. Source/license recorded in assets README.
- Grouped fish and health in one row, compacted secondary statistics, and introduced a canvas gradient at the top so white HUD text remains stable across bright/dark biomes. Removed sky-color text switching.
- Build passed. Real browser start/skip/pause/resume/mute and populated score/health checks passed, all HUD image assets loaded. Captured all five biomes at 960×600; inspected heaven and hell, plus 1280×720 forest and populated HUD. No browser console errors.
- This is a hierarchy/readability improvement, not final HUD art acceptance. Health art, action icons and lower hint panel still need a cohesive final visual pass; no claim that the overall premium-quality goal is complete.

## HUD asset consistency — 2026-10-30
- Replaced ruby life markers with original Kenney New Platformer full/empty hearts; health now differs in shape/fill instead of opacity alone.
- Replaced Adventure circular bases with UI Pack 2.0 button art and matching black Game Icons. Removed the thick Adventure frame under keyboard prompts; retained the original Input Prompts glyphs over a bottom fade.
- Visual inspection caught an incorrect local-coordinate gradient creating a hard rectangle at the bottom. Fixed to texture coordinates and keyed recalculation by both viewport dimensions; moved background behind guidance text.
- Build passed. Browser start/skip/pause/resume/mute passed after explicitly resetting the fixture's persisted mute state. Simulated health 3→2→1→0→3 at both 960×600 and 1280×720: all full/empty counts correct, every image loaded. Captured/inspected populated HUD and smaller viewport. This validates UI health display, not a new end-to-end collision test.
- No paid resources acquired. Overall premium-art target remains unfinished; actor proportions, repetitive scenery and remaining menus still need work.

## Hell scenery variety — 2026-10-30
- Identified deterministic visual repetition: crypt choice depended on index parity, which also determines left/right side; every segment repeated crypt, rocks, obelisk and paired fires.
- Four seeded near compositions now alternate crypt yards, gates, broken grave/fence gardens and altar/obelisk groups. Three distant silhouettes mix rock/pine formations, obelisk groups and large ruins. Added five original Graveyard Kit GLBs, 149,640 bytes total, with existing original CC0 license.
- Broadened hell banks from 17 to 40 units so distant buildings stand above ground rather than outside the bank over lava. Heaven keeps its original 17-unit bank/visibility transition.
- 24 automated tests and build passed. Browser inspected a populated hell scene; 20 seed/distance checks across first/second cycle verified all four compositions occur on both sides, 24 scenery slots, zero disposed shadow casters, no scenery intersecting the 7-unit lane. Particles remained 57 across those rebuild samples. Ground bounds check uses the full 43.5-unit outer bank extent.
- This validates composition variety and placement, not final art acceptance or long-run performance on low-end hardware.

## Complete authored crypt architecture — 2026-10-30
- Original GLB inspection confirmed that `crypt-large`/`crypt-small` walls are 1 unit high and their matching roof modules have independent zero-height origins. Prior scenery instantiated only the walls, producing open shells.
- Added a shared composite builder: place unchanged wall+roof, align roof base to wall top using bounds, scale the complete structure together. Applied to near crypt compositions and far buildings. Imported original small roof; reused already-shipped large roof.
- Browser screenshots verify complete pitched roofs. Twenty seed/distance cases across two cycles check every composed crypt roof seam within 0.001, wall base grounded, 24 slots, all four compositions on each side, no lane intrusion or bank overhang, no disposed shadow casters. Build and 24 existing tests passed.
- Also checked Graveyard colormap against the original archive: identical SHA-256, so unusual green props are not caused by an accidentally substituted texture file. No speculative recoloring applied.
- Overall visual goal remains active; this fixes incomplete building assembly, not the remaining character silhouette or overall art direction.

## Height targeting HUD — 2026-10-30
- Added a compact right-edge height gauge using original Kenney slider art. Pointer tracks current height directly, without easing lag; approaching gates within 60m show a mint pass window and a gold precision window. Passed/distant gates hide target overlays.
- Exported existing pass (.62) and perfect (.22) tolerances from core; collision, 3D gate color and HUD reference those same constants. Difficulty and scoring unchanged.
- 24 tests and production build passed. Browser start/skip/pause/resume/mute and image loading passed. At 960×600 and 1280×720, simulated low/mid/high heights verify pointer coordinates, clipped gate bands, aligned marker inclusion and stale target hiding. Screenshot inspection caught stretched rail caps; fixed with nine-patch and rechecked.
- Captures use a synthetic HUD state over the live scene to isolate layout; they are not evidence of natural-play difficulty or subjective feel. Full aesthetic target remains unfinished.

## Real keyboard run and pause recovery — 2026-10-30
- Drove the actual app through browser keyboard events for 30 seconds, without writing run state or changing its clock. Controller read scene/HUD positions to choose key direction. Result: 366m, 40 fish, 2150 score, 3 health; normal acceleration/collisions/scoring were active. This is automation evidence, not subjective human playtesting.
- Found/reproduced that Escape on the paused screen returned to the menu and discarded the run. Added an explicit per-screen Escape action to Babylon GUI; paused screen resumes with updated visible/accessible copy. Other screens retain their existing return semantics. Suppressed Escape key repeat before UI dispatch.
- Real browser regression: pause freezes distance; second fresh Escape resumes at the same distance/score; held/repeated Escape stays paused; opening controls then Escape still returns to menu instead of invoking a stale resume callback. Build passed.
- Separate unmodified gameplay run held maximum height, naturally missed rings, died at 316m, entered death cinematic and result, then restarted through normal keyboard actions. Restart verified score 0, fish 0, health 3. Captured real gameplay, pause, death and result screens under output/playwright/.
- Overall premium presentation remains unfinished. These checks do not establish human comfort, long-run difficulty balance, or low-end GPU performance.

## Results as a scene composition — 2026-10-30
- Removed the large opaque Adventure result panel; results now occupy a 500px left column over the existing menu fade, leaving the character and scene visible on the right. Metrics use light transparent backgrounds, score dominates, long score strings scale down, and existing Kenney buttons remain. No DOM UI introduced.
- Verified that result already held death progress at 1; the issue was occlusion, not a missing hold. Adjusted the death camera's final framing to leave room for the left results. Added an explicit result-stage flag so reduced-motion users get a static cut only at result entry, without the orbit.
- Visual checks at 0 / 12,780 / 9,999,999 points; both button callbacks and removal of results on menu return passed. All 72 combinations (6 pets × 3 heights × 2 viewport sizes × reduced-motion on/off, with 100 fish) project entirely within the viewport and outside the results column; final camera remains stable. Screenshots inspected for regular and reduced-motion composition.
- Production build, 24 automated tests, and diff whitespace check passed. These are fixture-based composition checks, not new subjective art acceptance. Character stretch/proportions remain an open aesthetic issue.

## HUD visual refinement — 2026-10-30
- Replaced control backgrounds with original flat Kenney UI Pack sprites, aligned score/food/health, changed main score to bold legible digits with long-score sizing, reduced top shade from 220 to 170 design pixels.
- Keyboard help dims after 10 seconds; remains visible and readable. Babylon GUI retained throughout.
- `npm run build` and `git diff --check` passed. Real main-page keyboard start, pause/resume and mute passed through Playwright. Two viewport sizes (960/1280) exercised full/empty health transitions and loaded image sources. High-score screenshot is a fixture, not earned gameplay.
- Screenshots: `output/playwright/hud-assets-playing.png`, `hud-refined-960.png`, `hud-refined-1280.png`.
- This is a HUD refinement, not evidence the overall premium-art goal is complete. Character proportions and broader scene art direction remain unresolved.

## Forest landmark variety — 2026-10-30
- Added seven unchanged CC0 Kenney Nature Kit assets (66,700 bytes): logs, stacked firewood, old stump, two stone forms, small closed tent, round pine. Sources/license recorded in assets README.
- Replaced the repeated tree/bush/rock arrangement with four seeded compositions: grove/mushrooms, camp, fallen wood, pine/stone outcrop. Variants occur on both sides. Ground clusters reserve the landmark strip to reduce accidental clutter.
- `npm run build`, 24 tests and `git diff --check` passed. GLB metadata verified all added files have no external image dependency.
- Browser fixture: 10 seeds × distances 120/2370 m, all four variants on both sides, all scenery outside lane x ±3.5 and within bank bounds ±43.5, 24 slots, no disposed shadow casters. Additional 49 updates on the same Run (60–300 m) verified slot recycling remains bounded (24 slots, mesh count varies with composition, no disposed casters).
- Viewed screenshots `output/playwright/forest-variety-0.png` and `forest-variety-1.png`; these are seeded scene fixtures, not recordings of a full playthrough. Low-end GPU performance remains unverified. Overall art quality goal remains open.

## Original-proportion character lift — 2026-10-30
- Compared gameplay screenshots with the prior stretched body, a 2× scaled lift prototype (rejected because it obscured the lane), and original-scale root translation. Selected original scale as the working direction while the optional user style preference remains unanswered.
- Removed vertical mesh stretching; food still widens the lower body. Root lift is `max(0, height - LOW)`, menu resets it. Authored run animation slows in the air. Ground dust stops while airborne; a subtle original Kenney circle sprite wake follows the feet. Pickup/collision gameplay rules remain unchanged.
- Reframed chase camera after the original camera cropped low-position feet; adjusted death/results camera to follow the elevated character center and retain left-side UI space. Updated control copy and design documentation.
- Build and 24 tests passed; the shape test now checks every authored vertical coordinate is unchanged as girth increases. Browser checked six pets × low/mid/high positions at high girth: root height, untouched vertical vertices/mouth position, no cropping, ground dust suppression and menu reset. Results framing passed 72 combinations (six pets × three heights × two viewports × reduced-motion on/off), with no cropping or camera drift.
- Screenshots: `pet-lift-final-1.3.png`, `pet-lift-final-3.2.png`, `pet-lift-final-5.2.png`, `result-lift-reduced.png` under output/playwright. These are fixture previews. This change is a visual direction decision; user preference and human play feel remain to be confirmed, and the overall premium-quality goal is not complete.
- Final real-main-page keyboard run: automated controller sent actual ArrowUp/ArrowDown events for 30 seconds without editing game state. Screenshot shows 364 m, 42 fish, 2,330 score and three hearts; pause froze distance and resume succeeded. This validates integration, not human-rated comfort. Lift sprite loaded and its emission stopped at results.

## Contact shading and forest depth — 2026-10-30
- Added Babylon SSAO2 contact shading only when `SSAO2RenderingPipeline.IsSupported`: half-resolution AO, full-resolution blur, 8 samples, radius 0.65, strength 0.7, max depth 60; MSAA capped at 4/device capability. Existing high-DPI canvas sizing and GUI remain intact.
- Forest sky shifted toward blue, fog changed from 30–115 to 45–155 units, sun/fill/environment balanced to retain mid-distance tree colors. Other regions keep their distinct lighting presets; transitions still interpolate the same fields.
- Build and `git diff --check` passed. Same-scene strength-zero/0.7 screenshots inspected, then all five biome screenshots checked at 960×600. Pipeline ready, HDR ready, no disposed shadow casters. No new runtime shader errors after fixing a development-only outdated Vite dependency cache (temporary dev config prebundles SSAO2).
- Small local GPU-synchronized sample at 1280×720 (30 renders, `gl.finish`): ready AO median 3.9 ms / p95 8.4 ms, disposed-AO baseline median 3.3 ms / p95 6.8 ms. A later recreated-pipeline sample was not shader-ready and is excluded. These are isolated render measurements, not end-to-end frame-rate or low-end-device acceptance.
- Previews: `contact-forest-0.png`, `contact-forest-0.7.png`, and `contact-biome-0.png` through `contact-biome-4.png` in output/playwright. Actual unsupported-hardware fallback and Retina GPU cost remain unverified. Overall premium-quality goal remains open.

### HUD material unification — 2026-10-30
- Reused original CC0 Kenney Adventure button_red/button_grey, round_grey_dark and panel_grey_dark assets. Menu, pause/results action buttons and HUD controls now share the same material family; white Game Icons replace dark glyphs on the new dark backgrounds.
- Added a compact nine-patch score/health plate, leaving the center running lane unobstructed. Preserved existing hearts, input prompts and height indicator for their established gameplay meanings.
- Browser: 1280×800 main menu → Tab/Enter start → running HUD → Escape pause succeeded with no pageerror. Screenshots: output/playwright/unified-menu.png, unified-hud.png, unified-pause.png; menu and running screenshots visually inspected.
- Initial build was killed by the operating system (exit 137); retry recorded separately. This is a visual consistency step, not acceptance of the overall premium-quality goal. Small viewport coverage and subjective user acceptance remain open.
- Additional 960×600 run: Escape resumed successfully; HUD screenshot inspected with no overlapping major controls. Build retry session 80102 remained live in tsc at handoff; no successful build claimed for this change yet.

### HUD height meter consistency — 2026-10-30
- Replaced the old white/yellow UI Pack height rail/handle with unchanged Adventure scrollbar_grey and minimap_arrow_a assets; no new rendering dependency or DOM UI. Height values use the same clear sans-serif family as the score.
- Browser fixture at 960×600 rendered HIGH=5.2 with gate 25m ahead and target 4.7, screenshot output/playwright/unified-height-high.png visually inspected. LOW/mid/HIGH pointer positions match idealWidth scaling within one rasterized pixel; target bands stay positive at clamped ends and hide when no gate exists. Initial fixture assertions omitted GUI scaling/rounding and were corrected; no production mapping change was needed.
- npm test: 24/24 pass. git diff --check passes. Existing build session 80102 progressed through TypeScript into Vite transform; final bundle result remains pending at this checkpoint.

### Unified HUD across five biomes — 2026-10-30
- Ran the actual World and GameUI at 960×600 in all five regions with score 1,234,567, 128 fish, one remaining heart, and 28 combo. Inspected output/playwright/hud-biome-0.png through hud-biome-4.png.
- Score fits the plate; full/empty heart states distinguish remaining health; height target and hints remain visible in the light heaven and dark hell scenes. Center track remains free of opaque HUD panels. This fixture validates layout/readability, not natural progression or player preference.
- The final fixture reported zero disposed shadow casters and ready environment/contact shading. Rendering remained on Babylon GUI.
- Overall art direction is still awaiting user preference between arcade, refined cartoon, and fantasy styling; no premium-quality completion claim.
- Build completion: session 80102 exited 0. TypeScript passed; Vite production build completed in 3m32s with the existing >500kB chunk warning and plugin timing notice. The process was sampled while live, not restarted for a timeout. This supersedes the pending-build checkpoints above.

### Authored silhouette during feeding — 2026-10-30
- Removed lower-only vertex deformation, which made a fully fed pet flare like a triangular skirt. Whole pet root now scales by girth in X and 1 + .35 × (girth − 1) in Z, keeping Y unchanged. Authored vertices/normals and all child attachments stay intact; removed manual leg offset scaling and mouth reset.
- Actual browser fixtures: all six species at 0/100 fish, 100 updates each, verify exact girth scale, no vertex changes, no accumulating scale, and menu scale reset. Reviewed all six continuous-render screenshots output/playwright/rounded-girth-0.png through rounded-girth-5.png. Initial single-render capture preceded shader readiness; recaptured after continuous rendering.
- The enlarged fox tail initially exceeded the 960px result viewport by 2.72px. Result camera radius now increases by 1.4 × (girth − 1); all 72 combinations (six species × three heights × two viewport sizes × reduced motion on/off) fit within the right character area and remain stable across repeated result updates.
- npm test: 23 passing (two obsolete vertex-deformation unit tests replaced by one whole-model scale test, with original geometry preservation covered by the browser fixture). Final npm run build and git diff --check pass; existing large chunk warning remains.
- Scope: visual body growth and result framing only. Gameplay food score, collision tolerances, movement and asset files unchanged. Subjective appearance still requires user feedback.

### First-scene readiness and clean GUI composition — 2026-10-30
- Startup now creates the initial scene and selected animal, then awaits scene.whenReadyAsync(true) before enabling the main menu. Loading progress uses an opaque background and distinguishes resources-ready/render-preparation. Startup-only progress no longer overwrites the optional microphone connection screen.
- Inspection of the opaque loading capture revealed road-shaped dark areas: Babylon fullscreen GUI's layer default participates in postprocessing, so SSAO was composited over UI. Set game-ui layer.applyPostProcess=false. A recaptured loading screen is uniformly opaque with no road shadows; preserves scene AO while drawing UI after postprocessing.
- Browser normal startup: scene.isReady(true) true at menu. Network interception held animal-cat.glb: Enter could not bypass loading; release completed startup. Abort displayed the existing asset-error/reload screen, and clean reload recovered. Initial test interceptor cleanup raced its handler; fixed fixture to await the held response before removing the route.
- Final main-menu → keyboard start → Escape pause passed with zero pageerror. Screenshots prepared-loading.png, unified-menu.png, unified-hud.png, unified-pause.png under output/playwright. Production build and git diff --check pass; existing chunk warning remains.
- The originally observed missing-model first frame was a stopped-render-loop test artifact, not proof of inevitable normal-startup flicker. The added readiness guard makes the intended contract explicit. Tests do not establish cold-cache performance on other GPUs.

### Pickup feedback hierarchy — 2026-10-30
- Ordinary fish score gains now appear next to the combo readout below the score plate. The central feedback label is reserved for eight-fish milestones, gate success, damage and region transitions. Run.feedbackKind explicitly identifies ordinary pickups; no text-pattern guessing.
- Gate success includes the actual award after multiplier. Combo uses a compact sans-serif label consistent with score typography. Reduced-motion media changes disable central feedback scaling without suppressing the message.
- Existing particle bursts, sounds and scoring rules retained; avoided adding repeated camera/character pulses to high-frequency pickups.
- New gameplay test covers ordinary pickup, eight-fish milestone, multiplied perfect-gate reward and damage classification. 24 tests pass, production build and git diff --check pass.
- Browser fixture confirmed ordinary +10 only in pickup label, event only in central label, and scale=1 under live reduced-motion emulation. Visually checked output/playwright/reward-pickup.png and reward-gate.png at 960×600. This is functional/visual validation, not a human assessment of satisfying game feel.

### City streetscape variety — 2026-10-30
- Added four unchanged Kenney GLB assets (building-k, building-n, traffic-light, construction-light), 623,872 bytes total, from existing licensed archives. Verified referenced colormap bytes match local textures. Expanded near buildings from five to seven choices and added three seeded curb compositions.
- Screenshot output/playwright/city-streetscape.png at 960×600 visually inspected. Eight seeds × two city-loop distances (570/2820m) verified all three compositions and all four new assets occurred; 375 new-asset instances had bounds outside the ±3.5m playable lane. Every run retained 24 scenery slots, no disposed shadow casters.
- Continuous same-Run fixture updated 65 times from t=48 to 80 seconds (city into temple): 24 scenery slots throughout, mesh range 653–1582 as regions/compositions changed, no disposed caster references. This bounded sample is not a multi-hour leak proof.
- 24 tests, production build, git diff --check passed. Original scene geometry/materials/licenses retained; no new downloaded-at-runtime requests. Initial archive inspection correctly detected external colormap references; reused matching original texture files rather than treating them as embedded.

### High-density rendering cost — 2026-10-30
- Measured actual requestAnimationFrame intervals and synchronous World.update/render submission time for five biomes, each 30 warmup + 120 measured frames, fixed seed 123. Local headless browser; not a general device benchmark and not GPU finish latency.
- Original 960×600 buffer: all biome median frame intervals 16.7ms; CPU medians 4.5–7.7ms. Original 2560×1440 buffer (1280×720 CSS, forced 2× density): median 33.3ms in all five, p95 about 50ms. Removing SSAO as a diagnostic restored 16.7ms; production retains SSAO.
- Half-resolution AO blur + 2× MSAA remained near 33.3ms in most areas. Half-resolution blur + single-sample input at 2× density restored 16.7ms. Production now uses this combination at hardware scaling <=.5; lower densities retain up to 4× MSAA, respecting hardware limits and resize changes. Main color/GUI dimensions remain full device resolution, no scenery reduction.
- Final production-source 2560×1440 run: all five medians 16.7ms, p95 16.7–16.8ms; forest max 33.3ms, others 16.8ms. CPU medians forest8.4/city4.7/temple7.5/heaven5.5/hell4.9ms. Same 24 scene slots and same object counts as baseline. This short run does not prove long-session or low-end-device performance.
- Browser density sequence 1→2→1→2 correctly selected 4→1→4→1 samples. Inspected output/playwright/retina-contact-optimized.png for retained contact shading and clear scene/UI edges.
- 25 tests pass; final build and git diff --check pass. First build attempt encountered ENOTEMPTY while clearing dist/assets; terminal failure confirmed before retry, which passed. Existing chunk-size warning remains.

### BGM loudness consistency — 2026-10-30
- Decoded all shipped audio with ffmpeg and measured peaks, RMS, durations and loop-boundary discontinuities. Two Action loops were 48.065s; no loop editing performed because waveform measurements alone do not establish an audible seam.
- EBU R128: Action_A −20.8 LUFS / −0.2dBFS true peak; Action_B −17.1 LUFS / +1.5dBFS true peak. Original runtime used equal gain despite B's 3.7 LU higher integrated loudness. Existing .18 gameplay gain gives headroom, so this was a loudness-consistency issue, not evidence of audible output clipping.
- Applied runtime-only −3.7dB trim to B in both fade-in and state volume updates. Offline verification of that exact trim: −20.8 LUFS, −2.2dBFS true peak. Source files remain byte-for-byte unchanged.
- Extended audio lifecycle test verifies B's crossfade target, menu attenuation, and gameplay return retain trim. All 25 tests, production build and diff check pass. No human listening or subjective musical-quality acceptance claimed.

## Hell dead-tree assets — 2026-10-30
Integrated two unchanged Quaternius CC0 models, 71,708 bytes combined; source URLs and SHA-256 hashes retained alongside files. Browser screenshot `output/playwright/hell-dead-trees-4.png` inspected. Across 8 seeds and two biome loops, 365 tree instances stayed outside the ±3.5 m lane; scenery stayed at 24 slots and shadow lists contained no disposed meshes. Both variants appeared. `npm test`: 25 passed. `npm run build`: passed, existing large-chunk advisory remains. No lava asset added; scene still reads partly as graveyard.

## HUD text legibility — 2026-10-30
Raised score caption, weather, distance, race info and height hints from 11–13 design pixels to 16; region title from 17 to 22, fish and keyboard captions to 18. Expanded keyboard row/caption allocations. At 960 CSS pixels, key auxiliary labels now render at 12 pixels rather than approximately 8–10. Browser checked 800×600, 960×600 and 1280×720 with 9,876,543 points, 100 fish, 31 combo and two lives. Measured text fits its allocated control widths; screenshots inspected at 800 and 960. Production build passed. At 800 width auxiliary text still scales to 10 pixels; this is not a mobile/portrait layout acceptance. Existing HUD art and gameplay unchanged. Screenshots: `output/playwright/hud-legibility-{800,960,1280}.png`.

## Desktop HUD minimum scale — 2026-10-30
HUD ideal width now follows CSS canvas width between 720 and 960 px, keeping the 16-design-pixel auxiliary labels at 12 CSS pixels. At larger sizes the existing 1280-design layout remains; below 720 the HUD still scales down. Region subtitle width contracts to avoid the score panel. Top/bottom gradients follow the current GUI ratio. Menus/cinematics retain 1280 ideal width.
Browser verified 720×540, 800×600, 960×600 and 1280×720; measured weather, distance, fish and race-info widths fit, and inspected the 720 screenshot with 9,876,543 points, 100 fish and 31 combo. Programmatic screen/play transitions at 1×→2×→1× render density restored menu ideal width 1280 and HUD ideal width 960, with weather fixed at 12 CSS px. This checks UI lifecycle, not physical monitor switching or portrait/mobile support. `npm test`: 25 pass. Production build and diff whitespace check pass. Preview: `output/playwright/hud-responsive-720.png`.

## City corner plazas — 2026-10-30
Added original Kenney detail-parasol-b and seeded 25% low-rise near-city composition. Existing lamp/curb/vehicle logic retained; facade-specific props omitted in plazas. Browser rendered and inspected `output/playwright/city-plazas-1.png`. Eight seeds at distances 570 and 2820 produced 97 plaza slots and 287 building slots. Every plaza hierarchy remained outside the ±3.5 m lane, contained the original parasol asset, retained 24 scenery slots and had no disposed shadow casters. Tests: 25 pass. Production build passes with existing large-chunk advisory. This is scene composition validation, not human playtesting or long-duration hardware performance acceptance.

## Hot-food readability — 2026-10-30
Added original CC0 Kenney warning icon on a .72 m camera-facing plane .8 m above hot food. Shared unlit orange material, no fog attenuation, no shadow casting or hit testing. Distance alpha is 0 at 55 m and beyond, 1 at 40 m and nearer. Forest and hell screenshots inspected (`output/playwright/hazard-warning-{0,4}.png`). Browser fixture checked hot markers at 12/30/48/70 m with alpha 1/1/0.4667/0, no marker on fish, disposal after eaten/removal and exactly one marker after each of 12 new runs. Marker absent from shadow list. Tests 25 pass; production build passes with existing chunk warning. High-speed human recognition has not been playtested.

## Biome emission continuity — 2026-10-30
Fixed water emissive color switching abruptly on the `current.id === hell` boundary. Heat now interpolates with the same 80 m biome blend as sky, lighting and ground. Browser evaluated all five boundaries at ±0.001 m: sky, fog distances, sun/environment intensity, bank visibility and water emission stayed continuous (maximum component delta <0.000688, dominated by fog distance). Emission was zero at 1720 m, intermediate at 1760 m, full at 1800/2170 m, intermediate at 2210 m and numerically zero at 2250 m. Production build passes. This proves the sampled rendering parameters are continuous, not that every asset transition is visually seamless.

## Seeded scenery transition zones — 2026-10-30
Replaced the hard scenery biome cutoff with a seeded choice weighted by the existing 80 m biome blend. Five boundaries × three seeds were checked in browser: mixed current/next counts were 8/13, 11/10, 9/12, 13/8, 12/9 across the seven interior transition slots per seed. Outside transition zones all slots retained the current biome. Small forward movement did not change selection; rebuilding the same seed reproduced biome/composition selections. Slots remained 24 with no disposed shadow casters. Screenshots inspected for forest→city, temple→heaven, heaven→hell, hell→forest (`output/playwright/scenery-transition-{0,2,3,4}.png`); no obvious lane obstruction observed in these views. Tests 25 pass; build passes. Not a proof of every randomized scene or long-term frame pacing.

## Cloud architecture support height — 2026-10-30
Near-heaven props previously started at world y=0 while the supporting cloud top was y=0.6. Width/depth fitting shortened the platform further, leaving only fragments visible through the cloud. Grouped authored architecture under a transform at y=0.6; floating stars/jewels preserve their relative offsets. Geometry/assets unchanged. Browser inspected `output/playwright/cloud-heaven-3.png`; platform and temple bases now visible. Five seeds × two loops covered all four compositions: 240 decks, 854 direct architecture/prop groups, minimum world bottom 0.599999997. Slots remain 24 and shadow list has no disposed meshes. Build and whitespace checks passed. This is a near-cloud support-height check; distant cloud silhouettes were not changed.

## Heaven pedestal material coherence — 2026-10-30
Replaced recolored wooden plank platforms with existing Kenney square stone pillars; floating stars resized from 1.8 to 1.4 m and raised to 2 m relative to the cloud deck. Removed platform from active manifest. Added pillar-square to non-instanced clone list before applying per-scene marble material. Far columns now sit at cloud top 1.6 m instead of 1 m. Browser screenshot `output/playwright/cloud-heaven-3.png` inspected; repeated 240-deck/854-prop support check passed. Additional check covered 16 far columns, no remaining platform nodes, original pillar template material unchanged. Tests 25 pass; production build and diff checks pass. No new assets downloaded or decorative meshes authored.

## Post-polish rendering and recycling check — 2026-10-30
After transition scenery, warning markers and cloud pedestal updates, measured five biome crossings at 1280×720 CSS / 2560×1440 render buffer. Per crossing: 30 warm-up frames, 210 sampled frames; forced health/done for diagnostic traversal. Median frame interval 16.7 ms in all five; p95 16.7–16.8 ms, max 16.8 ms. CPU update/render submission medians 5.7/7.9/6.2/5.7/8.1 ms; maximum recycle submission 15.6 ms. Slots 24, disposed shadow casters 0. These short headless local samples exclude startup shader compilation and do not prove GPU completion latency or low-end device performance.
Separately traversed one run through 6,750 m (three biome cycles) using 676 accelerated scene updates at 1× render density, empty gameplay objects and playing=false to isolate scenery lifecycle. Scene materials stayed 127 and textures 26. Mesh maximum 1,790, particle-system maximum 58; fire systems returned to baseline 10 outside hell, no monotonic resource growth in sampled counts. Slots stayed 24 and shadow lists had no disposed meshes. This is not a real-time gameplay/endurance or heap-leak test. Raw metrics: `output/playwright/scenery-performance-2026-10-30.json`. No rendering downgrade warranted by this sample; aesthetic work and human playtesting remain.

## Hell lava-tree landmarks — 2026-10-30
Added two unchanged Quaternius CC0 Tree Lava GLBs (94,448 bytes); inspected the isolated model and actual hell view. Original atlas embedded; runtime metallic=0, emissive atlas/color=.22. Replaced far rock-tower composition with mixed tree variants and one near obelisk landmark with lava-tree-b. Bounds checked 227 instances across 8 seeds × two loops: both variants present, all outside ±3.5 m lane; slots remained 24 and no disposed shadow casters. Tests 25 pass, production build passes. Screenshot: `output/playwright/hell-dead-trees-4.png`. Asset provenance and original-file hashes retained. This improves silhouette variety; no lava terrain or volcano was added.

## City rain ambience — 2026-10-30
Added unchanged Ylmir Rain (loopable) archive 2.ogg, renamed rain-loop.ogg: 529,890 bytes, 26 s, source CC0 record and SHA-256 retained. ffmpeg EBU R128: −13.2 LUFS, −2.1 dBFS true peak; maximum runtime gain .04 places rain alone near −41.2 LUFS. A single looping voice follows the city biome blend with .2 s smoothing. Steady-state gain is not repeatedly rescheduled.
Extended audio lifecycle test covers 410/600/860/901 m weights, voice reuse, menu/death stop, pause/microphone/background/mute cleanup. Existing BGM loudness and death-jingle checks remain passing. All 25 tests pass and production build passes. Real-browser pointer gesture unlocked an AudioContext; original OGG decoded as 26 s, 48 kHz stereo; loop flag true, rain gain .03929 after .8 s, two voices (music + rain), quiet removed both. Physical audio listening and seamless-loop audibility remain unverified.

## Personal score record and result motivation — 2026-10-30
ScoreRecord loads/saves tapir-best-score, validates nonnegative safe integers, preserves the session best if storage fails and rereads before saving to avoid lowering a newer stored record in sequential multi-tab use (not an atomic cross-tab lock). Main finish() passes the record to Babylon result UI. New record has a dedicated headline; other runs show the next ten-point score increment needed. Failed persistence is labeled 本次会话.
New test covers first/zero run, higher/lower/tied scores, reload, externally raised stored value, blocked storage/recovery, corrupt values and invalid input. Total 26 tests passed. Browser rendered new/chase/session-long-number results at 960×600 and 1280×720; buttons remained in bounds, record labels fit, screenshots inspected. Final title rerender checked with the same fixture. Production build and whitespace checks pass. Screenshots: output/playwright/result-record-{new,chase,session}-{960,1280}.png. Tests used diagnostic result invocation rather than completing a human-played run.

## Real page keyboard lifecycle and result focus — 2026-10-30
Started through the actual menu using Tab/Enter, waited through entry, held/released ArrowUp, paused with Escape and resumed. HUD distance remained 2 m during a .5 s pause. Automated normal key presses then targeted visible scene foods/hazards (read-only scene inspection; no Run/state/score mutation) until natural death. Actual result: 750 points, 466 m, 30 fish, best combo 16, two gates. Main finish() saved 750; replay started at 0 points/0 fish/0 m, pause→return-menu worked, and page reload retained the 750 record. This is automated keyboard E2E, not a human play-feel acceptance. Original screenshot: output/playwright/live-keyboard-result.png.
The E2E screenshot exposed a failed height ring intruding under the result character. Final result shots now disable food/gate roots; the death action before results keeps its scene context. Targeted browser check verified 3 visible objects during death, 0 in results and 3 restored for gameplay; inspected output/playwright/result-clean-focus.png. 26 tests and production build passed. The post-fix check used a targeted result fixture; the entire natural-death run was not repeated after this visibility-only change.

## Asset-backed character roster — 2026-10-30
Added six unchanged Cube Pets preview PNGs and reused Adventure button assets for direct character selection. Browser checks at 960×600 and 1280×720 clicked all six portraits (12 actual pointer selections), verified persisted character, loaded portrait and exactly one selected highlight. ArrowRight wrapped from pig to cat; Tab/Enter started gameplay and both roster and name were hidden. Initial 960 px screenshot exposed a clipped right arrow; widened the selector and repeated the same checks successfully. Final screenshot output/playwright/menu-roster-960.png inspected with both arrows fully visible. Production build passes; existing bundle-size warning remains. Mobile/portrait layout and human visual acceptance were not checked in this pass.

## Menu biography contrast — 2026-10-30
Changed the large grey biography backing to a dark teal Babylon Rectangle with the original Adventure nine-patch frame as a low-opacity child. Preserved all character copy and increased line spacing to 4 px. Repeated 12 pointer selections across 960×600 and 1280×720, persisted-selection/highlight/loaded-image assertions, keyboard wrap and gameplay hiding; all passed. Inspected the updated 960×600 screenshot: frame, arrows and pig biography fully visible. Production build passes with existing chunk-size warning. Human art-direction acceptance and portrait/mobile layouts remain unverified.

## Forest undergrowth layers — 2026-10-30
Added three original Nature Kit assets and arranged four seeded low-verge/rear patches per forest slot. Browser screenshot output/playwright/forest-undergrowth-0.png inspected. Across eight seeds and two cycles, checked 1,554 purple-flower, 3,072 broad-leaf grass and 768 large-bush instances: none crossed the ±3.5 m corridor; slots stayed 24, disposed shadow casters 0. Production build passed. Short forest rendering sample (30 warm-up + 210 measured frames, actual buffer 1280×720) yielded frame median/p95 16.7 ms, max 16.8 ms; CPU submission median 10 ms, p95 13 ms, maximum recycle 23.1 ms. The attempted density setting was overridden by runtime sizing, so this is NOT a 2× buffer measurement. This short local sample does not prove low-end performance or long-duration stability.

## Static asset root cloning cost — 2026-10-30
Instrumented the same 240-frame seeded forest route: recycling spent 7.6–9.2 ms in AssetContainer.instantiateModelsToScene, versus 0.2–0.8 ms updating shadow lists. Chrome CPU sampling exposed Mesh.clone property enumeration/deep-copy work. A browser-only normalization trial replaced 86 geometryless static root meshes with TransformNodes and reduced instantiation to 0.8–1.6 ms. Implemented this only for root meshes with no vertices/animations in containers without animation groups or skeletons. Preserves position, scale, quaternion, pivot, enabled state, hierarchy and asset-container isolation; no original GLB changes or geometry removal.
Regression tests cover nonuniform mirrored transforms/pivot, container isolation, repeat calls, instanced children and skipping animated containers. All 28 tests pass. Browser differential comparison loaded all 87 current scene assets and verified identical rendered mesh counts, vertex counts, world matrices and material identities before/after normalization. Five biome screenshots captured; forest, heaven and hell inspected. Production build passes.
At actual 2560×1440 render buffer, first production sample instantiation was 4.8–6.1 ms (recycle total 16.3–20.9 ms); repeated warmed sample was 0.7–0.8 ms (recycle total 11.0–13.9 ms), median RAF interval 16.7 ms. Do not generalize the warmed sample to first-use or low-end hardware. Runtime mesh count fell from 2,317 to 1,499 by replacing empty root meshes with transform nodes; visible geometry remains unchanged. Raw local outputs: /tmp/tapir-recycle-detail-result.txt, /tmp/tapir-static-roots-performance.txt, /tmp/tapir-static-roots-performance-2.txt, /tmp/tapir-static-assets-compare-result.txt.

Follow-up console audit: the first production performance sample coincided with asset-hierarchy warnings during the dev dependency transition; do not use it as a valid cold-start benchmark. Subsequent clean reloads emitted no such warnings. A fresh browser world explicitly checked every current template with Babylon hierarchy validation, all passed; cloud render ready and disposed casters 0. The repeated warm result and 87-asset differential check remain the usable evidence; cold-start performance needs a separate clean measurement.

## Asset-backed forest trail — 2026-10-30
Added original Nature Kit ground_pathStraight/ground_pathRocks modules; 20 forest segments join 20 city segments. Forest white road markers are hidden by world region. Slot-to-world indexing now cycles each tile without changing its style at positions still in view. Browser fixture checked 20 distances, 377 enabled tiles: unique world slots, no missing forest/city tiles, matching region visibility, unchanged style at revisited positions, width 7 m/depth 10 m/top .012 m, forest marker hiding and fixed 40-tile allocation. Covered first start, slot crossings, forest→city, city→temple and second forest loop.
Initial screenshot revealed turquoise grass borders. Matching only the PBR color still left a pale lighting seam, so the original grass material slots now share the bank StandardMaterial at runtime. Final forest screenshot output/playwright/forest-road-0.png inspected; geometry remains original. Production build passed. No long-running hardware performance test in this pass; other biome surfaces still use their previous rendering.

## Temple stone paving — 2026-10-30
Evaluated Kenney Modular Dungeon 2.0 floor geometry but rejected its transverse plank-like appearance in the actual scene. Trial files moved out of public assets and removed from manifest. Final uses KayKit Dungeon Remastered 1.0 floor_tile_large and floor_tile_large_rocks from pinned official GitHub revision b0ca9bd96a8072ab36a3a5464f00ed1e06a16d07, original GLB bytes/embedded atlases/license retained. Four tiles per temple group bring individual stones closer to character scale; authored walking surface .05 m aligns to .012 m, decorative rock relief stays below .184 m.
Browser checked 27 distances and 482 enabled road groups across forest/city/temple and second-loop transitions: no missing/duplicate groups, world-position pattern stability, expected width/depth/height, region visibility and marker hiding. Fixed 60 groups, including 80 temple tile models. Inspected output/playwright/temple-road-2.png. Added KayKit credits/source link; first screenshot exposed clipped multi-line credits despite panel bounds passing. Increased long-dialog description height to 140 px, reran real keyboard navigation and inspected output/playwright/kaykit-credits-960.png with all author/license text and seven buttons visible. Final build and diff checks pass. No low-end performance or long-duration soak test in this pass.

## Heaven pale stone paving — 2026-10-30
Added original KayKit floor_tile_small with embedded atlas; nine tiles per heaven group, 180 static instanced tiles in 20 groups. Separate source material receives warm pale albedo multiplier and roughness .85; temple models retain their materials. Original decorated candidate visibly contained bones, so removed it from manifest/public assets. Final output/playwright/heaven-road-3.png inspected without bones/road stripes.
Browser lifecycle check covered 32 distances and 582 enabled groups: fixed 80 groups, correct biome visibility, no holes/duplicates, stable world-position patterns, 7×10 m group bounds, .012 m heaven walking surface, and stripe hiding. Includes heaven→hell and second-loop heaven. Build and whitespace checks pass. Short local rendering sample actual buffer 1280×720: 30 warm-up + 210 measured frames, RAF median/p95 16.7 ms and max 16.8 ms; CPU median 5.7 ms, p95 7.6 ms, max 24.4 ms; recycle frames 5.9–8.3 ms, disposed casters 0. This does not establish low-end hardware, cold-start or long-session performance; the isolated CPU peak is not attributed by this sample.

## Hell fractured paving and complete road cycle — 2026-10-30
Added unchanged KayKit broken floor A/B GLBs, original embedded atlas, pinned provenance/license retained. Hell uses separate dark warm materials, alternating models and fixed quarter-turn rotations; heaven tint condition narrowed to its exact asset so broken tiles do not inherit pale shading. Road-selection branching expanded into an explicit switch. White stripe visibility now city-only. Screenshot output/playwright/hell-road-4.png inspected.
Browser check covered 36 distances/720 enabled groups across all five regions and second-loop returns: no holes/duplicates, correct biome visibility, fixed 100 groups, stable source model AND rotation at revisited world positions, 7×10 m bounds and expected walking surface/relief, correct marker hiding. Production build and whitespace checks pass. Short local sample at actual 1280×720 buffer (30 warm-up + 210 measured frames): RAF median 16.7 ms/p95 16.8 ms; CPU median 6 ms, p95 7.9 ms, max 12.7 ms; recycle frames 6.5–9.1 ms, 24 scenery slots and 0 disposed shadow casters. This is not a low-end, 2×-density or long-session performance guarantee.

## Character-only readability fill — 2026-10-30
Added a cool-neutral directional fill with includedOnlyMeshes limited to the six loaded pets, black specular and no shadow generator. Intensity .35 in forest/city/temple, .2 heaven, .65 hell using existing biome blending. Camera-facing direction tracks actual pet X/Y/Z plus .7 m body height. Initial cinematic-direction assertion caught the entry Z offset omitted from the first implementation; fixed it and repeated checks.
Browser verified six characters × three light conditions (18 cases), exact gain and canAffectMesh membership for every scene mesh, normalized direction, plus entry/death/result camera direction assertions. Five biome boundaries checked at ±.001 m with gain delta below .0001. Inspected before/after hell, white panda in heaven and death close-up screenshots. Same body-region sample RGB rose from (50.24,53.05,68.85) to (62.02,65.47,84.51); screenshot differences outside the body include animated particles/HUD and are not used as proof of light isolation. Engine membership assertions establish isolation. The diagnostic death screenshot keeps the diagnostic HUD; it is not a complete main result-flow acceptance. Production build and whitespace checks pass. Human play-feel, low-end performance and display-specific contrast remain unverified.

## Wall-clock two-cycle rendering soak — 2026-10-30
Ran one seeded Run (39017) through 4,500.27 m over 236.46 wall-clock seconds / 14,154 frames at actual 1280×720 render buffer. Normal requestAnimationFrame progression, physics substeps, generated foods/gates, particle effects, growing character, UI and scenery recycling remained active. Diagnostic control oscillated the normal key direction; health/done were reset each frame to guarantee traversal. This is a render/runtime soak, not human play or the main menu/death/audio lifecycle acceptance. 75 fish and 24 damage events exercised feedback paths. Initial 120 frames excluded from timing summaries.
All ten complete regions had median RAF intervals 16.6–16.7 ms, p95 16.9–18.5 ms; CPU submission medians 4.2–7.7 ms, p95 7.5–11.2 ms. IMPORTANT: long frames remain: first heaven max interval 190.3 ms, second hell 197.5 ms; CPU maxima in those regions 28.4/14.9 ms respectively. Other peaks include second-heaven CPU 44.4 ms / interval 55.5 ms. This evidence contradicts any blanket claim of hitch-free rendering. Cause of gaps outside measured update/render submission is not yet established; profile browser scheduling/GC/GPU timing before changing code.
Every sampled lifecycle invariant passed: 24 scenery slots, 100 road groups, zero disposed shadow casters. Sampled meshes max 2,008, particles max 60, second-cycle material count stable at 142. Sampled JS heap peaked at 326,819,722 bytes and later fell to 250,078,974 bytes; this shows collection in the sample, not proof of leak freedom. Detailed per-region/resource evidence: output/playwright/render-soak-2026-10-30.json.
All 28 tests passed. The static-asset test process was slow during module loading (native sample showed filesystem reads); it remained live and was allowed to finish without restart, total suite wall time 202 s. README corrected to document roster portraits, current pause/resume behavior, local score record, community sources and keyboard audio/voice suppression; removed the stale claim that the prototype has no sound.

## 2026-10-30 — HUD consolidation (verification in progress)

- Imported seven unchanged Chequered Ink Cartoon UI Pack PNGs from the author’s free itch.io download; source mapping and custom license retained. This pack is not CC0.
- Removed the score backing panel, increased score emphasis, unified life/control icons, narrowed height rail, and faded keyboard onboarding after 12 seconds. Babylon GUI retained.
- Build attempt terminated with signal 9 during TypeScript checking (exit 137), not a passing build. Browser visual verification pending dev server startup.

HUD visual checks: actual Babylon scene snapshots at 960×600 for forest, heaven and hell (`output/playwright/hud-cartoon-{0,3,4}.png`) inspected. At widths 720/960/1280, score/fish/height controls remained in canvas bounds; original heart images loaded; health=1 selected exactly one filled heart; keyboard guidance reset at time 0, reached alpha .5 at time 11 and hid at time 13. Seven selected PNGs verified byte-for-byte against the downloaded archive. Diagnostic scene fixtures do not establish subjective game-feel acceptance.

Actual main flow: selected credits via four Tab presses and Enter, verified Chequered Ink attribution, returned, selected Start via Tab/Enter, skipped entry, and paused with Escape. The credits screenshot initially revealed clipped text; reduced dense-screen font/spacing/button heights and rechecked `hud-cartoon-credits.png` with all six credit lines visible. `hud-cartoon-pause.png` and aria-label confirm the actual pause menu.

Build retry: TypeScript check completed, Vite entered production transformation and remained live at the last observation (`/tmp/tapir-hud-build-retry.log`). No production-build success claimed yet. The subsequent dense credits layout adjustment was verified in the running development app; final full build still needs confirmation. Actual live HUD screenshot: `output/playwright/hud-cartoon-live.png`.

## 2026-10-30 — Menu/action skin consistency

- Reused Chequered Ink Cartoon UI Pack for wide text actions and square character selectors: dark secondary / yellow primary, each with original idle/hover/pressed sprites. Removed the faint old Kenney frame behind the character biography. Source PNGs remain unchanged.
- Actual pointer regression exposed activation when dragging off a pressed Start button. Root cause: action attached to onPointerUp, which Babylon dispatches to the captured control on release outside. Actions now use onPointerClick; pointer-up only restores idle artwork. Keyboard Enter invokes the same click observable. Icon buttons use the same corrected event.
- Browser regression: primary hover and pressed sources match; press-drag-out-release leaves the menu available; choosing dog applies yellow selected state which survives pointer exit; Tab/Enter opens credits. Screenshots at 1280×720 and 960×600 inspected. Initial nine-patch scaling made borders disproportionately thick on compact actions, so final buttons scale the original rectangular/square sprites to their controls.
- Final `npm run build` passed after all changes (`/tmp/tapir-menu-skin-final-build.log`); existing >500 kB bundle warning remains. This closes the earlier pending build verification. No claim of whole-game visual acceptance or human game-feel acceptance.

## 2026-10-30 — Result feedback entrance

Result score and two metric rows fade in over 180 ms each, staggered by 40 ms (260 ms total), using Babylon’s BezierCurve with (.23,1,.32,1). No numeric count-up or moving layout. Result actions remain visible and enabled immediately. Reduced motion removes the stagger; all groups fade together. Leaving via screen/play/cinematic restores opacity and releases reveal references. No DOM layer or additional render loop was introduced.

Browser fixture verified normal ordered alpha, reduced-motion equal alpha, completion at 300 ms, immediate keyboard replay during reveal, and cancellation when returning to another screen. Both 960×720 and 1280×720 result renders inspected after shader warmup (`output/playwright/result-reveal-*.png`). Fixtures use synthetic scores and do not write a real high score or establish full natural-death E2E coverage. `npm run build` passed (existing large-bundle warning remains), plus diff whitespace check. Human timing preference remains unverified.

## 2026-10-30 — City skyline depth

Added four unmodified Kenney City Kit Commercial 2.1 low-detail GLBs (a/e/h/n; 55,296 bytes combined) from the already downloaded author archive. Original colormap matches byte-for-byte. Two seeded blocks behind each city composition, bounded to 8×8 m; no new procedural scenery mesh. Sources, hashes and original CC0 license in `public/assets/kenney/city-kit/README.md`.

Browser lifecycle fixture: 3 seeds, 12 region/distance samples each across multiple cycles. Checked 576 distant blocks: bounds inside ground at abs(x) ≤43.5 and outside the run corridor, min y within .01 of ground. All 4 model types used; 24 recycling slots retained; no disposed shadow caster. Re-entering the original location recovered exact mesh counts (1008/981/996).

1280×720 short live render sample, 270 frames excluding first 30: CPU median 5.6 ms / p95 7.0 / max 20.9; frame interval median 16.7 / p95 16.9 / max 21.2. Run stepped from 570 m to 640.33 m. This is a short diagnostic sample, not proof of long-session smoothness. Screenshots `city-depth-1.png` and `city-depth-1280.png` inspected. Build and 28 tests passed; whitespace check passed.

## 2026-10-30 — Long-frame diagnosis and shadow allocation reduction

Re-ran the complete 4500 m / two-cycle runtime fixture with Chrome tracing. 236.32 s, 14,158 frames, 286,085 trace events; no visibility changes or resource-invariant failures. The worst frame interval was 206.8 ms. Correlated trace at performance.now≈76,084 ms contains MajorGC / V8.GCFinalizeMC lasting 192.02 ms, directly accounting for the gap. This establishes GC as the immediate cause of this observed stall, not a GPU or level-generation diagnosis. Saved summary: `output/playwright/render-soak-trace-summary-2026-10-30.json`. An earlier trace attempt had completed but failed during unsupported VM dynamic import of fs; that failed output is not verification.

Allocation profiling identified repeated shadow descendant traversal and new render-list arrays. Static model descendant references are now cached on instantiation and removed on disposal; the selected pet cache refreshes on selection. The shadow list uses indexed overwrites and length truncation, avoiding both fresh arrays and Babylon’s observed empty-then-push light-dirty behavior. Frustum/distance filter and shadow resolution unchanged.

Browser comparison against the previous exact caster algorithm: 60 cases covering six animals and two loops of all biomes; 46,086 cached child references checked. Caster identity/order matched, same list reused, no disposed casters.

Same browser, same seed and forest segment, sequential 15 s heap-sampling A/B with collected objects included: legacy total estimated allocation 321,151,784 bytes, shadow-path 28,811,812; cached total 290,578,096, shadow path below sample detection (0 sampled bytes). CPU median/p95 legacy 8.9/11.4 ms; cached 8.7/10.7 ms. This is sampling evidence, not exact zero allocation or proof all long GC pauses are solved. `output/playwright/shadow-allocation-ab-2026-10-30.json`. A follow-up full-length trace is still required.

Build status for this shadow change: first TypeScript process terminated with signal 9 (exit 137); retry remains live in TypeScript checking at last observation (`/tmp/tapir-shadow-cache-build-retry.log`). Do not treat browser verification as a completed production build. Whitespace check passed.

## 2026-10-30 — Shadow cache full-loop follow-up

Pending build completed successfully, exit 0. Vite reported 1304 transformed modules, 422.1 s total, including 263.7 s in prepare-out-dir copying static assets; existing large-chunk warning remains. No build restart during the live wait.

After the build completed, re-ran the same seed 39017 / 4500 m traced render fixture with the shadow cache. Completed 236.22 s, 14166 frames, no visibility changes or resource-invariant failures. Worst recorded frame interval 35.1 ms vs 206.8 ms in the prior run. No interval over 40 ms after the first 120 warmup frames; two frames had measured UI/world CPU above 30 ms. Major GC maximum in the recorded >5 ms events was 19.034 ms, vs 192.02 ms before. Report: `output/playwright/render-soak-after-shadow-cache-2026-10-30.json`.

Interpretation: the repeated-allocation optimization is behaviorally equivalent and the matched follow-up showed improved worst-frame behavior. A single sequential run does not prove universal elimination of long pauses. The fixture disposes/recreates World after page load and overrides health to sustain the run; its startup heap and audio/input path differ from starting through the actual main menu. Actual-main-entry long-run validation and human audiovisual/game-feel acceptance remain outstanding.

### 2026-10-30 — HUD 连击信息层级

- `src/ui.ts` 将连击从左上信息堆中独立到左下：大号计数、倍率和 8 段进度，明确距离下一档倍率所需鱼干数；×4 满格显示最高倍率。使用既有 Kenney Future 字体，不新增库或素材许可。
- 拾取加分移至总分旁，保持 Babylon GUI 渲染；未改变计分或漏鱼/受伤的连击规则。
- `tsc --noEmit` 通过。Playwright 对 720、960、1280 宽度分别检查 0、7、8、23、24、32、归零共 21 个状态，倍率/进度/边界通过；resize 后等待渲染稳定再测量。
- 已目视检查 `output/playwright/combo-hud-720.png`、`combo-hud-1280.png`。森林、天堂、地狱渲染回归脚本正常完成，未检测到已销毁的阴影对象。
- 这些是受控 HUD 状态验证，不代表完整美术满意度或真实游玩验收；本轮未重新运行完整生产构建。

### 2026-10-30 — 连击 HUD 明亮背景可读性

- 天堂截图显示进度条和小字在浅色背景上对比不足。为连击区加入局部径向渐隐衬底，不新增面板边框；第一版范围过大，目视检查后缩至 200 个 GUI 单位半径并降低不透明度。
- 渐变坐标随 GUI 理想宽度和画布尺寸重算，只在尺寸变化时创建；衬底属于 HUD，不拦截输入，菜单/暂停隐藏时一起隐藏。
- 五场景渲染完成，已目视检查森林和天堂；截图 `output/playwright/hud-contrast-{0..4}.png`。720/960/1280 宽度的渐变定位、非交互和暂停/恢复显隐断言通过，测试浏览器恢复主菜单。
- 最终 `npm run build` 成功（含 TypeScript 检查），仍有既有的超过 500 kB 分块警告。未进行移动端或人工长时间游玩验收，整体视觉目标仍未认定完成。

### 2026-10-30 — 实际主菜单入口 4500 米持续运行

- 使用实际 `main.ts` 初始化的 World、GameUI、Soundtrack 和原始主循环，从菜单 Tab/Enter 开始，完整播放入场；未销毁/重建 World。仅浏览器测试中包装 Run.step，自动上下移动并在每步前后保持生命值，确保经过两轮五区域。测试完成恢复原方法并触发暂停，随后刷新恢复主菜单；仓库游戏代码无测试补丁。
- 1280×720，随机种子 2251095442，236.203 秒、14,169 帧、4500.286 米、65 次鱼干收集、28 次伤害事件。没有页面可见性变化，结束时确认暂停页面。
- 前 120 帧后测量每次 Run.step 调用间隔：中位数 16.7 ms，p95 18.2 ms，最大 64.2 ms，>40 ms 两次，>100 ms 零次。它是实际主循环的帧间隔代理，不是 GPU 时间或呈现时间；此次未开启 tracing，不能断言两次较长间隔的原因。
- 每区域入口抽查模型/材质/阴影引用。首轮材质 84→146，第二轮保持 146；两轮模型数量随区域变化，没有逐区域单调增长；所有抽查均无 disposed caster。此抽查不足以证明任意时长无泄漏。
- 报告：`output/playwright/main-entry-soak-2026-10-30.json`。音频保留真实代码路径，但未做人工听音或音频输出采样；自动保命/转向不代表自然死亡或人类游戏手感验收。此结果补上早先重建 World 场景夹具没有覆盖的真实入口持续运行，整体高级感目标仍未完成。

### 2026-10-30 — 神庙远景摆放重复修正

- 根因：远景用 index%2 选神庙/岩壁，同时相同奇偶决定左右侧，导致固定左岩壁、右神庙。改用本局种子选择神庙、残柱群、岩壁三种组合，复用现有署名社区资产；调整岩壁高度 4–7、占地上限 9×8，替代连续高墙。
- `npm run build` 通过，既有大分块提示仍在。浏览器 3 种种子 × 3 个首轮/次轮距离，加 2 次同种子重建，共 11 个布局检查通过：两侧均覆盖三种组合、相同种子变换一致、远景包围盒不侵入 ±3.5 跑道且不越出 ±43.5 地面、无已销毁阴影引用。
- 已目视检查截图 `output/playwright/temple-variety-2.png`，连续高墙减少。抽样布局检查不能证明所有随机种子和任意时长运行；没有新增自制场景模型或素材许可。

### 2026-10-30 — 倍率升级独立粒子反馈

- `Effects` 在实际倍率上升时触发金色扩散环和短促火花，复用已有 Kenney Particle Pack 的 circle_01、spark_03；普通鱼干和穿环反馈保留。×4 后的 32 连击不会再次升级，连击归零后重新达到门槛可再次触发。
- 沿用短效粒子释放机制。减少动态效果下火花从 24 降至 4，扩散环沿用缩小的范围；暂停不产生升级效果，新 Run 清理旧效果并初始化倍率基线。
- `npm run build` 成功（既有大分块提示）。浏览器受控状态检查 0/7/8/8/16/24/32/0/8 的触发数量，重开清理、减少动态效果粒子数、暂停抑制和 2.2 秒后的释放均通过。
- 截图 `output/playwright/multiplier-feedback.png` 已目视检查；测试浏览器恢复主菜单。这是粒子状态与渲染验证，尚未人工评价连续拾取时的爽快感。

### 2026-10-30 — 菜单角色待机变化（验证未完成）

- `Pet` 菜单停留每 12 秒在第 9 秒播放素材原生 gesture-positive，0.25 秒素材放慢至约 0.75 秒；与 idle 之间使用 200 ms 姿态插值，离开菜单立即取消过渡，减少动态效果关闭额外动作。角色切换重置菜单计时。六份原 GLB 均确认包含同名动作，未修改资产文件。
- TypeScript 已通过，最终生产构建仍运行，日志 `/tmp/tapir-menu-idle-build.log`，执行句柄 35859，进入 Vite transforming 阶段。开发服务句柄 42890，PID 29495，等待约 152 秒后监听 5173；原生采样在启动等待时显示依赖文件 read 调用。
- 浏览器 goto 与 reload 命令最终超时，不能据此重启服务。现在句柄 41901 运行 `/tmp/tapir-menu-wait-bootstrap.js`，等待现有页面加载后建立场景验证夹具，无额外 reload。其完成后应执行 `/tmp/tapir-menu-motion-check.js`（六角色、计时、插值结束、进入游戏中断、减少动态效果、选角计时复位、实际菜单开跑与暂停）。
- 本条是待验证状态，不是视觉/交互验收；保留现有构建与等待进程，不因观察超时重新启动。

菜单动作验证补充：上述等待句柄 41901 已正常完成。随后 `/tmp/tapir-menu-motion-check.js` 六角色全部通过：延迟触发、回到 idle、过渡结束、开跑中断、减少动态效果、选择重置；实际菜单开跑/跳过入场/暂停通过。截图 `output/playwright/menu-idle-greeting.png` 已目视检查，浏览器已刷新回菜单。构建句柄 35859 仍存活，PID 30834 正在读取 Babylon shader 依赖，尚未有最终结果，后续继续轮询同一构建。

菜单动作补充回归：`/tmp/tapir-pet-pause-check.js` 六角色均通过菜单动作→开跑→暂停 60 帧的全部子节点姿态不变、恢复后姿态推进、死亡结算末帧连续 10 帧不变。以 40 鱼干体型执行，检查位置、四元数和缩放；浏览器恢复主菜单。该测试验证姿态状态隔离，不代表动作美感。原生产构建句柄 35859 仍运行（PID 30834），持续读取不同 Babylon 模块，未重启。

### 2026-10-30 — 森林第二层远景林带（源码复测待完成）

- 在测试页面预览 Nature Kit 原树木的稀疏第二层树冠：约 75% 槽位放两棵，x 距中线 34–38，单株限宽 6/深 7，原生高度请求 9–14，保留空隙。种子 123 / 120 米预览新增 40 株，场景 2092 meshes，所有远景包围盒在 ±43.5 地面内、跑道 ±3.5 外。截图 `output/playwright/forest-horizon-preview.png` 已目视检查。
- 预览方案已写入 `src/scenery.ts`，未新增资产/依赖/许可。当前尚需重载源码后检查多种子与回收，不能把运行时预览当作最终源码验证。
- 前一版菜单动作构建句柄 35859 / PID 30834 仍在复制素材；其 JS 转换发生在此森林源码修改前，因此即使完成也只能证明菜单动作版本，不能覆盖新增林带。
- 为加载源码修改而重启开发服务，现句柄 25828 正在启动（旧 29495 已主动结束）；不要因等待超时再次启动。此前场景夹具仍是浏览器运行时预览；待服务 ready 后应重新加载，清除 monkey patch。

森林源码复测补充：开发服务句柄 25828 已 ready。源码重载夹具 86031 正常完成，截图 `forest-horizon-0.png` 已目视检查。`/tmp/tapir-forest-layout.js` 36 个布局状态通过，共检查 360 株远景树；三种种子跨两轮区域再回到原森林后 mesh 数精确恢复为 2100/2083/2103，slots 保持 24，无跑道侵入/地面越界/已销毁阴影引用。此为布局重建检查，非长时间帧率测试。

前一版菜单动作构建 35859 最终 exit 0，1306 modules，Vite 629.9 秒，其中素材复制 290.5 秒。森林源码的新构建 56636 在 tsc 被 signal 9 终止、exit 137，没有编译诊断；待浏览器检查结束后才启动单独重试，日志 `/tmp/tapir-forest-horizon-build-retry.log`，尚待最终结果。

### 2026-10-30 — 主菜单中文标题字体

- 从 Google Fonts 官方 API 下载 ZCOOL KuaiLe 的“猫哥勇闯天涯”六字 TrueType 子集（2300 bytes），本地部署；保留原 OFL 1.1 和版权，`public/assets/fonts/zcool-kuaile/README.md` 记录来源、子集范围、哈希。正文不变，只有菜单标题使用 70px / 400 字重；标题改名时需更新子集。
- 加载阶段等待标题字体，失败回落系统字体，不阻止开跑；素材署名增加字体作者/许可。预览 `menu-title-preview.png` 和最终 `menu-title-{720,960,1280}.png`。
- `/tmp/tapir-title-check-clean.js` 完整通过：三宽度字体已加载、两行标题未越界、署名页可达、故意 abort 字体后仍进入菜单、恢复请求后返回正常菜单。前一测试在模拟失败期间 reload 超时留下 route，清理后重跑；该中间失败不是字体文件损坏。已目视检查预览及署名截图。
- 森林构建重试句柄 99914 已通过 TypeScript 进入 Vite transforming，但期间加入了字体源码，不能据它证明最终版本全部文件的一致构建；完成后需最终构建。因该构建仍活跃，森林帧率对照尚未开始，避免构建负载污染测量。

### 2026-10-30 — 森林远景实际入口性能与构建收尾

- 原森林构建重试 99914 以 exit 0 完成，1306 modules，Vite 434.9 秒（素材复制 146.2 秒）。产物内容核验包含 forestHorizon，但不含 Tapir Title/标题署名/字体 CSS，符合构建开始后才改标题的时间线，不能称作最终版本。
- 构建结束后独立运行 `/tmp/tapir-forest-main-performance.js`：真实主菜单、原 World/音频/UI/循环，测试仅保命和自动升降；1280×720，seed 3628456280，600.263 米，46.019 秒，2759 帧。前 120 帧后帧间隔 median 16.7 ms、p95 18.2 ms、max 51.8 ms、>40 ms 1 次、>100 ms 0 次；无可见性变化/已销毁阴影引用，结束确认暂停并恢复菜单。
- 报告 `output/playwright/forest-main-performance-2026-10-30.json`。它是当前森林到城市短程测量，非同种子 A/B，不能宣称无性能开销或任意时长无卡顿。
- 测量结束后才启动当前源码完整构建：执行句柄 63910，日志 `/tmp/tapir-final-visual-build.log`。本轮不再修改源码，等构建完成后核验产物含标题字体、署名和远景；当前结果待定。

最终构建补充：句柄 63910 在 tsc 收到 signal 9、exit 137，无类型诊断。一次 memory_pressure 快照显示空闲 29%，不能由此认定 OOM，也没有查明终止来源。确认 TypeScript 7 的 Node 启动器执行原生编译器后，以临时 `GOMAXPROCS=2 npm run build` 重试；未改 package/config 或游戏画质。新句柄 53705，日志 `/tmp/tapir-final-visual-build-limited.log`，当前原生 tsc PID 47587 仍运行，尚无最终结果。继续等待同一活跃句柄，不能把有限并行重试视为根因修复。

最终构建跟进：有限并行重试 53705 已通过 TypeScript，进入 Vite transforming（子进程 PID 49360），当前仍在读取不同 Babylon JS 模块，无源码再修改。生产冒烟脚本已准备于 `/tmp/tapir-production-smoke.js`，待构建终态成功且产物核验后，用 5174 独立 preview 检查字体、选角、入场、暂停恢复和署名。5174 当前未启动；不能提前宣称生产验证通过。

最终构建等待补充：53705 已转换 1306 modules，正在复制素材，PID 49360 的读写文件持续变化。检查发现 `public/assets/fonts/zcool-kuaile/title.ttf`、`public/assets/kenney/nature-kit/tree_oak.glb` 带 compressed,dataless 标记；原生采样曾显示文件 read 等待。该状态支持按需读取素材导致等待的可能性，但不证明 signal 9 来源。启动只读、4 worker、每次 256 KiB 的 public/assets 预读（句柄 70154），不改文件内容或系统同步设置；预读与构建仍存活，后续轮询各自原句柄。生产脚本 `/tmp/tapir-production-smoke.js` 仍待构建成功后在 5174 执行。

### 2026-10-30 — 最终视觉版本生产构建与冒烟通过

- 有限并行构建 53705 exit 0；TypeScript 与 Vite 完整成功，1306 modules，Vite 513.5 秒，其中 prepare-out-dir 素材复制 299.4 秒。既有大分块提示仍在。素材预读 70154 完成：235 文件、12,464,002 字节、200.15 秒；仅一次只读预热，不能据此宣称修复系统终止或长期文件读取问题。
- 产物核验：JS 含 forestHorizon、Tapir Title、标题字体、multiplier-sparks、gesture-positive；CSS 含本地字体路径；dist 中字体、OFL、字体 README 与 public 逐字节一致。
- 启动独立 5174 Vite preview，执行 `/tmp/tapir-production-smoke.js`，生产字体加载、菜单入场、暂停/恢复、返回菜单和字体署名页均通过，pageerror 为零。截图 `production-main-menu.png`、`production-paused.png`；主菜单截图已目视检查。先前测试错误地用连续两次 Esc 期待回菜单，实际暂停 Esc 设计为恢复；修正脚本为选择“返回主菜单”后完整重跑通过，未更改产品行为。
- 测试浏览器返回开发地址 5173，临时生产预览随后关闭。该生产冒烟不是完整音频听感、全机型兼容或整体美术满意度验收；高级感目标保持未完成。

### 2026-10-30 — HUD 社区素材实景试装（未合入）

- 下载作者正式免费包 Wenrexa UI Casual #5（https://wenrexa.itch.io/free-ui5，网页标 CC0），本地 `/Users/liukailong/Downloads/WenrexaAssetsUICasual.zip`。解压读取 Yellow 样本原图：强高光、橙红双描边、褐色渐变面板。撤回上一轮“优先试这套”的推荐，不接入运行时；这套风格不能改善本项目所追求的质感。
- 下载 dobo_ui Cozy UI 免费 demo（https://dobo-ui.itch.io/cozy-ui），本地 `/Users/liukailong/Downloads/DEMO_Cozy_UI_Pack_doboui.zip`。官方完整版当前 $4.74，未购买。允许个人/商业项目使用和修改，禁止资产再分发等，非 CC0；不放入公开资产目录。
- 用 demo 原图 SquareButton2_white、IconsOutline37/38_128px 在 Babylon GUI 中临时试装得分、连击面板与血量。脚本 `output/playwright/cozy-hud-audition.js`（本地忽略目录，含原始 PNG data URL）重建测试 World，960×600、种子 123/126/127，森林/天堂/地狱，截图 `hud-cozy-audition-{0,3,4}.png`。不是生产流程验证。
- 初次试装出现父容器裁切边框、原 update 每帧替换心形图导致异步图片无法稳定显示；仅修正试装脚本的层级/裁切和图片源更新，重新截图后原图显示正常。未修改 src。
- 目视结论：白底对比明显改善，但整块乳白面板在地狱过于醒目，暖棕粗框偏经营游戏；直接给现有布局贴面板仍然拥挤，不能视作高级 HUD 已达成。暂不整套接入。下一步需优先重排信息层级与留白，再选轻量边框/图标，避免继续叠加新画风。
- 修正上一轮口头说明：当前源代码高度轨道是 Babylon Rectangle，指针来自 Chequered Ink；Kenney Adventure 高度轨道是旧记录，不能当作当前事实。

### 2026-10-30 — HUD 信息层级与社区素材统一

- 正式修改 src/ui.ts：左上加入当前角色原版 Kenney 头像，得分字号 44，生命与鱼干同行，速度/胖胖值降为次级信息；连击从左下移到左侧统计区下方，同步移动其局部渐变衬底。暂停/设置/声音底图统一为现有 Chequered Ink 黑色按钮原图。
- 区域天气与文案在进入区域后前 4 秒显示、4–6 秒淡出，常驻只保留区域名、进度和距离；下一站说明在入场阶段保留。字幕仍来自原始文案，没有删改角色段子。
- `/tmp/tapir-hierarchy-check.js` 在森林/天堂/地狱渲染源代码，截图 `hud-hierarchy-{0,3,4}.png`；森林截图已目视检查。`/tmp/tapir-hierarchy-responsive.js` 720/960/1280 × 7 连击状态共 21 例通过：分段填充、倍率、上限提示和边界；六头像映射、1/.5/0 入场透明度、过场隐藏通过。720 地狱截图已目视检查。
- `/tmp/tapir-hierarchy-main.js` 真实菜单选角→入场→运行 7 秒→暂停/恢复→返回菜单通过，截图 `hud-hierarchy-main.png` 已目视检查。首次断言错误地寻找“暂停”文字，而页面真实文案是“歇一小会儿”；改用“继续奔跑”后重跑通过，产品未因测试文案而改动。
- `git diff --check` 通过。首个类型检查句柄 34964 收到 signal 9、exit137，无代码诊断；完整构建重试句柄 8901（日志 `/tmp/tapir-hud-build.log`）当前原生 tsc PID 63962 仍运行，未宣称构建通过。不可因观察超时重启该构建。
- 未新增素材授权依赖，未购买/合入 Cozy UI。视觉层级改善不是整体高级感或用户满意度验收，目标保持未完成。

### 2026-10-30 — 拾取反馈区域独立

- 复现上一轮布局中得分容器 y40..94 与拾取提示 y76..104 重叠 18 逻辑像素，固定 +40 截图 `hud-pickup-before-0.png`；实际字符贴近得分与生命行。将拾取提示改为 x28/y160/w240/h20、18px 独立行，在次级统计与连击之间显示。
- `/tmp/tapir-pickup-after.js` 在 720/960/1280 验证拾取提示与总分、鱼干、速度、三个生命图标及连击容器 AABB 无交集，+40 正常显示，feedbackTime=0 后清空；脚本 exit0，`hud-pickup-after-0.png` 已目视检查。
- 构建 8901 已通过 tsc，进入 Vite transforming，仍未终态；拾取位置修改发生于该构建运行中，不能单凭这次 tsc 宣称最新修改通过类型检查。正式产物/最新源码完整检查仍待完成。

### 2026-10-30 — 明暗场景 HUD 次级文字可读性

- 五场景运行时比较灰字、细描边、浅色字+软阴影。2px 描边有明显硬边，未采用。正式 info 从 14px/alpha .75 改为 16px/#edf5f6/alpha1、shadowBlur2，连击说明从 12 改为14px。未添加新的装饰面板。
- `/tmp/tapir-final-legibility.js` 渲染最新源码五场景，截图 `hud-final-legibility-{0..4}.png`；天堂截图目视清楚，原14px灰字截图用于对照。重新运行 `/tmp/tapir-hierarchy-responsive.js`，720/960/1280×7 连击状态、六头像映射、入场淡出和过场隐藏通过。
- 完整构建 8901 当前 Vite 已转换1306模块。PID66107采样有 read 等待，lsof 曾指向 city-kit/building-a.glb；仍存活，不重启。该构建启动后发生拾取行与文字调整，待终态核验产物是否包含最新值；即使 exit0 也不自动视为全部最新源码的类型检查证据。源码自本节调整后冻结，后续优先收尾验证。

### 2026-10-30 — HUD 构建收尾等待

- 本轮未修改源码。8901 经原句柄持续轮询仍存活；Vite PID66107 完成1306模块转换后复制素材，lsof依次观察到 graveyard-kit/pillar-square.glb、urn-square.glb、nature-kit/log_stack.glb 的 public→dist 文件，非仅依赖旧日志判断活跃。
- 最新源码独立类型检查74126再次exit137，无类型诊断；尚未查明signal9原因，不能归因为内存。检查typescript7启动器仅确认Node execve原生编译器路径，未改配置或依赖。待当前构建终态后再隔离验证最新类型检查，避免叠加构建。
- 生产HUD流程脚本 `/tmp/tapir-hud-production-smoke.js` 已准备（7秒真实运行截图、选角、入场、暂停恢复、署名）。只有构建终态并核验最新源码对应产物后才执行，当前尚未启动preview。

### 2026-10-30 — 最新 HUD 类型检查通过，增量产物核验中

- 原完整构建8901 exit0，Vite500.5秒（prepare-out-dir312.5秒）；产物 index-BZt6K4kR.js 含拾取18px/y160，但 race-info仍14px/alpha.75、combo-hint仍12px，证明不是最终字体版本，不能用旧产物验收最新修改。
- 当前冻结源码直接调用项目自带原生 TypeScript 编译器（GOMAXPROCS=2，未修改依赖/tsconfig）句柄2971 exit0，183.48秒，最大RSS217743360字节，无类型诊断。日志 `/tmp/tapir-native-typecheck.log`。这不证明此前signal9的原因已解决。
- 素材逐文件SHA256对比 public→dist，句柄19552/PID74170仍运行，当前曾读到city-kit/building-k.glb；不把文件存在等同于一致性通过。该脚本结束将打印文件数与mismatches。
- 冻结源码补打包句柄85396/PID75628，日志 `/tmp/tapir-hud-final-bundle.log`，临时配置 `/tmp/tapir-hud-bundle-vite.mjs` 只设 copyPublicDir:false、emptyOutDir:false 复用原构建素材；常规项目配置不变。产物目录可能保留旧hash脚本，验收必须读取 dist/index.html 真正引用的新脚本并检查最新字号。
- 本轮尚无生产冒烟结果，必须等85396成功和19552素材一致后执行 `/tmp/tapir-hud-production-smoke.js`。不重新启动仍活跃的两个句柄。

HUD 素材核验收尾：19552 exit0，public 下236文件与dist对应文件SHA256逐一相同，mismatches=[]。最新打包85396/PID75628已转换1306模块，处于rendering chunks，仍存活；源码未再变化。生产preview未启动，生产冒烟仍待该句柄成功且index.html引用的新脚本字号核验后执行。

### 2026-10-30 — 最终 HUD 生产产物与真实流程通过

- 补打包85396 exit0，Vite663.2秒。此前rendering chunks阶段耗时长，原生采样多线程等待，Node只读诊断见active requests/handles为空；随后原进程自然完成。未重启构建，不能认定诊断令其恢复，也未定位长等待根因。临时本地9229诊断端口随进程结束关闭。
- dist/index.html实际引用 index-BNngxGnD.js；静态断言 race-info=16/#edf5f6、combo-hint=14、pickup=18且位置28/160/240/20全部通过。此前最新类型检查2971 exit0、236素材SHA256无差异一起覆盖当前冻结源码和复用素材。
- 独立5174生产preview，`/tmp/tapir-hud-production-smoke.js`：生产字体、选角、入场、7秒真实游玩、暂停/恢复、返回菜单、署名页均通过，pageErrors=[]；截图 `production-hud-final.png` 已目视检查。测试完成返回5173开发页，preview PID83251随后关闭。
- 本轮完成 HUD 验证收尾，不代表整体高级感/音频听感/长时游戏体验已获用户验收；继续保持整体目标未完成。

### 2026-10-30 — 森林跑道黑色接缝修复

- `production-hud-final.png` 显示跑道外沿直线黑缝。固定seed123/120m对照，仅隐藏两个名为edge的早期方盒路沿，黑缝与左侧硬边随之消失；原资产泥土边缘保持。几何边界确认路沿顶面y=.2、草地顶面y=-.075（高差.275），非鱼干或UI覆盖。`road-seam-baseline-0.png`、`road-seam-no-edge.png`已目视对照。
- src/world.ts记录两个已有edge Mesh引用，按biomeBlend让森林visibility0、其他区域1，80米过渡区线性插值。保留社区道路原模型，不改城市/神庙/天堂/地狱稳定段的路沿，不新增模型。
- `/tmp/tapir-seam-fixed.js` 13距离点（含410/2210/2660过渡中点、第二轮循环）全部通过，2个对象引用不变、无销毁替换。`road-seam-fixed-0.png`源代码渲染确认黑缝消失。真实菜单→入场→运行5秒→返回菜单通过，`road-seam-main.png`已目视检查。git diff --check通过。
- 类型检查34214 exit137无诊断；带/usr/bin/time资源统计的复查65583已启动，日志 `/tmp/tapir-seam-typecheck-timed.log`，当前结果待定。不据此宣称修复signal9。未对该小范围场景修改重新执行完整生产打包；最新dist仍是已验证HUD版本。

### 2026-10-30 — HUD 社区素材面板与紧凑连击

- 从已下载 Chequered Ink Cartoon UI 原包提取 `basic black/icon panel big.png`，以未修改的 `panel-black.png` 接入 Babylon GUI，并补来源映射。首次整块灰色 popup 面板试装显得厚重，已替换为两块深色紧凑信息区；没有新增付费或 AI 素材。
- src/ui.ts 删除左侧全屏径向暗罩、减弱顶部渐变；计分/生命/鱼干/速度归入上方148px面板，连击压至96px并在combo=0时隐藏，拾取提示独立放在两块之间。连击字体按位数收缩。首次连击背景被父容器裁切，已让图片与容器尺寸一致。
- `/tmp/tapir-hierarchy-check.js` 渲染森林、天堂、地狱；森林/地狱截图目视检查。`/tmp/tapir-hierarchy-responsive.js` 三宽度×7连击状态、六头像、入场淡出、过场隐藏通过。`/tmp/tapir-compact-check.js` 三宽度×6显隐状态、原图加载、边界和面板裁切检查通过。
- `/tmp/tapir-hierarchy-main.js` 真实选角→入场→7秒奔跑→暂停/恢复→返回菜单通过；截图 `output/playwright/hud-compact-main.png` 目视检查，地狱截图 `hud-compact-hell.png`。git diff --check通过。
- 类型检查10569异常退出无TS诊断；最新冻结源码复查52376运行中，日志 `/tmp/tapir-compact-hud-types2.log`，未宣称通过。没有重新打生产包；当前验证基于开发源码。整体质感目标继续保持未完成。

### 2026-10-30 — HUD 图标按钮原版三态与首次按压闪烁

- 上轮紧凑HUD类型检查52376 exit0（245.08秒）；本轮首次图标状态修改97507 exit0（107.88秒）。
- iconButton共用工厂覆盖声音、设置、暂停：用既有Chequered Ink idle/hover/clicked原图替代alpha变淡，按下图标下移2px，拖出与松开正确恢复。首次真实截图发现动态替换Image.source时按下底图暂时空白；根因是首次状态图异步载入。已改为三个Image预加载、交互只切可见性；尚未就绪的状态暂用idle，保留图标按压反馈。
- `/tmp/tapir-icon-states.js` 真页面验证声音按钮三态原图已加载、图标位移、拖出取消，并实际点击暂停后Esc恢复，再回到主菜单；日志 `/tmp/tapir-icon-preload-states.log` exit0。`output/playwright/icon-pressed.png`已目视，预加载后按下底图可见。测试范围不等同于全游戏美术验收。
- git diff --check通过。最终预加载版本类型检查18961异常退出，无TS诊断；复查77514仍在运行，日志 `/tmp/tapir-preload-icon-types-retry.log`，尚未宣称最新类型检查或生产构建通过。开发服务24687/PID以当前端口实际为准，已就绪，页面留在主菜单。

### 2026-10-30 — 最新 HUD 生产构建收尾

- 最终图标预加载版本类型复查77514 exit0（191.86秒，最大RSS216727552字节），无类型诊断。
- 冻结当前源码，完整Vite生产构建95636/PID98639运行中，日志 `/tmp/tapir-current-production-build.log`。已观察从依赖载入进入transforming；保持原进程，不因观察超时重启。构建包含新panel-black原图及README，由正常public复制流程进入dist。
- 已准备 `/tmp/tapir-compact-production-smoke.js`：字体、选角、入场、7秒游玩、暂停恢复、署名页、页面错误及HTTP错误检查；运行后返回5173主菜单。当前尚未执行，必须等构建成功并确认dist/index.html所引用产物后启动独立preview。整体目标仍未完成。

生产构建95636持续等待：1304模块已转换，PID98639保持存活；lsof先后确认正在复制cartoon-ui/gear.png与city-kit/building-j.glb（public读、dist写）。这是同一个构建进程，未因观察超时重启。类型检查已通过，生产页面冒烟仍待构建终态。源码冻结摘要位于 `/tmp/tapir-production-source-hashes.json`。

### 2026-10-30 — 紧凑 HUD 与图标三态生产验收通过

- 完整Vite构建95636 exit0，528.2秒，prepare-out-dir素材复制339.4秒。dist/index.html引用 `/assets/index-4vQasxGU.js`；源码冻结摘要一致，包内stats-panel/combo-panel/button-art-hover/button-art-clicked/panel-black标识存在，四张相关PNG逐字节与public原图一致。
- `/tmp/tapir-compact-production-smoke.js` 在独立5174生产preview执行通过：字体、选角、入场、7秒实际游玩、暂停恢复、返回主菜单、署名页；pageErrors=[]且HTTP无4xx/5xx。截图 `production-hud-final.png`、`production-paused.png`已目视检查，确认实际新HUD与连击效果。
- 此次本地浏览器观测readyAtMs=1143，250资源请求、104个glb、encodedBytes=8362766；浏览器可能使用已有缓存，不作为冷启动或公网性能基准。
- 页面已返回5173主菜单，测试专用preview PID7370已关闭。最新源码类型检查77514通过，与本次构建/生产流程一起覆盖本轮变更。整体美术高级感、长期游戏手感与音频听感仍不能据此宣称全部完成，目标保持进行中。

### 2026-10-30 — 远景天空素材试装与筛选

- 试装5组现有Quaternius云模型：五场景渲染、14距离点/两轮循环固定引用、地狱渐隐、跑道边界和阴影排除均通过（`/tmp/tapir-sky-check.log`）。但目视中模型像灰色石块/扁平剪影，放大高度、独立材质、改柔和云型后仍不理想，因此整套试装已撤回，不因测试通过强行采用。
- 同时对照隐藏顶部HUD渐变：天空变亮但云仍不理想；该HUD试验仅运行时进行，未保存源码。scenery.ts恢复试装前逻辑，world.ts/ui.ts与生产冻结摘要相同。开发服务已重启，`/tmp/tapir-sky-restored.log`确认页面回到主菜单。
- 找到Kenney官方Skyboxes 1.0（2026-07-14，CC0），原站下载403，改用作者在OpenGameArt发布的原包成功下载。原包保存在Downloads/kenney_skyboxes.zip；Preview.png已目视，柔和的全景晨光/晴空/夜空/异星背景更适合下一步。
- 四张未修改PNG及原License.txt、来源README已放入public/assets/kenney/skyboxes；未加入space以免无用资源。当前尚未接入渲染，也未进入已验收dist。下一步应实现全景背景及五场景平滑切换，再检查雾色衔接、UI可读性和资源开销，不能把下载完成视为美术完成。

### 2026-10-30 — Kenney 全景天空接入，等待开发依赖加载

- 新增src/sky.ts：单个内向球面、双纹理ShaderMaterial沿biomeBlend混合原始4096×2048全景。森林/神庙morning、城市night、天堂day、地狱alien。天空独立于世界灯光和HUD；球面随相机平移、关闭深度写入/拾取/雾，不进入阴影列表。四纹理无mipmap，原文件不改。
- World.ready及assetProgress加入四张纹理，加载失败走已有素材错误界面。素材来源README已更新。类型检查19976 exit0（183.50秒），无类型诊断。
- 首次截图脚本17002在page.reload等待load超时120秒；随后只读页面检查确认document.readyState=interactive、canvas仍是初始HTML加载文案，游戏初始化尚未开始。开发服务PID15659仍在读取Babylon/glTF/WebGPU模块，lsof文件不断变化；没有证据归因为GPU或天空shader。未因观察超时重启。
- 已移除截图脚本的reload，句柄90536等待当前页面菜单就绪（300秒）后再建立五场景fixture；日志 `/tmp/tapir-panorama-scenes-resume.log`。当前无最终截图，天空方向、雾色衔接、切换、UI可读性和资源开销尚未验收，不能宣称视觉完成。当前开发服务77440/PID15659保持运行；生产dist仍是上一轮已验收HUD版。

### 2026-10-30 — 全景天空开发画面与循环验证通过

- 原等待句柄90536成功完成，开发依赖读取结束后页面正常初始化，非渲染死锁。五场景截图发现城市/地狱雾色与全景不衔接，地狱偏亮；增加current/next调色与地平线雾色混合。薄雾带由0.075收窄至0.025以保留纹理细节。
- `/tmp/tapir-panorama-final-scenes.js` 最新薄雾数值截图（日志 `/tmp/tapir-panorama-thin-haze.log`）完成；森林、城市、天堂、地狱已目视。截图 `panorama-{0..4}.png`。天空仅增1个Mesh，原阴影caster数88保持不变。
- `/tmp/tapir-panorama-check.js` 16距离点含场景边界、过渡中点、第二轮循环通过：加载109/109、映射/混合值正确、固定1球面4纹理且引用不变、shader就绪、球心随相机、无天空投影。该测试在最后薄雾数值微调前执行；微调后的五场景重渲染验证shader编译与画面。
- 类型检查最终复查16896 exit0，175.96秒；期间最后只调整着色器字符串中的薄雾数值，未改变TS类型接口。`/tmp/tapir-hierarchy-main.js` 真实选角→入场→7秒游玩→暂停恢复→返回菜单通过，日志 `/tmp/tapir-panorama-main.log`。git diff --check通过。
- 四张原始4096×2048纹理不含mipmap，纹理存储有额外开销；没有据此宣称低端设备性能验收。当前源码开发验收通过，未重新生产打包，dist仍为上一轮HUD版；整体美术质感目标保持进行中。

### 2026-10-30 — HUD 素材复核与无边框运行时对照

- 复核 Volt UI 官方实际预览（https://oguzhangirgin95.itch.io/volt-ui）：深紫厚边框、背包卡片布局。虽组件完整，但不能仅凭“卡通动作”描述断言适合本项目；本轮暂不购买或引入。当前 Chequered Ink 素材已接入，不能把再次找到同一包当成替换完成。
- 在固定森林120m fixture对照原HUD与去除stats/combo黑面板版本。仅删面板会让树冠干扰连击小字；水平渐变试验产生明显底边，未采用。局部径向底衬消除硬边，截图 `output/playwright/light-hud-radial.png`。全部仅运行时试验，未改src/ui.ts；尚需在城市、天堂/地狱和窄窗口验证，再决定落地。
- Nature Kit原始GLB里树叶、树皮等材质metallicFactor=1。运行时全部改0的对照 `dielectric-before.png` / `dielectric-after.png` 已目视：颜色明显变浅，树木仍是原包的青绿色，不能简单归因金属参数；未改源码，也未把它当作最终灯光方案。
- 天空生产构建19564/PID24702保持运行，1307模块转换完成，lsof显示public到dist素材复制持续推进；未因耗时重启。冻结摘要 `/tmp/tapir-sky-release-hashes.json`。类型检查重试40042 exit0（183.61秒），首次13435 exit137无类型诊断，原因未证实。生产烟测仍待构建终态。

### 2026-10-30 — 天空生产版验收与轻量 HUD 落地

- 天空完整生产构建19564 exit0，712.4秒；入口index-Dbiu9JgZ.js。构建时的src/sky.ts、world.ts、ui.ts及四张PNG冻结摘要一致；四张dist天空PNG与public逐字节一致。类型检查40042已通过。
- 生产烟测首次用默认Performance Resource Timing记录容量，返回250条记录并误报天空列表为空。改为在导航前setResourceTimingBufferSize(2000)后重跑：309条资源中四天空均存在；104个模型、encodedBytes=13250929、readyAtMs=1616（可能暖缓存，非冷启动基准）。字体、选角、入场、7秒游玩、暂停恢复、菜单、署名页通过；pageErrors=[]，HTTP无4xx/5xx。日志 `/tmp/tapir-sky-production-smoke-retry.log`。生产preview PID33913已关闭，页面返回5173。
- 轻量HUD五场景运行时对照完成，城市/天堂/地狱已目视；截图light-hud-biome-{0..4}.png。采用去厚面板、保留原社区心形/按钮/头像、左侧局部径向底衬方案。src/ui.ts已落地；底衬按GUI实际像素比例更新，连击区top=196给临时加分提示留出间距。未新增素材许可或付费依赖。
- 新HUD类型检查62832 exit0，171.66秒（首次17929启动异常无TS诊断，重试通过）；期间仅将连击top数值172改196，不涉及类型接口。开发服务因源码修改正常重启为98284。首次最终场景脚本reload返回ERR_ABORTED，已在原页面等待菜单，70074继续验证，未据此重复重启。
- 当前dist是已验收天空/旧HUD版，新HUD源码尚待最终五场景与720/960/1280尺寸验证；整体高级感目标未完成。

### 2026-10-30 — 新 HUD 开发验收与菜单角色补光

- 最终源码五场景脚本70074完成，日志 `/tmp/tapir-light-hud-final-scenes-resume.log`；森林截图light-hud-final-0.png已目视。新HUD尺寸脚本13185通过720/960/1280宽度、7种连击状态、临时加分区与连击区不重叠、六头像、到站淡出、过场HUD隐藏；light-hud-responsive-720/1280已目视。真实流程77280通过选角、入场、7秒游玩、暂停恢复并回主菜单，日志 `/tmp/tapir-light-hud-main.log`。
- 主菜单最初截图仍在镜头移动中，角色位置不能作为稳定遮罩问题证据。稳定画面对照后保留原遮罩范围。运行时试装角色专用补光0.8并截取六角色，熊猫/狐狸等浅色面部未见明显高光截白；随后src/world.ts只在menu=true时设0.8，游玩保留原按场景0.35/0.2/0.65逻辑。
- 新HUD+菜单补光冻结摘要 `/tmp/tapir-hud-menu-hashes.json`；Vite完整构建44879运行中，日志 `/tmp/tapir-hud-menu-build.log`。类型检查35917早期异常终止无TS诊断，65925为重试。开发服务30626/PID39952已因源码修改重启。最终真实流程37911正在验证菜单补光0.8、入场后0.35、新HUD存在、暂停恢复和返回菜单；未提前宣称通过。此轮dist生产同步仍未验收。

最终真实流程37911 exit0：menuFill=0.8、gameFill=0.35、暂停恢复、返回主菜单均通过；hud-menu-final.png与hud-game-final.png已目视，后者实际拾取+10与连击区分离。当前开发页恢复菜单；生产构建44879和类型重试65925继续运行，未重复启动。

### 2026-10-30 — 菜单按钮首次交互缺图复现

- `/tmp/tapir-menu-button-check.js` 在实际菜单将button-wide-yellow-hover.png响应延迟700ms，鼠标首次悬停80ms时记录isLoaded=false；截图menu-first-hover.png已目视，主按钮背景完全消失，只剩深色文字。此为明确的模拟慢素材网络复现，非声称普通网络必现。
- 根因：GameUI.button在pointer enter/down直接替换唯一Image.source，替换时旧图被清空；iconButton已经使用三态预加载并保留idle，不受同类问题影响。待修复范围包括普通按钮、角色选择三态的选中配色，以及头像zIndex，不能只改主按钮。
- 精确补丁已准备于 `/tmp/tapir-menu-buttons-patch.py`，尚未执行，避免改变正在构建44879的冻结源码。下一步在当前构建终态后应用，验证首次慢加载仍显示idle、正常hover/click、拖出取消、角色选择配色和头像遮挡。不可将这份待应用补丁视为修复完成。

### 2026-10-30 — 按钮三态候选修复验收

- 未修改当前44879构建的正式源码。新增临时src/.ui-buttons-preview.ts，内容为src/ui.ts应用 `/tmp/tapir-menu-buttons-patch.py` 后的候选；只由测试浏览器通过请求转向加载，不在main引用。最终合入后必须移除临时模块和测试转向。
- `/tmp/tapir-menu-buttons-verify.js` 实际菜单阻塞hover/clicked素材响应，验证pointer hover+down仍显示已加载idle；释放请求后验证正常hover/clicked、拖出取消。鼠标依次选中六角色，验证三态路径均随选中变黄、头像zIndex=1。结果coldLoadFallback/hover/press/dragCancel=true，roster=6。menu-slow-button-fixed.png与menu-buttons-final.png已目视。
- 候选类型检查78203早期异常无代码诊断，已启动重试（日志 /tmp/tapir-menu-buttons-types-retry.log）。正式源码的上一轮类型检查65925 exit0，199.49秒。生产构建44879/PID39849仍正常读取不同依赖文件；待终态后合入候选、移除临时模块，并运行最终实际流程及新构建验收。整体目标继续。

按钮候选完整真实流程73637 exit0（/tmp/tapir-menu-buttons-flow.log）：选角→入场→7秒游玩→暂停恢复→主菜单全部通过，测试页已回主菜单，仍保留候选请求转向。44879构建与79917类型重试持续运行，原句柄可轮询；正式src/ui.ts尚未合入候选，临时src/.ui-buttons-preview.ts待清理。后续须先确认构建终态，再应用已验证候选，不能把候选验证等同正式版本已发布。

### 2026-10-30 — 按钮修复正式合入

- 不再让中间构建阻塞开发进度：应用 `/tmp/tapir-menu-buttons-patch.py` 到src/ui.ts，逐字节确认与已验证候选相同。79917类型重试exit0（303.99秒）。删除临时src/.ui-buttons-preview.ts，移除测试浏览器对src/ui.ts的请求转向；正式源码无临时模块引用。开发服务59237/PID48166因源码变更重启。
- 44879构建在本次合入期间继续运行，已转换1309模块并进入public复制。因为源码已更新，此构建明确降为中间结果，不能用先前冻结摘要或它的成功状态宣称当前正式按钮代码已生产验收；需后续最终版本独立构建验证。
- 正式慢网络复验88893遇到测试拦截器Route already handled错误，不算通过；随后无拦截测试13507得到normalHover/press/dragCancel=true、roster=6，但退出仍受前次未处理回调影响，不作为干净验收。已改用无拦截历史的sky-production测试会话13455访问5173，日志 /tmp/tapir-menu-buttons-clean-verify.log；旧loading测试会话关闭清理遗留拦截。
- 素材README已注明panel-black不再用于当前HUD，并说明按钮原图三态预加载；未新增付费资源。当前目标未完成。

干净会话13455完成正式页面验证，normalHover/press/dragCancel=true、roster=6，无临时模块转向、无慢网络拦截。截图menu-buttons-final.png为正式页面最新状态。旧loading会话已关闭，当前可继续使用sky-production会话访问5173。

### 2026-10-30 — 火盆从静态贴图改为火苗粒子

- 旧fire-sprite为单粒子、100000秒寿命、零速度，视觉近似静态贴纸。使用同一Kenney flame_01原图做运行时对照，改成向上发射、缩小渐隐和正确BLENDMODE_ADD后，fire-brighter.png中火盆火光明确可见。未生成替代美术资产。
- src/scenery.ts正式接入每组24粒子上限、20/s发射、0.5–1秒寿命、暖色渐隐。减少动态效果时保留单个静态火苗。沿用parent处置时清理粒子系统和observer的机制。
- 首次落地截图暴露manualEmitCount=0会覆盖持续发射；从安装的thinParticleSystem源码确认>−1走手工发射逻辑，改为正常模式−1、减少动态模式1。初次仅检查组数的通过不能证明有火焰，最终检查已增加getActiveCount()>0。
- 正常模式最终65227通过：emitter跟随误差1.23e-8；连续距离1921/2370/4170/4620/6420/6870，火焰组48/0/48/0/48/0，observer 51/3/51/3/51/3。fire-final-4.png已目视，火苗真实可见。减少动态模式60879通过同样循环，容量1/emitRate0；该模式不受正常分支manualEmitCount修正影响。
- 类型检查81054早期异常无诊断，重试71663仍运行（/tmp/tapir-fire-types-retry.log）。真实主流程67659进行中（/tmp/tapir-fire-main.log），完成后恢复菜单。开发服务99196为最新火焰修正版本。
- 前一构建44879已exit0，属于中间HUD/菜单版。按钮合入后的构建80488仍运行（/tmp/tapir-buttons-release-build.log）；此后又加入火焰改动，故不能用该构建结果宣称最新火焰已生产验收。避免每个小改动都启动并发构建；后续集中验证最终批次。整体高级感目标未完成。

### 2026-10-30 — 集中生产验收准备

- 火焰类型检查71663 exit0（311.26秒）；真实流程67659已通过入场、暂停恢复并恢复菜单。最后manualEmitCount仅数值修正，无类型接口变化，最终活跃粒子和循环验证已覆盖该修正。
- 中间按钮构建80488 exit0，767.4秒，其中prepare-out-dir复制素材501秒。它不包含后来火焰改动的确定性证据，不能宣称最新版本已生产验收。
- 最终批次源码摘要 `/tmp/tapir-final-batch-hashes.json` 已固定。使用临时Vite配置 `/tmp/tapir-code-release-vite.mjs`：emptyOutDir=false、copyPublicDir=false、manifest=true，保留既有社区素材，仅重建代码并输出依赖清单；不改项目默认构建配置。
- 素材校验91459/PID61101执行 `/tmp/tapir-verify-public-copy.py`，逐个比对public和dist字节哈希，日志 `/tmp/tapir-public-copy-check.log`。与代码构建可独立运行，必须两者通过才接受生产结果。后续还需校验源码摘要、清单引用、浏览器菜单/入场/暂停/署名与按钮慢加载截图。
- 最终生产脚本 `/tmp/tapir-final-batch-production-smoke.js` 已准备，阻塞按钮hover/clicked图时截取默认底图，释放请求并等待所有拦截处理结束后再unroute，避免前次测试拦截器回调竞态。尚未执行。

最终素材校验91459 exit0：public下243个文件与dist对应文件SHA-256逐一一致，mismatches=[]（/tmp/tapir-public-copy-check.log）。代码构建77445/PID62553继续运行。已准备 `/tmp/tapir-final-batch-verify.py` 检查固定源码摘要、构建清单全部文件/依赖、入口引用与临时模块清理；只有构建成功后才运行。独立5174 preview先启动等待，不提前对旧页面作验收。

### 2026-10-30 — 新火焰局部帧间隔检查

- 34331 exit0，/tmp/tapir-fire-performance.log：地狱960×600测试场景中按1/60推进Run，持续补健康值以保持采样，忽略前30帧后采样210帧；median16.6ms、p9518.3ms、max19.7ms。终点2001.7m，44组火焰、667个活跃火焰粒子。未观察到该测试段明显卡顿。
- 这是本机测试浏览器、约4秒、人工保持健康值的局部渲染检查，不是低端设备、自然完整游玩或长时间性能验收。测试结束已返回5173主菜单。
- 最终代码构建77445已完成1309模块转换并进入rendering chunks；243文件素材校验已通过，源码保持固定。

最终构建77445在rendering chunks阶段暂时无新增日志，PID62553仍存活。只读sample（/tmp/tapir-final-build-sample.txt）显示一个rolldown-worker停在系统open/__open，其他worker等待；这只是采样时刻的文件打开等待证据，不能认定死锁、OOM或具体存储故障。未中止/重启构建，继续沿用原句柄。

### 2026-10-30 — 最终构建流程通过，截图发现按钮首次加载遗漏

- 77445最终构建exit0，425.4秒，入口index-gXZpocWn.js；78876清单校验通过：18个源码摘要一致、317项输出及依赖存在、无临时模块。243个public文件此前已逐字节确认一致。
- 36491生产浏览器流程exit0：4张天空、字体、入场、暂停恢复、署名通过，无页面异常或HTTP错误。资源就绪29.5秒，299请求、104模型、约13.3MB编码传输。本次数据不代表纯网络下载耗时。
- 必须修正验收结论：production-cold-button.png人工检查发现开始按钮无底图，虽然流程断言通过。测试只确认截图存在，没有证明像素正确。首次菜单时idle图也可能尚未加载，单纯回退idle不足以保证可见；production-final-hud.png的HUD已目视正常。
- src/ui.ts文本/头像共用button增加加载期底色，并在任一状态图加载后重新应用当前请求状态，保留原素材。最新补丁晚于上述生产构建，不能把旧构建当作此修复的生产验收。
- 已关闭测试5174预览；5173开发服务因实际源码修改重启。最新可执行用例将黄色按钮全部三态图片暂缓，检查底色并在释放后检查pressed原图恢复。

17938慢加载修复用例exit0：allYellowImagesDelayed/fallbackVisible/pressedArtRestored均为true。menu-idle-fallback.png人工确认开始按钮有黄色底色、文字可读；释放资源后恢复原素材。该补丁仅完成开发浏览器验证，未重新执行生产构建。整体视觉目标保持进行中。

### 2026-10-30 — 奖励文字稳定性

- 普通鱼干触发频繁，不增加上浮/弹跳。关键事件文字取消按剩余时间不断缩小，改成固定字号、末尾180ms淡出，减少动态效果模式同样只改变透明度。
- /tmp/tapir-feedback-check.js在正式开发页面导入GameUI建立独立Scene，检查1/.18/.09/0秒对应alpha1/1/.5/0，scale固定1，拾取提示与关键事件分离；normal/reduce均通过，测试Scene已dispose。
- 最新生产构建46745/PID72655进行中，日志/tmp/tapir-hud-polish-build.log，配置继续复用已校验public文件。类型首轮27889 exit137无诊断，不能认定原因；重试93589/PID73171进行中，日志/tmp/tapir-hud-polish-types-retry.log。继续等待原句柄，不因观察超时重启。
- 当前5173开发服务41588，日志/tmp/tapir-hud-polish-dev.log，包含按钮idle加载底色和反馈淡出两项更新。
- 已向用户询问下一步美术方向：明亮精致卡通／强对比街机／柔和童话；尚未收到选择，整体目标保持active。

### 2026-10-30 — 最新五区域画面检查

- 39948 exit0，/tmp/tapir-hud-polish-scenes.log：五区域最新截图light-hud-final-0..4（09:49）均已人工查看。HUD数字、生命、连击与高度提示在明暗场景均可读；地狱火焰可见。944 meshes、88 shadow casters、disposed=0、环境贴图和接触阴影ready。此为固定种子/距离的视觉检查，不代表自然连续游玩验收。
- 开始时等待菜单未推进，原因是上一项GameUI隔离测试修改了canvas aria-label而未恢复；导航回5173后原等待继续并完成，无需重启构建。截图结束已请求测试浏览器返回主菜单。
- 视觉不足仍存在：天堂远景空，地狱部分绿色道具与环境色调不协调。作为后续具体美术问题，整体高级感目标未达成。
- 46745构建与93589类型重试本轮末仍活着（PID72655/73171），继续沿用原进程。5757源码摘要准备exit0，后续构建成功后执行/tmp/tapir-hud-polish-verify.py，摘要为/tmp/tapir-hud-polish-hashes.json。本轮未再修改源码。

### 2026-10-30 — 构建输出等待

- 类型重试93589 exit0，无诊断。
- 构建46745/PID72655仍运行，已完成1309模块转换并进入rendering chunks。先前lsof显示正在读glTF扩展，随后切换至lightningcss原生模块；确认有阶段进展，未重启进程。
- 新生产流程/tmp/tapir-hud-polish-production-smoke.js已准备，截图使用hud-polish-production前缀，不覆盖前批证据。待构建exit0后先运行/tmp/tapir-hud-polish-verify.py，再启动5174 preview和执行浏览器流程，人工查看cold-button/menu/hud，不能仅凭脚本退出判定视觉通过。
- 本轮未修改源码，整体目标active；已确认的天堂远景空、地狱色调问题后续继续处理。

### 2026-10-30 — 最新HUD生产验收完成

- 构建46745 exit0，12m27s，最新入口dist/assets/index-DIgrv41n.js。只读采样/tmp/tapir-hud-polish-build-sample.txt曾显示rolldown worker在__open等待，随后原进程自行完成；没有重启，也不能由该采样认定具体存储故障。
- 42580清单校验exit0：18个源码摘要一致，317项输出及依赖齐全，无临时模块。素材public未改动，继续使用此前243文件SHA-256一致的副本。
- 54822生产浏览器exit0，/tmp/tapir-hud-polish-production-smoke.log：4张天空、字体、入场、暂停恢复、署名全部通过；pageErrors=[]，无HTTP错误。就绪36.05秒、293请求、104模型、13,307,146编码字节；不能将此数值当作纯下载耗时。
- hud-polish-production-cold-button.png人工确认黄色底色和文本可读；hud-polish-production-hud.png人工确认HUD、拾取分数、连击特效正常。延迟的素材到齐后使用原素材图，开发独立慢加载用例此前已验证状态恢复。
- 生产脚本最后返回5173主菜单。5174仅为本轮测试preview，验收后关闭。整体高级感目标仍active，天堂远景和地狱配色待继续改进。
- 独立材质调查76814：fire-basket/altar-stone/lantern-candle均引用Graveyard Kit的Textures/colormap.png，metallicFactor=0。尚未核对色板与原压缩包一致性，不能据此认定绿色是原作者配色或加载错误。

### 2026-10-30 — 天堂悬空背景与地狱火盆材质

- 从.playwright-cli/kenney-graveyard-kit-5-0.zip核对原始文件：fire-basket.glb与本地SHA-256均f72e5a3f69711b30055219961d16824fe6d1ac5a8240d456d7f1a1a2cb7d5433，GLB色板均a94b4dc4f77a4b8aec96bde94f63912a1ce12aa98eec2c1e9a37c89e20a5f091。原包Previews/fire-basket.png已查看，模型本来就是绿色，排除本地错配色板。
- 运行时对比69276/45008：最初albedoColor(2.4,.45,.3)仍偏绿；(2.4,.08,.025)呈暗铜色。灯笼同样着色会染红烛光，因此正式仅作用fire-basket，保留原贴图和几何。
- 天堂平蓝底是world.ts的sea盒子遮住下半天空。运行时隐藏对比图heaven-sea-hidden.png确认悬空感更明显。正式保存sea引用并用既有bankVisibility渐变，进入天堂海面消失，离开恢复；没有新增模型/材质/粒子数量。
- 70464正式源码浏览器检查exit0，/tmp/tapir-heaven-bronze-check.log：13距离样本（含1310/1760半过渡及第二轮3720）可见性均正确，火盆材质[2.4,.08,.025]，灯笼[1,1,1]。heaven-bronze-final-3/4.png均人工查看；测试最后返回5173。
- 类型首轮5427 exit137无诊断；83438重试仍运行，日志/tmp/tapir-heaven-bronze-types-retry.log。当前dev99740，日志/tmp/tapir-heaven-bronze-dev.log。本次两处改动尚未重新生产构建，之前index-DIgrv41n.js只证明前批HUD版本。
- 整体目标保持active，天堂远景的场景层次仍可继续丰富；本轮改善的是悬空背景而非新增远景资产。

### 2026-10-30 — 天堂错层神庙云岛

- 上批火盆/海面类型重试83438 exit0。
- 13400运行时远景试摆通过并目视，但直接叠加柱子/神庙显得拥挤；正式src/scenery.ts使用现有云模型与Greek Temple，在heaven backdrop按种子22%概率生成高处神庙云岛，替换该位置柱子/星星；高度2.5–5。无新增模型文件或依赖。
- 42452正式浏览器检查exit0，/tmp/tapir-heaven-landmark-check.log：种子123/124/125/126分别8/6/7/4个远景神庙，24个场景槽保持固定；神庙底部与deck世界高度误差<.02，切回森林远景神庙全部回收。测试最后返回5173。
- heaven-landmark-final-3.png已人工查看：近建筑、中层云岛、高层神庙有层次；与早期被撤销的灰色远云实验不同，本次使用有建筑支撑的错层云岛。未证明低端设备性能或全程游玩质量。
- public/assets/README.md更正火盆运行时暗铜色说明，原资产文件不改；已同步dist/assets/README.md。
- 开始集中构建62083，/tmp/tapir-heaven-release-build.log，临时代码构建配置同前。35006先固定18源码摘要/tmp/tapir-heaven-release-hashes.json并生成/tmp/tapir-heaven-release-verify.py，再执行类型检查（/tmp/tapir-heaven-release-types.log）。继续原句柄，源码保持固定直至验收。
- 当前dev96748，/tmp/tapir-heaven-landmark-dev.log。整体目标active。

35006类型首轮exit137且无诊断；已启动重试，日志/tmp/tapir-heaven-release-types-retry.log。未把首轮异常当作类型通过，也未认定OOM。

### 2026-10-30 — 天堂远景局部运行表现

- 78397 exit0，/tmp/tapir-heaven-performance.log。1280×720，本机浏览器，从1470m附近开始推进Run，每帧1/60并补健康值以保持测试，600帧丢弃前60帧后统计540帧：median16.7ms、p9518.5ms、max47.1ms。终点1664.54m，剩1个高层神庙、989 meshes。包含远景槽推进与回收，不是固定静帧。
- 这是约10秒的局部测试，不是低端设备或自然完整游玩验收。流程最后恢复5173主菜单。
- 清理docs/game-design.md中过期的旧标题、60秒有限关卡、空格暂停、1.7秒死亡特写、无模型音频等描述，按当前源码改为实际无尽规则、空格升高、1.25秒死亡特写和现用资产，并补充本批天堂/火盆变更。文档修正未改动冻结的源码。
- 构建62083/PID89625仍处于transforming；类型重试8423/PID90155仍运行，继续原句柄。

### 2026-10-30 — 自然死亡至重开流程

- 9240 exit0，/tmp/tapir-latest-main-flow.log：正式开发页面键盘进入，升至高位后自然受伤，在361米归零；死亡特写、结算（0分/C）、重开、跳过入场、暂停返回菜单均通过，未修改生命值。
- latest-main-death.png及latest-main-result.png已人工查看。角色与UI清晰、按钮可读，但侧向死亡/结算取景能看到地面硬边，视觉尚未通过。当前world.ts草岸为17×.65×180盒子、z=70，运行时横向宽40；侧向镜头会暴露背面/侧面边界。后续需具体对照调整特写地面覆盖范围，不应仅用流程成功宣称美术完成。
- 类型重试8423 exit0。构建62083仍运行，已转换1309模块；源码保持冻结，先完成当前批次验收再落地新的地面修正。

### 2026-10-30 — 天堂批次生产通过；侧向特写场景覆盖候选

- 62083构建exit0，13m39s，入口index-CFqLL9G9.js。84875清单/源码摘要验证exit0：18源码、317清单项，无缺失；45776素材哈希exit0：243文件、mismatches=[]，含新README。
- 99042生产流程exit0，/tmp/tapir-heaven-release-production-smoke.log：4天空、字体、入场、暂停恢复、署名通过，无HTTP/pageErrors；就绪26.4秒，309请求/104模型/13,335,721编码字节。heaven-release-production-hud.png已查看，页面最后返回5173菜单；5174 preview PID98213已关闭。
- 特写问题进一步确认：只扩大草岸仍会留下道路断头，因为道路/场景槽原本主要分配在角色前方，后方仅20–25米。33320第一组同步渲染截图模型未就绪，弃作视觉判断；9054持续渲染后确认单纯铺大地面不足。
- 79846运行时围绕角色分布布景后明显改善；28254分层地面候选进一步去掉道路下方缝隙。cinema-surround-layered.png已查看，属于运行时试验，尚未写入源码。
- 候选逻辑：特写scenery使用24槽start=floor((distance-120)/10)，把每槽index映射到[start,start+24)的同余位置，变化时dispose/rebuild，仍用原seed；道路20槽start=floor((distance-100)/10)。草岸宽180、depth scale2、x=±93.5、z=40；runway和edge depth scale2、z=0。不能让草岸覆盖中间跑道，会遮住局部路面。正常游玩需恢复原尺寸/分布，天堂仍遵循visibility=0。
- 实验脚本/tmp/tapir-cinema-ground-audition.js、/tmp/tapir-cinema-ground-refine.js、/tmp/tapir-cinema-surround-audition.js及/tmp/tapir-cinema-surround-layered.log。必须正式实现后验证模式切换、区域一致、槽位数量/回收以及自然死亡画面，不应把候选截图当作已上线修复。
- 当前源码仅含已生产验收的天堂/火盆改动，整体目标active。

### 2026-10-30 — 液体伸长开关（用户新指示）

- 用户确认明亮精致卡通方向，并要求恢复可伸高的液体设定，随后指定做成开关。主菜单/暂停「操作与设置」和HUD齿轮均能进入，默认开启，tapir-liquid保存本机；暂停切换不重建Run。
- Pet保留原顶点/法线，在下半身local y=.06–.34范围平滑拉长，上半身刚性平移，附件逐帧从原姿态重算，避免位置累积；关闭还原顶点和整体升降。根部不升空，液体模式沿用地面跑步和尘土，普通模式保持原升降/尾迹。菜单不变形，增肥仍生效。
- 6541纯函数测试2项通过；6878、97892原生类型命令exit137无诊断，不作为通过。改用项目正式tsc入口的5684 exit0（/tmp/tapir-liquid-types-js.log）；该入口实际仍调用原生编译器，并非独立JS类型实现。
- 初次95307页面导航超时，服务器仍在读取模型；未重启。2006在同一页面继续后exit0：六动物grounded/faceRigid/reversible均通过，20次相同输入附件无漂移。liquid-high.png已人工查看，脚在地面且身体拉长。测试最后恢复主菜单。
- 24276设置真实流程exit0，/tmp/tapir-liquid-settings-check.log：关闭后刷新保持关闭、重新开启成功；暂停切换前后均10分/31m，恢复游玩成功，最后设置true并返回菜单。liquid-settings.png已查看，标签可读。git diff --check通过。
- 当前开发服务98596/PID7608，/tmp/tapir-liquid-dev.log；未重新生产构建。本批还包含中断前写入的特写surround场景代码，尚需独立验证模式切换及自然死亡画面。整体目标active，明亮卡通光照调色后续继续。

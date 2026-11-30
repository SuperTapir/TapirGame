# 用户指定的游戏反馈音效

## 备战音乐（2026-11-04）

- `loadout-music.ogg`：用户指定的 [Brotato Original Soundtrack - Liquid Glass](https://www.youtube.com/watch?v=YrsCvIJ4Abw)，上传者 Blobfish Games，作曲 Adonai。保留整首音乐及自然淡出，去掉末尾空白（原片 0–162.65 秒）；48 kHz 双声道 Ogg Opus，96 kbps，不改音高、速度或文件增益。仅在备战页循环播放，切换角色和装备不重播；离开、静音或失焦暂停，再进入继续；音量 .32。来源及校验值见 `sources.json`。

## 商店音频（2026-11-04）

- `shop-music.ogg`：用户指定的 [Slay the Spire: Meet The Merchant Extended](https://www.youtube.com/watch?v=X0wBWr_KuVE)，上传者 The Dumping Ground。从加长版提取约 110.531 秒的一个循环周期，以波形相关性校准边界；48 kHz 双声道 Ogg Opus，96 kbps。进入商店循环播放，离开、静音或失焦时暂停，再进入从暂停处继续；音量 .32。
- `shop-buy.wav`：用户指定的 [Cash Register Cha-Ching | Sound Effect | (Kaching) - Sound - HD](https://www.youtube.com/watch?v=trR5YxZjfes)，上传者 cashregistersound。保留原片 2.11–3.60 秒，去掉首尾空白并保留尾音，48 kHz 双声道 16-bit PCM，不改音高、速度或文件增益；音量 .55。仅成功保存购买后播放；余额不足、保存失败不播放，静音/后台恢复不补播。

两份素材的原始信息、处理范围及校验值见 `sources.json`。

下载日期：2026-10-31。来源、原始标题、上传者、时长、剪裁范围和 SHA-256 见 [sources.json](sources.json)。包含游戏和人声音效，不是 Kenney/CC0 素材；视频没有提供明确的再分发许可声明。

| 用途 | 文件 | 来源 | 接入情况 |
| --- | --- | --- | --- |
| 吃鱼 | fish-coin.wav | https://www.youtube.com/watch?v=wIamg9wSdMg | 每次拾取；保留原有八级升调反馈 |
| 连击升级 | combo-1up.wav | https://www.youtube.com/watch?v=DhfRacFexpU | 连击倍率提升时播放一次，倍率封顶后不重复升级提示 |
| 拾取护盾 | combo-1up.wav（复用） | https://www.youtube.com/watch?v=DhfRacFexpU | `shield` 音效，原速、音量 .32；只跟随 `shieldSerial` 拾取事件，消耗护盾不播放，暂停/静音/后台恢复不补播 |
| 再来一局 | retry-bonfire.wav | https://www.youtube.com/watch?v=wLAA0BZpbIE | 结算重开或暂停重开；首次开始仍用原入场音效 |
| 打开设置 | settings-confirm.wav | https://www.youtube.com/watch?v=iG380KpJ8Iw | 打开操作与设置时一次；暂停状态允许此提示自然结束 |
| 江西小炒灼烧 | burn-fire.wav | https://www.youtube.com/watch?v=SB4limUh_kw | 吃到小炒时替换普通受伤声；持续灼烧不反复播放，致死时优先死亡音效 |
| 障碍物碰撞 | obstacle-hit.wav | https://www.youtube.com/watch?v=-vH2b55TSHI | 非致命碰撞替换普通受伤声；致死时优先死亡音效 |
| 地狱入场 | hell-entry-laugh.wav | https://www.youtube.com/watch?v=MUMrzSxRgXg | 每次进入地狱一次；停留和暂停恢复不重复，下轮进入可再次触发 |
| 完成一圈 | lap-complete.wav | https://www.youtube.com/watch?v=XK-pXjhgO48 | 跑完五区域、从地狱返回森林时一次；每圈可触发，暂停恢复、解除静音不补播，死亡优先 |
| 新角色解锁 | character-unlock.webm | https://www.youtube.com/watch?v=gO1XOQmV1SY | 结算展示本局新解锁角色时播放一次，多角色合并提示；替换死亡尾音，静音或后台不补播 |
| 无敌状态 | invincibility.webm | https://www.youtube.com/watch?v=TlpTVRNHRRo | 仅储备，不预加载、不接入机制；尚未制作无缝循环 |

WAV 音效解码为 48 kHz 双声道 16-bit PCM，只去除开头和末尾的静音，保留音效主体和尾音，不改变文件内的音高、速度和音量。角色解锁及预留无敌素材保留原始下载的完整 WebM/Opus 文件。

运行时音量：吃鱼 .38、连击 .32、重开和设置 .28、角色解锁、灼烧、碰撞和地狱入场 .42。除了既有吃鱼升调，均按原速播放。静音、切后台和失焦停止所有音效；同一次事件不重复播放。

## 场景 BGM

森林、城市、原神殿和天堂分别从[动森合集](https://www.youtube.com/watch?v=cK002dkICpA)的 0:15、12:15、24:15、36:15 开始取 40 秒。地狱使用 [Super Mario Bros. - Castle Theme](https://www.youtube.com/watch?v=I9TFZbC27aw)，上传者为 DAFTPUNKletlive。五条音轨均为本地选段，使用 Ogg Opus 编码并按约 -20 LUFS 处理。未核实公开分发许可。

2026-11-09：第三张地图已改为雪山，当前改用 `island-snow.ogg`。继续沿用用户指定的动森合集，取本地 `island-collection/28.m4a`（56:00 段）的 12–102 秒，以 2 秒首尾交叉淡化形成 88 秒循环，播放从合集约 56:14 开始；恒定增益 +1.8 dB，保留原速和音高。旧 `island-temple.ogg` 不再用于场景播放。音乐盒与曲目提示统一显示“动森合集 · 雪山”，沿用雪山风声与地图过渡混音。校验值见 `sources.json`。

音乐盒另收录完整动森合集，由 BGM channel 演奏。发布者只在 10:00 标记河流版，未提供逐曲标题。island-collection 目录保留原 AAC 音频，按约两分钟连续分为 31 段，最后一段约 1 分 42 秒。显示时间是合集内的位置。

音乐盒封面来源：

- 《I'm O.K.》：[Apple Music](https://music.apple.com/tw/album/im-o-k/905206471?uo=4)
- 《黑色柳丁》：[Apple Music](https://music.apple.com/tw/album/%E9%BB%91%E8%89%B2%E6%9F%B3%E4%B8%81/914664926?uo=4)
- 《流沙 (Reimagined) - Single》：[Apple Music](https://music.apple.com/tw/album/%E6%B5%81%E6%B2%99-reimagined-single/1694877806?uo=4)
- 动森合集：[BGM channel 原视频封面](https://www.youtube.com/watch?v=cK002dkICpA)

# Kenney 奥义特效与满蓝反馈素材

核验日期：2026-11-05。本文记录官方许可、实际文件和本项目应用建议；效果与声音的具体表现仍由实现与实玩确认。

## 官方素材包

| 包 | 官方明确的信息 | 官方下载 |
| --- | --- | --- |
| [Particle Pack](https://kenney.nl/assets/particle-pack) | 80 张、512×512、CC0、2018 年版本 1.0 | [原始 ZIP](https://kenney.nl/media/pages/assets/particle-pack/f8fe0f8cb8-1677578741/kenney_particle-pack.zip) |
| [Digital Audio](https://kenney.nl/assets/digital-audio) | 60 个音频、CC0、2012 年版本 1.0 | [原始 ZIP](https://kenney.nl/media/pages/assets/digital-audio/216eac4753-1677590265/kenney_digital-audio.zip) |
| [Sci-fi Sounds](https://kenney.nl/assets/sci-fi-sounds) | 70 个音频、CC0、2020 年版本 1.0 | [原始 ZIP](https://kenney.nl/media/pages/assets/sci-fi-sounds/6b296f9ecf-1677589334/kenney_sci-fi-sounds.zip) |

本次可读取官方页面及许可声明，但 shell 下载三个官方 ZIP 均返回 403。使用项目已采用的公开镜像取文件，保持原始字节；镜像来源不冒充作者托管原档，也不声称独立证明与不可访问 ZIP 完全一致。

## 实际采用的四张新纹理

项目实施者已选入下列纹理，全部逐张视觉检查。现有 `light_02.png`、`spark_03.png`、`star_05.png`、`star_09.png` 也可继续复用。原包不是已经完成的火影技能动画，需要组合、着色与运动才能得到本项目表现。

| 文件 | 看图确认的内容 | 使用建议（本项目设计） |
| --- | --- | --- |
| [twirl_01.png](https://raw.githubusercontent.com/Calinou/kenney-particle-pack/master/addons/kenney_particle_pack/twirl_01.png) | 有明显明暗头尾的圆形旋流 | 螺旋丸的高速旋流、吸鱼技能的向内收拢旋涡 |
| [magic_01.png](https://raw.githubusercontent.com/Calinou/kenney-particle-pack/master/addons/kenney_particle_pack/magic_01.png) | 五节点发光法阵 | 转化领域、护体技能足下符文；避免与所有技能共用同一种圆环 |
| [flare_01.png](https://raw.githubusercontent.com/Calinou/kenney-particle-pack/master/addons/kenney_particle_pack/flare_01.png) | 中央耀斑与横向光芒 | 满蓝瞬间的短促亮芒、施放起始爆点 |
| [symbol_01.png](https://raw.githubusercontent.com/Calinou/kenney-particle-pack/master/addons/kenney_particle_pack/symbol_01.png) | 心形符号 | 再生时上浮的绿色心形粒子 |

镜像：[Calinou/kenney-particle-pack](https://github.com/Calinou/kenney-particle-pack/tree/master/addons/kenney_particle_pack)。项目已有此来源和 Particle Pack 原许可记录。

补充审图：`symbol_02.png` 是五角星，**不是十字**；`magic_03.png` 是锐利的四向符文环；`twirl_03.png` 是多层旋流。它们只是候选，当前四张新增文件足够组合出更有层次的效果。

## 六技能应用方向

以下是根据实物贴图形状提出的设计建议，不是 Kenney 官方定义的技能。

- 螺旋丸：亮核＋旋流＋短尾迹，投出时有明确起始爆点。
- 百豪之术：初次治疗闪光与持续上浮爱心分开，让“已回血”和“仍在再生”均可读。
- 伊邪那岐：前方大范围法阵，物品转化位置出现独立小闪光，避免只有角色脚下一个圈。
- 万象天引：向角色收拢的旋涡与鱼干轨迹，让吸附方向可见。
- 须佐能乎：保留有体积的护体轮廓，叠加法阵、能量边缘和少量闪电，使免疫期持续可辨。
- 超神罗天征：向前扩大的冲击环＋爆点/尘烟，明显区别于吸鱼技能向内运动。

满蓝应同时有一次强反馈和持续可用提示：一次亮芒、就绪短音、醒目的文字/空格提示；之后保留稳定光边或慢呼吸。减少动态效果模式保留颜色、文字和声音，不需要频繁爆闪。

## 音效候选与精确时长

已下载到 `/tmp/kenney-ultimate-candidates/`，通过 ffprobe 确认时长。原始 OGG 未裁剪或改音量。音效选择基于文件类别与长度；本研究未主观试听，最终应在游戏中听过后定音量和混音。

| 文件 | 时长 | 候选用途 |
| --- | --- | --- |
| `powerup12.ogg` | 0.862041 s | 满蓝首选候选；短于 1 秒，独立于拾鱼/连击音 |
| `powerup1.ogg` | 1.201633 s | 更长的满蓝备选 |
| `powerup7.ogg` | 0.522449 s | 更短的就绪提示备选 |
| `explosioncrunch_000.ogg` | 0.777460 s | 施放冲击音候选 |
| `impactmetal_000.ogg` | 0.634898 s | 偏金属冲击的备选 |
| `forcefield_000.ogg` | 0.954014 s | 护罩/领域建立候选 |
| `forcefield_002.ogg` | 0.955079 s | 护罩备选 |
| `phaserup3.ogg` | 0.522449 s | 短促能量提示备选 |

下载镜像与文件：

- [Digital Audio 固定提交目录](https://github.com/npmiaman/game-forge/tree/2b25427358dbfb6badd47f658ba71a6de748e548/assets/sounds/digital-audio)
- [Sci-fi Sounds 固定提交目录](https://github.com/npmiaman/game-forge/tree/2b25427358dbfb6badd47f658ba71a6de748e548/assets/sounds/sci-fi-sounds)
- [powerup12 原始镜像文件](https://raw.githubusercontent.com/npmiaman/game-forge/2b25427358dbfb6badd47f658ba71a6de748e548/assets/sounds/digital-audio/powerup12.ogg)
- [explosioncrunch_000 原始镜像文件](https://raw.githubusercontent.com/npmiaman/game-forge/2b25427358dbfb6badd47f658ba71a6de748e548/assets/sounds/sci-fi-sounds/explosioncrunch_000.ogg)

已将下载字节按 Git blob 格式计算 SHA-1，与该固定提交树中记录逐项核对。官方页面独立证明两个包的 CC0 声明；项目已有同仓库、同固定提交的 Music Jingles 镜像许可清单。

### 升调候选补核

使用 FFmpeg 解码为 22,050 Hz 单声道，取多个 1,024 采样窗的频谱最大峰进行粗略比较（不能替代试听）。`powerup7.ogg` 中段的主峰呈约 1,055 → 1,486 → 1,658 Hz 上行，`powerup9.ogg` 呈约 1,055 → 2,218 → 2,498 Hz 上行；`powerup3.ogg` 则偏下行。因而若明确需要“升调就绪”而非泛用 powerup，推荐 `powerup7.ogg`，运行时 playbackRate 取 0.7–0.75，可得到约 0.70–0.75 秒，保留升调关系。此为运行时播放建议，不修改原始音频文件。`powerup12.ogg` 的频谱较复杂，不能只凭文件名描述成简单升调音。

## 最终实现与用户校准

实际使用新增 `twirl_01`、`twirl_03`、`magic_01`、`flare_01`、`symbol_01` 五张纹理。就绪音采用 `powerup7`，施放冲击采用 `explosioncrunch_000`，治疗/护体采用 `forcefield_000`。

用户随后明确要求满蓝状态更内敛，参考究极风暴的蓝白透明能量。最终去掉金色尖状爆气和强电弧，改用已有 `flame_01` 的低透明度贴身气流，加淡蓝边缘和少量上浮光点。满蓝短横幅、独立提示音与持续可用的空格按钮保留。参考 [万代南梦宫官方《究极风暴4》说明书](https://media-center.namcobandaigames.eu/manuals/nsuns4/game/pc/NSUNS4_PC_manual_GB.pdf) 的 Chakra Load 蓝色气场描述，仅借鉴视觉方向，不将其充能机制视为本项目规则。

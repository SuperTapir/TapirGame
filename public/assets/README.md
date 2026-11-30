# Community assets used by TapirGame

Kenney packs were obtained from the author's official pages or mirrors recorded in each pack's README. Each pack retains its unmodified License.txt and is CC0. Other sources have their own license records, including the CC BY 3.0 Greek temple; see the source-specific README files. In-game credits list the sources.

| Pack | Version | Source | Included subset / modifications |
| --- | --- | --- | --- |
| Cube Pets | 2.0 (archive filename says 1.0; internal license says 2.0) | https://kenney.nl/assets/cube-pets | Original animal-cat.glb and colormap texture. Runtime whole-character width/depth scaling; original vertices and vertical proportions preserved and root translated for height control. Original run clips used for legs/tail. |
| Nature Kit | 1.0 | https://kenney.nl/assets/nature-kit | Trees, rocks, bushes, flowers, mushrooms, grass. Original meshes/materials, scaled and arranged into scenery. |
| Food Kit | 2.0 | https://kenney.nl/assets/food-kit | fish, pan-stew, pepper and their shared atlas. Scaled and composed as collectibles/hazards. |
| UI Pack | 2.0 | https://kenney.nl/assets/ui-pack | Green/grey/yellow depth buttons, renamed locally. Nine-slice use in Babylon GUI. |
| Particle Pack | 1.0 | https://kenney.nl/assets/particle-pack | Transparent star, smoke, flame and trace sprites, tinted at runtime. |

The game does not fetch assets from third-party CDNs at runtime. Only the selected files are included, not whole source archives. Gameplay rings, roadway, particle emitters and GUI layout are project-authored.

当前可选 Cube Pets 角色：cat、dog、fox、bunny、panda、pig；保留各模型原生 idle、run、gesture-negative 动画。


无尽场景新增官方 CC0 素材（2026-10-29 下载，保留各目录 License.txt）：
- City Kit (Commercial) 2.1：https://kenney.nl/assets/city-kit-commercial 。使用街边建筑、摩天楼及低细节远景楼群，原始材质和贴图，按街区缩放排列。
- Graveyard Kit 5.0：https://kenney.nl/assets/graveyard-kit 。使用 column-large、crypt-large、fire-basket、altar-stone。柱子使用游戏的大理石材质；火盆保留原模型和贴图，在运行时调为暗铜色，以配合熔岩场景；其余保持原材质。
- 神庙屋顶/柱廊、天堂石门/星星、地狱岩峰/方尖碑均由上述原包模型摆放组成。云雾和火焰使用原包 smoke_01 / flame_01 粒子贴图；不再自行生成装饰模型。

- Platformer Kit 4.1：https://kenney.nl/assets/platformer-kit 。使用 platform 与 star；平台组件在神庙中统一为石材色。
- City Kit Roads 2.2：https://kenney.nl/assets/city-kit-roads 。使用 road-straight 与 light-curved，保持原始模型/贴图。
- Graveyard Kit 另使用 crypt-large-roof、pillar-obelisk、rocks-tall、iron-fence-border-gate；屋顶和柱子统一石材色，天堂门统一金色。

天气与背景扩充：继续使用上述已下载的官方素材包，未添加自制模型。Nature Kit 新增松树、秋树、细树、棕榈、帐篷、营火和岩壁；City Kit 新增楼房、摩天楼和遮阳伞；Graveyard Kit 新增陶罐、残墙、烛灯、枯树、石建筑和碎石；Roads 新增电线杆、垃圾箱和施工设施；Platformer Kit 新增雪树、悬空雪台、宝石和宝箱。精确文件清单见 src/assets.ts。

环境粒子新增 Particle Pack 的 dirt_02、circle_01、spark_03、smoke_03，配合已有 trace_01/smoke_01：森林飘絮、城市细雨、神庙风沙、天堂光尘、地狱灰烬火星。仅调整粒子的颜色、尺寸和运动，未修改原始贴图。

## 声音资源

Kenney Interface Sounds（6 个原始 OGG）和 drakzlin music loops / Action（2 个原始 MP3），均 CC0；作者、下载地址、用途和许可见 [audio/README.md](audio/README.md)。

## HUD / UI

- [Kenney UI Pack – Adventure](https://kenney.nl/assets/ui-pack-adventure): CC0 panel/button/round badge/life-gem assets, using the original Double PNG files. See `kenney/ui-adventure/`.
- [Kenney Game Icons](https://kenney.nl/assets/game-icons): CC0 pause/settings/audio glyphs, original White/2x PNG files. See `kenney/game-icons/`.
- HUD and menu remain Babylon GUI. Sources, original asset names and original license files are retained in each directory.

## 环境光照

[Poly Haven Kloppenheim 06](https://polyhaven.com/a/kloppenheim_06)，Greg Zaal，CC0。原始 1K HDR 存于 `polyhaven/`，用于 PBR 环境光照和反射；来源、许可与原文件校验值见同目录 README。

## City vehicles
- [Kenney Car Kit 3.1](https://kenney.nl/assets/car-kit), author mirror: https://opengameart.org/content/car-kit . CC0, original License.txt preserved under `kenney/car-kit/`.
- Original sedan, taxi and delivery GLB files and shared colormap; scaled as parked roadside scenery. No vehicle collision or traffic simulation added.

- [Kenney Input Prompts Pixel 1.0](https://kenney.nl/assets/input-prompts-pixel): CC0, unchanged `tilemap_packed.png` + `Tilesheet.txt`; all keyboard prompts in HUD, guides and buttons are cropped from it. See `kenney/input-prompts-pixel/`.
- [Kenney Cursor Pack 1.1](https://kenney.nl/assets/cursor-pack): CC0, unchanged Outline `pointer_b.png` (game cursor) and `hand_point.png` (button hover). See `kenney/cursor-pack/`.
- [Kenney Emotes Pack](https://kenney.nl/assets/emotes-pack): CC0, six unchanged Vector Style 1 emote bubbles popped beside the cat on good/bad food. See `kenney/emotes-pack/`.
- [Kenney Pattern Pack Extra](https://kenney.nl/assets/pattern-pack-extra): CC0, `pattern_016` (plus two recoloured transparent copies) for the menu backdrop texture and page-switch curtain. See `kenney/pattern-pack-extra/`.
- Main-menu and modal buttons use the existing Kenney UI Pack (2.0) `yellow-button.png` and `grey-button.png` nine-patch assets; original CC0 license is in `kenney/ui-pack/License.txt`.

- HUD and result score typography: original `Font/Kenney Future.ttf` from Kenney UI Pack 2.0, saved as `kenney/ui-pack/kenney-future.ttf` (34,160 bytes), unchanged; same bundled CC0 license. Chinese text retains system CJK fonts.

- HUD life indicators: [Kenney New Platformer Pack](https://opengameart.org/content/new-platformer-pack), unchanged Double PNG full/empty hearts, CC0; original license and download provenance in `kenney/new-platformer-hud/`.
- HUD circular button base: unchanged `PNG/Grey/Default/button_round_depth_flat.png` from UI Pack 2.0, saved as `kenney/ui-pack/grey-round.png`; dark glyphs are unchanged Game Icons `PNG/Black/2x/{pause,gear,audioOn,audioOff}.png`, saved with `-dark` suffix. Both original CC0 licenses were already retained.

- Hell scenery variation uses five additional unchanged GLBs from the already-sourced Kenney Graveyard Kit: `iron-fence-damaged`, `stone-wall-curve`, `gravestone-broken`, `coffin-old`, `lightpost-double` (149,640 bytes total). Original pack license retained in `kenney/graveyard-kit/License.txt`; no custom decorative models.

- Graveyard crypt buildings now combine the original wall and matching roof modules. Added unchanged `crypt-small-roof.glb` (27,284 bytes); reused existing `crypt-large-roof.glb`. Roof base is aligned to the wall top, then both modules scale together.

- Height gauge: unchanged UI Pack 2.0 `PNG/Yellow/Default/slide_vertical_grey.png` and `slide_hangle.png`, saved as `height-track.png` and `height-handle.png`. Track uses nine-patch rendering to preserve circular ends; original CC0 license retained.

### HUD flat control refinement (2026-10-30)
- Added unchanged `Kenney UI Pack 2.0/PNG/Grey/Default/button_round_flat.png` as `kenney/ui-pack/grey-round-flat.png` for pause/settings/audio controls. Source: https://kenney.nl/assets/ui-pack ; CC0, original license already retained.
- Reviewed SunGraphica Comprehensive Cartoon UI previews; not integrated because its heavy borders/gradients conflict with the current visual direction. No paid assets purchased.

### Forest landmark compositions (2026-10-30)
Added seven unchanged Nature Kit 1.0 GLBs from the original archive: `log_large`, `log_stack`, `stump_old`, `stone_tallC`, `stone_largeC`, `tent_smallClosed`, `tree_pineRoundD`. Source: https://kenney.nl/assets/nature-kit ; author Kenney, CC0. Total additional model bytes: 66,700. These use embedded materials and no external texture files. Scene code scales/rotates these original models into four seeded compositions; no new decorative mesh geometry is generated.

### Cloud architecture (2026-10-30)
Three original Quaternius cloud GLBs (CC0, 68,088 bytes combined) replace the snow-block islands and repeated additive cloud billboards in heaven. Model pages, exact downloads and license record are in [quaternius/clouds/README.md](quaternius/clouds/README.md). Geometry is unchanged; a shared matte material with gentle fill replaces metallic FBX-conversion materials at runtime. Rounded clouds support near architecture; distant clouds mix all three shapes. Snow platforms/trees remain in the asset library but are no longer loaded by the active scene manifest. In-game credits now include Quaternius and a source link.


### City streetscape additions (2026-10-30)
Four unchanged GLB files from existing Kenney author archives, 623,872 bytes total:
- City Kit Commercial 2.1: building-k.glb, building-n.glb (https://kenney.nl/assets/city-kit-commercial).
- City Kit Roads 2.2: traffic-light.glb, construction-light.glb (https://kenney.nl/assets/city-kit-roads).
All reference their original Textures/colormap.png; extracted archive texture bytes match the existing local files. Original CC0 License.txt files retained. Runtime arrangements add traffic-control, construction and greenery curb groups; no authored decorative geometry or new external requests.

### Hell dead-tree silhouettes (2026-10-30)
Two unchanged Quaternius CC0 dead-tree GLBs (71,708 bytes total) replace evergreen pines in three hell scenery compositions. Exact source pages, downloads and hashes: [quaternius/dead-trees/README.md](quaternius/dead-trees/README.md). No lava assets added.

### City corner plazas (2026-10-30)
Added unchanged `detail-parasol-b.glb` (12,120 bytes) from the existing Kenney City Kit Commercial 2.1 archive, https://kenney.nl/assets/city-kit-commercial. Original CC0 license retained; referenced colormap bytes match the local original texture. Its authored parasol/table/seating model combines with existing Nature Kit trees and bushes in seeded low-rise street corners.

### Heaven stone pedestals (2026-10-30)
Reused original Graveyard Kit `pillar-square` as a pale stone pedestal beneath floating stars. Replaced the Platformer Kit wooden `platform`, which is retained on disk but removed from active loading. Pillar meshes are cloned before assigning the heaven material so shared original/gate materials remain intact.

### Hell fantasy lava trees (2026-10-30)
Two original Quaternius Tree Lava GLBs, 94,448 bytes combined, CC0. Exact source pages, downloads and hashes in [quaternius/lava-trees/README.md](quaternius/lava-trees/README.md). Used as far silhouettes and one near-landmark composition. Original atlas retained; runtime reduces imported metallic shading and adds gentle emissive fill. These are abstract fantasy trees, not volcanoes or lava terrain.

### Character selection portraits (2026-10-30)
Six unchanged Cube Pets archive preview PNGs now supply the main-menu character roster. Original source: https://kenney.nl/assets/cube-pets, Kenney CC0. Files and provenance: [kenney/cube-pets/portraits/README.md](kenney/cube-pets/portraits/README.md). Kenney UI Pack 2.0 now provides the roster selection background.

### Forest undergrowth (2026-10-30)
Added unchanged Kenney Nature Kit 2.1 GLBs from the original archive: flower_purpleB (8,084 bytes), grass_leafsLarge (13,988 bytes), plant_bushLarge (6,436 bytes). Source: https://kenney.nl/assets/nature-kit. Existing original CC0 License.txt retained. Models use embedded material colors with no external image dependency. Four seeded vegetation patches per forest slot, with low verge growth and larger rear bushes; original authored models only.

### Forest trail modules (2026-10-30)
Added unchanged Kenney Nature Kit 2.1 ground_pathStraight.glb (5,620 bytes) and ground_pathRocks.glb (8,036 bytes), from the original archive, CC0 under the existing License.txt. Source: https://kenney.nl/assets/nature-kit. Forest uses the authored trail outlines/stone detail; original grass submaterials are replaced at runtime with the existing bank material for consistent lighting and transition tint. Original files are untouched.

### Temple stone paving (2026-10-30)
Two original KayKit Dungeon Remastered 1.0 stone-floor GLBs (66,484 bytes combined), by Kay Lousberg, CC0. Embedded original atlas retained. Pinned source revision, hashes and original license: [kaykit/dungeon/README.md](kaykit/dungeon/README.md). Names changed only from .gltf.glb to .glb. Runtime assembles four tiles per temple segment and reduces vertical relief; no geometry or atlas edits. KayKit attribution/source link included in the in-game credits.

### Heaven pale paving (2026-10-30)
Added original KayKit Dungeon Remastered floor_tile_small (20,740 bytes), with embedded atlas, pinned source/hash in [kaykit/dungeon/README.md](kaykit/dungeon/README.md). Reuses existing original CC0 license and credits. Runtime pale warm material adjustment applies only to this asset; temple paving retains its original appearance. The candidate decorated tile contained bones and was removed from active/public assets.

### Hell fractured paving (2026-10-30)
Added original KayKit floor_tile_small_broken_A/B (43,740 bytes combined) from the same pinned author repository. Original atlas and GLB bytes retained; hashes, sources and runtime material adjustments in [kaykit/dungeon/README.md](kaykit/dungeon/README.md). Existing KayKit CC0 license and credits cover both additions.

## Cartoon HUD icons

Chequered Ink — [Cartoon UI Pack](https://ci.itch.io/cartoon-ui-pack). Selected unchanged PNGs and the author’s custom license/source mapping are in `chequered-ink/cartoon-ui/README.md`. These are not CC0; attribution retained.

City skyline extension: four original Kenney City Kit Commercial 2.1 low-detail buildings (a/e/h/n), CC0. Two seeded blocks behind each city street composition; original colormap retained. Hashes and source mapping: `kenney/city-kit/README.md`.

### Main-menu Chinese title

ZCOOL KuaiLe by The ZCOOL KuaiLe Project Authors, SIL Open Font License 1.1. Official source: https://github.com/googlefonts/zcool-kuaile . Locally served Google Fonts subset and original license: `fonts/zcool-kuaile/`; provenance, checksum and six-character scope are documented in that directory. Not CC0.

### Panoramic skies (2026-10-30)
Four original 4096×2048 PNGs from Kenney Skyboxes 1.0, CC0: morning, day, night and alien. Original bytes and license retained; source and author mirror in [kenney/skyboxes/README.md](kenney/skyboxes/README.md). Runtime blends two panoramas through the existing 80 m biome transition. Five-biome development screenshots and transition/lifecycle checks passed. The panorama production build and menu/play/pause/credits smoke test passed on 2026-10-30; subsequent UI changes have their own pending release validation.

### Menus, panels and relic art (2026-11-03)

Menus and panels use [Kenney UI Pack](kenney/ui-pack/README.md), with [Game Icons](kenney/game-icons/README.md) and [UI Audio](audio/ui/SOURCES.md). Fantasy UI Borders are not used. The ten relic illustrations and wish background are generated pixel art; generation prompts and reference limitations are in [pixel/SOURCES.md](pixel/SOURCES.md). These generated illustrations are not Kenney assets.

### Forest jungle density (2026-11-09)
Added eleven unchanged Kenney Nature Kit 2.1 GLBs from the original archive (https://kenney.nl/assets/nature-kit, CC0, existing License.txt identical): `tree_fat`, `tree_default_dark`, `tree_oak_dark`, `tree_tall_dark`, `tree_detailed_dark`, `plant_flatTall`, `plant_flatShort`, `plant_bushDetailed`, `mushroom_tanGroup`, `stump_roundDetailed`, `log` (123,104 bytes total, embedded materials). Rear forest rows use the dark tree variants for depth, verges gain low ferns, and a fifth seeded "fallen-log glade" landmark composition was added in `src/scenery.ts`.

### Temple → snow mountain (2026-11-09)
The third region (id `temple`, kept for save/audio compatibility) is now 雪山之巅. Scenery uses unchanged Kenney Platformer Kit 4.1 snow blocks/pines/flag/crate and the new Kenney Tower Defense Kit 2.1 snow tiles, ice crystals, rocks and wooden lodge (CC0, see `kenney/tower-defense-kit/`). The pillar obstacle is now `snow-detail-crystal-large` (冰晶); its guide image is the unchanged Tower Defense Kit preview. Greek temple / column assets remain in use for the heaven region only; `floor_tile_large*`, `urn-square`, `stone-wall-damaged`, `tree_palm`, `cliff_blockCave_rock`, `grass_large` are no longer loaded.

### Prototype Kit digits & locator (2026-11-09)
Kenney Prototype Kit 1.0 (https://kenney.nl/assets/prototype-kit, CC0) in `kenney/prototype-kit/`: unchanged `number-0..9`, `indicator-round-c`, `indicator-special-arrow` GLBs plus the original colormap. Used for the 3D "+points" pickup pop, the HUD score tally, and the player locator ring/arrow (replacing the old 2D pop text, KenPixel score text and particle footprint ring).

## 云端天堂替换（2026-11-09）

使用 Keith at Fertile Soil Productions 的 [Modular Temple Pack](https://fertile-soil-productions.itch.io/temple-modular-collection)，免费、CC0。原包 OBJ/MTL 转换成穹顶亭、拱廊和露台三组 GLB，保留作者的砂岩分色、青绿色穹顶和旗饰，以及原始模块比例。可编辑源文件子集、许可与转换说明见 [素材目录](fertile-soil/modular-temple/README.md)。

天堂不再加载先前的 Greek Temple 或 Mini Arena 模型，也移除了金色石门、悬浮星星和宝石装饰。上方早期场景记录中的天堂配色/混搭描述已由本节取代。

## 宝箱更新（2026-11-09）

宝箱替换为 Kenney Mini Dungeon 的原始模型（CC0），箱盖、箱身、横向金属包边和锁扣均来自该模型。GLB 镜像来源与校验值见 [mini-dungeon/README.md](kenney/mini-dungeon/README.md)。

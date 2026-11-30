# 抽卡演出素材来源

用户指定参考并复用 https://github.com/Mantan21/Genshin-Impact-Wish-Simulator 。

- `wish-single-3.mp4` ← `static/videos/3star-single.mp4`
- `wish-single-4.mp4` ← `static/videos/4star-single.mp4`
- `wish-single-5.mp4` ← `static/videos/5star-single.mp4`
- `wish-ten-4.mp4` ← `static/videos/4star-multi.mp4`
- `wish-ten-5.mp4` ← `static/videos/5star-multi.mp4`
- `wish-background.webp` ← `src/images/background/wish-background.webp`

下载日期：2026-11-03。演出选择方式参考 `_meteor.svelte`：按本次最高星级及单抽/十连选择视频。
仓库 MIT 许可原文保存在 `Simulator-LICENSE.txt`。原神游戏画面与音效归 HoYoverse 及原权利人所有；仓库的软件许可不代表第三方游戏素材的权利转让。
本作使用自己的角色、圣遗物和概率，不采用该模拟器的保底算法。

## 祈愿界面（2026-11-04）

布局参考该仓库的 `src/routes/_wish/_header.svelte`、`_footer.svelte` 与
`src/lib/components/MyFund.svelte`：全屏背景、顶部资源胶囊、底部双行消耗按钮。
余额、抽卡费用和概率均使用 TapirGame 自身存档与规则。

`fox.png`、`bunny.png`、`panda.png`、`pig.png` 为本仓库 Kenney Cube Pets
模型（CC0）的 640×640 透明背景 Babylon 渲染图；使用本作 `Pet` 的待机姿态，
相机位置 `(0, 1.65, -4.2)`，目标 `(0, 0.8, 0)`，视角 `0.60`。

### 直接复用的界面素材

以下素材从同一模拟器仓库原样保存到 `ui/`：

- `button.webp`、`primogem.webp`、`brand.png`、`resultcard-bg.webp`：来自 `src/images/utility/`。
- `banner-anemo.webp` ← `src/images/banner/blank/character-anemo.webp`。
- `optimized_zh_web.woff2` ← `static/fonts/optimized_zh_web.woff2`。
- `star.svg` 和 `close.svg`：从 `static/fonts/genshin-icon.svg` 提取同名 glyph 路径，保留原路径，仅设置显示颜色与字体坐标变换。
- `mora.webp`：原神摩拉素材，来源说明 https://genshinimpact.th.gl/db/inventory/item_202 ，原文件 https://cdn.th.gl/genshin-impact/icons/db/item_202.webp 。2026-11-04 下载。

共用资源入口是 `src/ui-assets.ts`；原石与摩拉图标在祈愿、商店和结算中共用；模拟器的按钮、字体和界面素材仅用于祈愿。其他菜单继续使用 Kenney Kit。
以上原神素材的权利归 HoYoverse / COGNOSPHERE；模拟器代码的 MIT 许可见同目录 `Simulator-LICENSE.txt`。

### 字体补字与揭晓效果（2026-11-04）

- 模拟器的 `optimized_zh_web.woff2` 只有 1577 个字符，缺少本作的「涯、耳、国、宝」等字。保留原文件，并用相同 `SDK_SC_Web Heavy` 字体生成 `ui/genshin-extra.woff2`（326 个字符，约 46 KB），作为祈愿专用的第二字体；已比对「祈」的轮廓坐标与模拟器字形一致。
- 补字源文件：https://github.com/student-jia/dsh-plugin-genshin-paimon-theme/blob/main/assets/fonts/zh-cn.ttf 。该镜像中的原神字体仍归原权利人所有，不套用镜像代码许可证。
- 生成方式：安装 `fonttools` 和 `brotli` 后运行 `python3 scripts/subset-wish-font.py /path/to/zh-cn.ttf`。脚本只保留本作源码中原字库未覆盖的中文，以及用于预加载的 ASCII 字符。
- `ui/splash-background.webp`：模拟器 `src/images/background/splash-background.webp` 原文件。
- `ui/3star-bg.webp`、`ui/4star-bg.webp`、`ui/5star-bg.webp`：模拟器 `src/images/utility/` 的同名原文件。
- `reveal-3star.ogg`、`reveal-4star.ogg`、`reveal-5star.ogg`、`result-list.ogg`：模拟器 `static/sfx/` 的同名原文件。
- 揭晓顺序参照模拟器 `src/routes/_wish/wish-result/WishResult.svelte`、`_splash-art.svelte`、`ResultList.svelte`：视频后逐件剪影揭晓，再进入结果列表；本作使用 Babylon GUI 实现，并为减少动态效果设置提供无缩放、无闪光的淡入版本。

### 祈愿背景音乐（2026-11-04）

`wish-backsound.ogg` 原样复用模拟器 `static/sfx/wish-backsound.ogg`。模拟器在 `src/lib/helpers/audio/audio.js` 中将其作为循环的 `wishBacksound` 使用。参照模拟器 `src/routes/+page.svelte` 的 `pageActive` / `onWish` 判断，本作仅在祈愿主页播放；详情、视频、逐件揭晓和结果列表暂停，以保留原动画音效；离开、静音或窗口失焦时暂停，菜单原有歌曲保持自己的播放进度。

布局依据：`src/routes/_wish/_banner-item.svelte` 的居中限宽横幅、`banner-card/_frame-standard.svelte` 的人物旁白字描边与阴影、`_footer.svelte` 的 355:88 抽卡按钮，以及 `src/lib/components/ButtonGeneral.svelte` 的素色圆角导航按钮。角色保留本作模型，按构图单独定位名字，不再使用底部整排小字名牌。

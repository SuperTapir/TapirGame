# 《火影忍者》手游技能图标来源

核验日期：2026-11-05。对应腾讯魔方《火影忍者》手游，来源为腾讯官网忍者资料站的公开数据及其明确引用的 PNG。图标映射用于 TapirGame 的改编技能，不代表原手游中的六种效果与本项目一致。

## 六个图标的对应关系

| TapirGame 角色 / 名称 | 手游忍者与实际技能 | 官方数据字段 | 官方原始图标 |
| --- | --- | --- | --- |
| 本地猫 / 螺旋丸 | 漩涡鸣人，一技能「螺旋丸」 | `90001.json → jnzs.yjn.yjn1jnicon` | [螺旋丸 PNG](https://ninja.hyrz.qq.com/hyrz/prod/ninja/90001/jn11.png?t=1787729477) |
| 汪汪猫 / 百豪之术 | 春野樱「百豪」，借用其实际奥义「金豪拳·百豪」图标作为同角色、同术系的视觉对应 | `90230.json → jnzs.ay.ay1jnicon` | [金豪拳·百豪 PNG](https://ninja.hyrz.qq.com/hyrz/prod/ninja/90230/jn31.png?t=1787729505) |
| 心眼猫 / 伊邪那岐 | 志村团藏，奥义「伊邪那岐」 | `90063.json → jnzs.ay.ay1jnicon` | [伊邪那岐 PNG](https://ninja.hyrz.qq.com/hyrz/prod/ninja/90063/jn31.png?t=1787729502) |
| 长耳猫 / 万象天引 | 佩恩「天道」，一技能「万象天引」 | `90055.json → jnzs.yjn.yjn1jnicon` | [万象天引 PNG](https://ninja.hyrz.qq.com/hyrz/prod/ninja/90055/jn11.png?t=1787729494) |
| 国宝猫 / 须佐能乎 | 宇智波佐助「须佐能乎」，一技能「须佐能乎」 | `90097.json → jnzs.yjn.yjn1jnicon` | [须佐能乎 PNG](https://ninja.hyrz.qq.com/hyrz/prod/ninja/90097/jn11.png?t=1787729515) |
| 福气猫 / 超神罗天征 | 佩恩「天道·百战」，奥义「超神罗天征」 | 时装 `920551.json → jnzs.ay.ay1jnicon` | [超神罗天征 PNG](https://ninja.hyrz.qq.com/hyrz/prod/shizhuang/920551/jn31.png?t=1784276316) |

全部图标 URL 直接取自官网 JSON，没有通过文件名猜测。PNG 版本查询参数保留原值，用于记录本次核验的来源。

## 官方证据链

- [新版忍者资料站](https://hyrz.qq.com/cp/a20260622ninja/index.html)。
- [官方忍者列表数据](https://hyrz.qq.com/act/a20240723fashion/ninja-data/prod/ninja_list.json)。
- [漩涡鸣人官方数据](https://hyrz.qq.com/act/a20240723fashion/ninja-data/prod/90001.json)：`yjn1mc` 为「螺旋丸」。
- [春野樱「百豪」官方数据](https://hyrz.qq.com/act/a20240723fashion/ninja-data/prod/90230.json)：`tsjz1ztm` 为「百豪状态」，其描述说明樱花跃命中后觉醒，百豪状态攻击敌人可恢复生命。官方奥义名称是「金豪拳·百豪」，并不是名为「百豪之术」的立即回血奥义。本项目选用其实际奥义图标表达同角色、同术系的改编技能，不将该图标标注为原手游的回血技能图标。`tsjz1jnicon` 虽指向 [jn41.png](https://ninja.hyrz.qq.com/hyrz/prod/ninja/90230/jn41.png?t=1787729505)，但视觉检查确认这是通用「特殊机制」文字占位图，因此排除。
- [志村团藏官方数据](https://hyrz.qq.com/act/a20240723fashion/ninja-data/prod/90063.json)：`ay1mc` 为「伊邪那岐」，开启后奥义转换为里四象封印术；这里选的是初始伊邪那岐图标，不是漂泊团藏的秘卷图标。
- [佩恩「天道」官方数据](https://hyrz.qq.com/act/a20240723fashion/ninja-data/prod/90055.json)：`yjn1mc` 为「万象天引」。
- [宇智波佐助「须佐能乎」官方数据](https://hyrz.qq.com/act/a20240723fashion/ninja-data/prod/90097.json)：一技能开启骨架保护自身，提供霸体和减伤；图标对应此技能。原手游的奥义另名「须佐能乎·贯」，其图标是 `jn31.png`。TapirGame 的短时全伤害免疫是本项目改编。
- [佩恩「天道·百战」官方时装数据](https://hyrz.qq.com/act/a20240723fashion/fashion-data/prod/920551.json)：`ay1mc` 为「超神罗天征」。

旧资料站也可交叉核验上述忍者，例如 [百豪樱](https://hyrz.qq.com/cp/a20230308ren/page.shtml?rzwyID=90230)、[团藏](https://hyrz.qq.com/cp/a20230308ren/page.shtml?rzwyID=90063)、[须佐佐助](https://hyrz.qq.com/cp/a20230308ren/page.shtml?rzwyID=90097)。其数据使用 `game.gtimg.cn/images/hyrz/act/a20221108gjx/ninja/` 路径；本次采用新版 `ninja.hyrz.qq.com/hyrz/prod/` 图源。

## 可访问性核验

本次通过 HTTPS 读取公开官方 JSON。2026-11-05 对以下原图执行 HEAD 均返回 `200 OK`、`Content-Type: image/png`：

- 百豪状态：16,062 字节。
- 伊邪那岐：20,371 字节。
- 须佐能乎：19,859 字节。
- 百豪樱奥义（最终采用）：15,192 字节。

浏览搜索工具无法直接呈现部分官方站点图片，命令行 HTTPS 访问成功。实施阶段逐张视觉检查后，排除了百豪樱的通用「特殊机制」占位图；最终六张均为实际技能图标。网页可访问不等于资产采用开放许可；本文记录来源，不宣称其为 Kenney/CC0 素材。

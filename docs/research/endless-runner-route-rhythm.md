# 跑酷路线与障碍节奏研究

核验日期：2026-10-31。面向 TapirGame 的鱼干、江西小炒与地面障碍生成。

## 已核实的一手信息

- **神庙逃亡**：Imangi 官方说明将转向、跳跃和滑行躲障碍，与收集金币并列为核心操作。这能支持“收集和躲避同时存在”的玩法借鉴，不能据此推断内部随机算法。[Imangi：Temple Run](https://imangistudios.com/thegames/temple-run/)
- **地铁跑酷原版**：SYBO 官方操作文档列出左右移动、跳跃、翻滚，以及下滑取消跳跃；金币则沿跑程出现。它提供多个动作选择，奖励路径并不消除玩家的躲避责任。[SYBO：Basics](https://sybo.helpshift.com/hc/en/5-subway-surfers/faq/205-basics/)、[SYBO：Coins](https://sybo.helpshift.com/hc/en/5-subway-surfers/faq/147-coins/)
- **原版的工程平衡**：Unity 对 SYBO 技术总监 Murari Vasudevan 的案例访谈明确提到，难度一起受关卡生成、障碍碰撞体大小和输入识别速度影响；团队用熟练玩家反馈持续调整操作。生成正确仍需真实运动与碰撞验证。[Unity / SYBO：How partnership helped Subway Surfers hit 3B](https://unity.com/resources/subway-surfers)
- **续作 Subway Surfers City 的关卡组织**：2026-03-24 的 Unity / SYBO 案例公开了分段程序生成：设计师独立组合短段，每段有分层元素与变化规则，并可单独预览障碍运动、交互和碰撞。这是续作的公开做法，不能直接归为原版或神庙逃亡的内部算法。[Unity / SYBO：Scaling Subway Surfers City for performance and speed](https://unity.com/resources/sybo-subway-surfers-city)

以上资料没有公开两款原作的完整生成源码、障碍概率、保底路线算法或精确反应时间；本次不声称复现其专有算法，也没有证据表明它们会在金币中混入“假金币”。

## 本项目采用的设计推论

以下是结合公开机制与本次需求提出的规则，不是对参考游戏内部实现的断言：

1. **先安排一段可玩的动作，再随机变化。** 同组鱼干、上方小炒、地面障碍共享约束；相邻组也要留出转移时间。借鉴的是 City 已公开的段落组织方式，而非移植其实现。
2. **顶部障碍优先用江西小炒表达。** 地面障碍主要要求换道，上方小炒主要要求降低身体；两者不要在同一鱼干路径上同时封死出口。TapirGame 的身体接地，抬高不能当作跳过地面障碍，必须按本项目碰撞模型验算。
3. **鱼干中偶尔混入小炒，但动作必须有解。** 这是用户要求的本项目机制；小炒前后留可降身或换道的时间，避免只在密集鱼干间隙塞一个危险物，导致玩家识别了也来不及躲。
4. **提高选择压力，同时保留恢复节拍。** 用控高、换道和低频诱饵交替，而不是不断叠加独立随机障碍。以多种种子、全速度范围、实际键盘速度与碰撞模拟验证；短时不死或单纯数量上限不能证明整段可玩。

具体数值以实现和验证记录为准；上述公开资料不提供可直接照搬到 TapirGame 的概率或间隔。

# Personal Ticket Hub · Branch 语义修正（v2）

> 状态：Design iteration，修正 2026-08-24 五方案稿中的 branch 语义
> 日期：2026-08-25
> 交互稿：[`personal-ticket-branch-semantics.html`](./demos/personal-ticket-branch-semantics.html)
> 上一轮：[`GOAL_UI_VARIANTS.zh-CN.md`](./GOAL_UI_VARIANTS.zh-CN.md)

## 1. Owner 的修正

上一轮五方案把 branch 画成了「蓝色 = Owner 责任流、绿色 = Agent 并行工作」的责任泳道。Owner 明确指出这不精确：

> branch 不表示优先级或谁在干活；branch 表示 **Ticket 之间的关系**——一个 Ticket 可以分支出 sub-tickets。

因此本轮把 branch 几何重新定义为 **Ticket 关系图**，把「谁负责 / 谁在执行」降级为节点上的徽章，不再占用几何。

## 2. Branch 语义（精确定义）

一条 branch 只能表示下面三种关系之一，三种边永远视觉可区分：

| 边 | 含义 | 权威来源 | 视觉 |
|---|---|---|---|
| **分支边（fork）** | 一个 Ticket 分解出一个 sub-ticket；sub-ticket 可以继续分支 | Personal Hub 数据（新增关系，见 §4） | 从父节点曲线分出的实线支线 |
| **合并边（merge-back）** | sub-ticket 完成，交付汇回父 Ticket | 由 sub-ticket 的 `state` 推导，不单独存储 | 支线末端曲线汇回父线，端点实心 |
| **依赖边（depends_on）** | VibeHub Ticket 的真实依赖 | 目标仓库 `.vibehub/tickets/` 的 `relations` | 直线箭头，与分支曲线明确不同 |

仍然保留上一轮已确定的：**Goal lens 是虚线**，只表示 Personal Hub 的聚合视角，不伪造任何执行关系。

推论：

1. **几何 = 关系，颜色 = 状态，徽章 = 人/Agent。** 节点颜色表达 inbox / draft / ready / running / needs-you / done；You、Codex、Claude 是节点上的小徽章，可以随时换人而不改变图形。
2. **分支 ≠ 依赖。** 分支表示「这件事是从那件事里拆出来的」；依赖表示「那件事没完成这件事不能开始」。两者可以同时存在，也可以都不存在。Personal Hub 永远不把分支关系写成 VibeHub 的 `depends_on`，也不反向推断。
3. **合并是状态，不是操作。** sub-ticket 到达 done/archived 时，渲染层把它画成汇回父线；数据里没有第二条「merge 边」。
4. **深度有限。** 分支可以嵌套（sub-ticket 再分支），但 UI 按两层优化；更深层级折叠进父节点计数，点开才展开。

## 3. 一屏要回答的问题（继承并修正）

- 这个 Goal 下的工作是怎么**拆**开的（分支结构）；
- 哪些拆出去的工作已经**汇回**（合并端点）；
- 哪些 Ticket 被真实依赖**卡住**（depends_on 直线 + BLOCKED 状态）；
- 每个节点现在谁持有下一步（徽章 + needs-you 状态），而不是靠颜色泳道猜。

## 4. 数据契约影响（需要一次显式修订）

已接受的 `personal-ticket.schema.json`（v1）**没有任何 Ticket 间关系字段**——这是分支语义目前无法落库的唯一缺口。建议的最小扩展：

```yaml
relations:
  - type: sub_ticket_of          # 本轮唯一新增的关系类型
    target_personal_ticket_id: <immutable-id>
    rationale: <为什么拆出来>     # 可选
```

约束：

- 只允许指向同一 data root 里存在的 Personal Ticket；禁止成环；
- `sub_ticket_of` 是唯一存储的关系；merge-back 由状态推导；
- 不新增 `parent` 字段进 VibeHub Ticket v2 —— VibeHub 侧维持扁平 `depends_on` 图不变。

注意：v1 contracts/fixtures 已绑定在成功关闭的 `ticket-personal-hub-contract-and-fixtures` 的证据链上。这个扩展应作为一次显式 schema 修订（新 fixtures + 迁移说明）进入 `ticket-personal-hub-local-web` 的 REFINE 或一张独立的小 Ticket，而不是静默改已接受的文件。

## 5. 对五方案的影响

A–E 比较的是**布局**（rail / 层级 / 聚焦 / 队列 / 时间带），branch 语义修正对五个方案同样生效：原稿里所有「蓝主干 = You、绿支线 = Agent」的图例作废，改用本文档 §2。布局选择继续悬置，等 Owner 在修正后的语义下重新看过再定；首选建议维持 A · Linear Branch Rail 不变。

## 6. 本轮交互稿范围

[`personal-ticket-branch-semantics.html`](./demos/personal-ticket-branch-semantics.html) 只演示一个 Goal 的关系图：两层分支、一个已合并的 sub-ticket、一条真实 depends_on、一个 running 徽章和一个 needs-you 节点，以及点选节点后 inspector 里的关系清单。它不读真实数据，不修改 Personal Hub 或 VibeHub 文件；选定布局方向后，这套边语义迁移进主 Demo 与统一 read model。

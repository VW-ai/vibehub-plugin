# Personal Ticket Hub · Branch 语义修正（v2）

> 状态：Design iteration，修正 2026-08-24 五方案稿中的 branch 语义
> 日期：2026-08-25
> 交互稿：[`personal-ticket-branch-semantics.html`](./demos/personal-ticket-branch-semantics.html)
> 上一轮：[`GOAL_UI_VARIANTS.zh-CN.md`](./GOAL_UI_VARIANTS.zh-CN.md)

## 1. Owner 的修正

上一轮五方案把 branch 画成了「蓝色 = Owner 责任流、绿色 = Agent 并行工作」的责任泳道。Owner 明确指出这不精确：

> branch 不表示优先级或谁在干活；branch 表示 **Ticket 之间的关系**——一个 Ticket 可以分支出 tasks。

随后 Owner 给出第二条修正，确立整个信息结构是**两层自相似的关系图**：

> Goals are goals，Goal 之间有关系；Goal 里面是 Tickets，Ticket 之间也有关系。

因此本轮把 branch 几何重新定义为**关系图语法**，同一套语法用在两个高度：Goal 层是 Goal 关系图，进入一个 Goal 之后是它的 Ticket 关系图。「谁负责 / 谁在执行」降级为节点上的徽章，不再占用几何。五方案里把 Goal 当成文件夹、列表或时间带容器的画法一并作废。

第三条修正（2026-08-25，选定 A+D 之后）定版了名词与包含边界：

> Tickets should be **within** goals；change the wording — it should be **ticket and tasks**.

即三个名词、两个边界：**Goal 包含 Ticket**（Ticket 必须渲染在 Goal 体内，视觉上和 Goal 森林明确分开，不做平级兄弟行）；**Ticket 拆出 Task**（Ticket 的分解产物叫 Task，不再叫 sub-ticket，存储关系为 `task_of`）。Task 可以继续拆 sub-task，深度规则不变。

第四条修正（2026-08-25，最终名词定版）：

> There are only **2 types of tickets**: goal tickets and task tickets. There is also a bigger category: **Project**. Project → n × goal tickets → n × task tickets.

定版结构：**Project（更大范畴，非 ticket）→ n × goal tickets → n × task tickets**。

第五条修正（2026-08-25，读完全部真实登记簿后）：

> 真实 94 条记录几乎全是 task；goal 形态的只有三四个，而且**没有一个是事先创建的**——都是任务长出 sub-tickets 后自然变成的计划（如长期综合票的 A/B/C 子票栈）。所以 **goal 不是必填的层，而是 ticket 的晋升态**。

即最终模型（B · emergent goals）：**只有一种 ticket 记录**；层级为 **Project → Category → tickets**（可嵌套）。捕获永远直接落进 category，不需要 goal；当一张 ticket 长出结构或值得一句 outcome 时，**晋升**为 goal ★（`type: goal`，获得品红标识、rollup、体内展开与 goal 详情页）。ticket id 晋升后不变（真实登记簿的综合票保留原 id 长成计划，正是此路径）。project 的存在意义写在 project 记录上，不再伪装成顶层 goal。本文其余各节的「goal ticket」读作「晋升为 goal 的 ticket」。只有两种 ticket 类型；goal ticket 是方向与聚合，task ticket 是可执行工作（可继续拆 sub-task，`task_of` 不变；goal ticket 之间仍可 `sub_goal_of` 分支/汇回）。契约上这**更简单了**：`personal-project` schema 已被接受、`personal_ticket` 已有 `project_refs`——所以只需给 `personal_ticket` 加一个 `type: goal | task` 字段，替代此前"新建 personal_goal 记录"的草案；本文其余各节的「Goal」读作 goal ticket，「Ticket/Task」读作 task ticket。

## 2. Branch 语义（精确定义）

一条 branch 只能表示下面三种关系之一，三种边永远视觉可区分：

| 边 | 含义 | 权威来源 | 视觉 |
|---|---|---|---|
| **分支边（fork）** | 一个 Ticket 分解出一个 task；task 可以继续分支 | Personal Hub 数据（新增关系，见 §4） | 从父节点曲线分出的实线支线 |
| **合并边（merge-back）** | task 完成，交付汇回父 Ticket | 由 task 的 `state` 推导，不单独存储 | 支线末端曲线汇回父线，端点实心 |
| **依赖边（depends_on）** | VibeHub Ticket 的真实依赖 | 目标仓库 `.vibehub/tickets/` 的 `relations` | 直线箭头，与分支曲线明确不同 |

仍然保留上一轮已确定的：**Goal lens 是虚线**，只表示 Personal Hub 的聚合视角，不伪造任何执行关系。

推论：

1. **几何 = 关系，颜色 = 状态，徽章 = 人/Agent。** 节点颜色表达 inbox / draft / ready / running / needs-you / done；You、Codex、Claude 是节点上的小徽章，可以随时换人而不改变图形。
2. **分支 ≠ 依赖。** 分支表示「这件事是从那件事里拆出来的」；依赖表示「那件事没完成这件事不能开始」。两者可以同时存在，也可以都不存在。Personal Hub 永远不把分支关系写成 VibeHub 的 `depends_on`，也不反向推断。
3. **合并是状态，不是操作。** task 到达 done/archived 时，渲染层把它画成汇回父线；数据里没有第二条「merge 边」。
4. **深度有限。** 分支可以嵌套（task 再分支），但 UI 按两层优化；更深层级折叠进父节点计数，点开才展开。

## 2b. 两个高度，同一套语法

| 高度 | 节点 | 分支边（fork） | 合并边（merge-back） | 进入 |
|---|---|---|---|---|
| **Goal 层** | Goal | 一个 Goal 分出 sub-goal（`sub_goal_of`） | sub-goal 完成后汇回父 Goal | 点开一个 Goal ⇒ 切换到它的 Ticket 层 |
| **Ticket 层** | Ticket | 一个 Ticket 拆出 task（`task_of`） | task 完成后汇回父 Ticket | Inspector 展开 Evidence / Run 详情 |

规则：

1. **包含不是边。**「Goal 里面是 Tickets」通过**进入 Goal**表达：rail 布局在 Goal 行下方展开一个虚线容器（Goal 体），Ticket 与 Task 只出现在体内；画布布局换层进入。两种形式都不把 Goal→Ticket 画成分支边；Goal lens 虚线就是这个容器边界。
2. **没有父 Goal 的 Goal 是独立树干**，Goal 层是森林，不强造一个全局根。
3. **Goal 节点携带它内部 Ticket 图的状态摘要**（N tickets · running · needs-you），让 Goal 层一屏回答「哪个 Goal 卡住」而不必逐个进入。
4. **Goal 层的依赖边本轮不发明。**Ticket 层的 `depends_on` 来自 VibeHub 仓库事实；Goal 之间是否需要个人层面的「先后」关系，留给 Owner 决定（见 §4 开放问题）。

## 3. 一屏要回答的问题（继承并修正）

- 这个 Goal 下的工作是怎么**拆**开的（分支结构）；
- 哪些拆出去的工作已经**汇回**（合并端点）；
- 哪些 Ticket 被真实依赖**卡住**（depends_on 直线 + BLOCKED 状态）；
- 每个节点现在谁持有下一步（徽章 + needs-you 状态），而不是靠颜色泳道猜。

## 4. 数据契约影响（需要一次显式修订）

已接受的合同里有两个缺口：`personal-ticket.schema.json`（v1）**没有任何 Ticket 间关系字段**；而 **Goal 根本不在已接受的合同里**（目前只有 project / ticket / config / store 四个 schema——Goal 至今只是设计概念）。建议的最小扩展：

```yaml
relations:
  - type: task_of          # 本轮唯一新增的关系类型
    target_personal_ticket_id: <immutable-id>
    rationale: <为什么拆出来>     # 可选
```

约束：

- 只允许指向同一 data root 里存在的 Personal Ticket；禁止成环；
- `task_of` 是唯一存储的关系；merge-back 由状态推导；
- 不新增 `parent` 字段进 VibeHub Ticket v2 —— VibeHub 侧维持扁平 `depends_on` 图不变。

Goal 需要一份新的记录草案（本轮只定关系形状，字段细节等布局选定后再收敛）：

```yaml
kind: personal_goal
personal_goal_id: <immutable-id>
title: ...
state: active | done | archived        # 草案；Goal 生命周期是开放问题
relations:
  - type: sub_goal_of                  # Goal 层唯一的存储关系，与 Ticket 层同构
    target_personal_goal_id: <immutable-id>
ticket_refs:                            # 包含关系，不是边；进入 Goal 时换层展开
  - <personal-ticket-id>
```

开放问题（需要 Owner 决定）：

1. Goal 的生命周期状态集（是否与 Ticket 的 inbox/draft/ready/archived 对齐）；
2. Goal 层要不要个人层面的先后/依赖边，还是分支 + 汇回已经足够；
3. 一个 Ticket 能否同时属于两个 Goal（`ticket_refs` 是否允许重叠）。

注意：v1 contracts/fixtures 已绑定在成功关闭的 `ticket-personal-hub-contract-and-fixtures` 的证据链上。这些扩展应作为一次显式 schema 修订（新 fixtures + 迁移说明）进入 `ticket-personal-hub-local-web` 的 REFINE 或一张独立的小 Ticket，而不是静默改已接受的文件。

## 5. 对五方案的影响

A–E 比较的是**布局**（rail / 层级 / 聚焦 / 队列 / 时间带），branch 语义修正对五个方案同样生效：原稿里所有「蓝主干 = You、绿支线 = Agent」的图例作废，改用本文档 §2。布局选择继续悬置，等 Owner 在修正后的语义下重新看过再定；首选建议维持 A · Linear Branch Rail 不变。

## 6. 本轮交互稿范围

[`personal-ticket-branch-semantics.html`](./demos/personal-ticket-branch-semantics.html) 演示两个高度：**Goal 层**是一小片 Goal 森林（含 sub-goal 分支、一个已汇回的 sub-goal、每个 Goal 的 Ticket 状态摘要），点开 Goal G-04 换层进入**Ticket 层**（嵌套分支、一个已合并的 task、一条真实 depends_on、running 徽章和 needs-you 节点），两层共用同一套边语法与图例，inspector 展示所选节点的关系清单。它不读真实数据，不修改 Personal Hub 或 VibeHub 文件；选定布局方向后，这套边语义迁移进主 Demo 与统一 read model。

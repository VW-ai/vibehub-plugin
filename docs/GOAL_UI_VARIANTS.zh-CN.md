# Personal Ticket Hub · Goal UI 五方案

> 状态：**已选定 · A + D 融合**（2026-08-25，Owner：「D is good, combine it with A」）——A · Linear Branch Rail 是默认外观，D · Command Branch Queue 融入为键盘优先交互 + 紧凑密度模式，两种密度渲染同一份 read model。融合稿：[`personal-ticket-goal-rail.html`](./demos/personal-ticket-goal-rail.html)（现已合并详情页，见 §6）。B / C / E 落选归档；C 的聚焦画布可日后作为 inspector 的放大态参考。
> 日期：2026-08-24 初稿 · 2026-08-25 v2 重切 · 2026-08-25 选定
> 对比页：[`personal-ticket-goal-directions.html`](./demos/personal-ticket-goal-directions.html)（v2：五个方案全部改画两层关系图，右侧各附「语义映射」表，说明该布局如何画分支 / 汇回 / depends_on / 换层）
>
> **2026-08-25 语义修正 ×2：**① 本文 §3 第 2、3 条的「蓝色 = Owner、绿色 = Agent」泳道图例已被 Owner 否决并作废——branch 只表示对象之间的关系（一个 Ticket 可以分支出 tasks），谁在执行改为节点徽章。② 信息结构是两层自相似关系图：Goal 之间有关系（sub-goal 分支/汇回），Goal 里面是 Tickets，Ticket 之间也有关系；把 Goal 当文件夹、列表或时间带容器的画法一并作废。精确定义与两层交互稿见 [`GOAL_BRANCH_SEMANTICS.zh-CN.md`](./GOAL_BRANCH_SEMANTICS.zh-CN.md)。A–E 布局比较需在两个高度都成立后再选定。

## 1. 设计目标

Goals 不能只是 Ticket 的文件夹或筛选器。它需要像 Tickets 一样成为可操作的工作视图，让用户在一屏内回答：

- 当前有哪些 Goal 正在推进；
- 每个 Goal 下有哪些 Ticket；
- 哪些 Ticket 由自己负责，哪些正在由 Agent implement；
- 哪个 Goal 卡住、接下来需要谁处理；
- 哪些 Ticket 来自 Personal Hub，哪些只是 VibeHub 的只读 projection。

本轮参考 Jira 的层级、状态和完成度表达，以及 Linear 的紧凑密度、快速切换和弱装饰风格，但继续使用 Personal Ticket Hub 已确定的 branch 语义。

## 2. 五个方向

| 方案 | 核心模型 | 优点 | 风险 | 最适合 |
|---|---|---|---|---|
| A · Linear Branch Rail | Goal 列表与 Ticket branch 合并成紧凑纵向 rail | 扫描最快；与现有 Tickets 视觉最一致；迁移成本低 | 大型 Goal 的多层级表达有限 | 默认 Dashboard、日常高频使用 |
| B · Jira Goal Hierarchy | Goal → milestone / epic → Ticket 的可展开层级 | 层级和完成度最明确；适合复杂项目 | 密度偏高；容易重新变成传统项目管理器 | 有多层里程碑的长期 Goal |
| C · Focus Goal | 一次聚焦一个 Goal，Ticket branch 成为主画布 | 阅读和决策最安静；上下文最完整 | 跨 Goal 扫描较慢 | 深度 review、planning、复盘 |
| D · Command Branch Queue | 深色、键盘优先的 Goal/Ticket 队列 | Agent power user 切换最快；状态最直接 | 学习成本和视觉强度更高 | 高频多 Agent 调度 |
| E · Roadmap Branch Strips | 每个 Goal 是横向时间带，Ticket 是阶段节点 | 时间和先后关系最直观 | 小 Ticket 多时横向空间压力大 | 有明确时间阶段的 Goal portfolio |

## 3. 共同语义，不随方案变化

1. Goal 与 Ticket 都是可操作对象；Goal 视图不是静态报表。
2. 蓝色主干表示 Owner（You）责任流，绿色 branch 表示 Codex / Claude 等 Agent 的并行工作。
3. branch 表达责任与工作流，不等于 VibeHub `relations: depends_on`。
4. VibeHub 依赖只在成功检测的项目 Graph 中作为 canonical relation 展示。
5. Goal 可以没有 VibeHub；Goal 也可以同时包含 Personal Tickets 与 VibeHub Ticket refs。
6. 每个 Ticket 持续展示 source、owner、state 和 next action，不能只剩图形节点。
7. 需要用户 review、批准或选择的内容仍汇总到 Inbox，而不是只藏在某个 Goal 里。

## 4. 选择标准

建议按以下顺序判断：

0. **语义映射完整**：分支、汇回、depends_on、换层四个语义元素在该布局里都有明确、互不混淆的画法（v2 对比页每个方案右侧的映射表）；
1. **5 秒扫描**：能否快速看到哪个 Goal active、哪个 Ticket 正在 implement、哪里 needs you；
2. **Tickets 一致性**：Goal branch 与现有 Ticket branch 是否像同一套产品语言；
3. **规模适配**：同时有 5–20 个 Goal、每个 3–30 个 Ticket 时是否仍可用；
4. **移动端**：窄屏是否仍保留 Goal、进度和当前责任人；
5. **实现成本**：能否复用现有 Ticket read model、filters、inspector 与 branch renderer。

## 5. 当前建议

首选 **A · Linear Branch Rail**：它最符合“Goals 要像 Tickets 一样”的要求，也能最大程度复用当前 Ticket Dashboard 的 branch renderer、row component 与 inspector。

如果产品确定需要 Goal → milestone → Ticket 的多层组织，再选 **B · Jira Goal Hierarchy**；如果主要用户是同时驱动多个 Agent 的 power user，可以把 **D · Command Branch Queue** 保留为后续可选密度模式，而不是默认主题。

## 6. 当前设计定版（2026-08-25 · 汇总）

经过全部迭代，设计收敛为一套系统，**主 demo 已合并为一个页面**：[`personal-ticket-goal-rail.html`](./demos/personal-ticket-goal-rail.html)（Rail 主视图 + 详情页，同一份 read model）。

### 6.1 信息结构

**Project → n × categories → n × tickets（可嵌套）。** 只有一种 ticket 记录；category 是 project 内分组（对应真实登记簿的 catalog 家族，如 scraping / seo）。**goal 是晋升态而非层级**（B · emergent，2026-08-25 定版）：捕获永远直接进 category；ticket 长出 sub-tasks / 值得一句 outcome 时晋升为 goal ★（获得品红标识、rollup、体内展开、goal 详情页），id 不变。嵌套（`task_of`，晋升者间可 `sub_goal_of`）完成即汇回父线。层级色：project 深绿 `#184d40` · category 青 `#0e7490` · goal 品红 `#b83280` · task 石板 `#55605d`——只落在结构面（ID、面包屑、tag、行底色），**节点颜色永远是状态**。

### 6.2 主视图 · A+D Rail

- 分支字形列画关系（fork / 汇回 / 自轨延续），标题随节点缩进保持等距；
- 两种密度渲染同一 read model：Rail（默认）与 Command（深色 git-log 字符画，`t` 切换）；
- ⚡ Working 视图（`w`）：只留 running + needs-you 分支，祖先做灰色上下文；
- 点 Goal 行展开体内 task tickets（虚线容器）；project / category 行点击折叠子树；
- hover：父/子软高亮，depends_on 对端紫色高亮，行尾浮现状态色快捷动作；
- 键盘：`j/k` 移动 · `⏎` 进入/折叠 · `u` 回森林 · `d` 依赖跳转 · `r` 下一个 needs-you · `o` 打开详情 · `Esc` 返回。

### 6.3 详情页 · V3 分支式（已选定并合并进主 demo）

三方向比稿（V1 纸面 / V2 工作台 / V3 分支，[`personal-ticket-detail-directions.html`](./demos/personal-ticket-detail-directions.html)）中 Owner 选定 **V3 分支式**：详情页与 Rail 说同一种分支语言，Linear/GitHub 风格。每层内容：

| 层 | 详情页内容 |
|---|---|
| **Project** | 这个 project 是什么（desc）+ **连接的 repo 卡**（repo、baseline sha、在途 PR、同步时间）+ categories 从 project 干线分出的分支行（带 rollup 与注意力 chip）+ attention 汇总 gate 行 |
| **Category** | tickets 从 category 干线分支——晋升的 goal ★ 与普通 ticket 并列（普通 ticket 无需 goal 包装）；goal 内可再嵌 sub-goals，proven 者绿色汇回父线 |
| **Goal** | outcome + task tickets 分支行（状态节点、next-gate 副行、**task 内可再嵌 sub-tasks**、done 者汇回）+ NEXT GATE 行 |
| **Task** | 头卡（状态/优先级/交付/owner chips + outcome + 🔒 锁声明）+ **文件分支**：`ticket.md` 是干线起点（由结构化字段生成的起始文档），后续文档（PLAN / FINDINGS / EXPERIMENT…）按时间 fork，点文件切换下方 Markdown 正文 + NEXT GATE 行 |

正文规则不变：**ticket 正文 = Agent 写的自由 Markdown**（优质渲染，不硬编码节名），用户模板做创建骨架。

### 6.4 导航模型

Rail 是家。行上 **双击** 或选中后按 **`o`** 打开该对象的详情页（frame 整体切换）；详情页内面包屑每段可点（逐级跳转），分支行点击下钻，`← 返回 Rail` / `Esc` 回主视图。右侧 inspector 保留为**快速一瞥**（选中即显示），详情页承载完整文档。

### 6.5 对 MCP / schema 的映射

- 文件分支 ⇒ ticket 的 `docs[]`（kind + created + body_md），对应 `hub_doc_add` 与 `hub_get` 的 docs 投影；
- repo 卡 ⇒ project 记录的 repo 关联字段（下一版本与 VibeHub 集成时变为活数据）；
- 嵌套分支 ⇒ `sub_goal_of` / `task_of` 原样渲染，无新增关系。

### 6.6 Demo 清单

| 文件 | 角色 |
|---|---|
| `personal-ticket-goal-rail.html` | **主 demo**：Rail + Working + 双密度 + 详情页（已合并）|
| `personal-ticket-detail-directions.html` | 详情三方向比稿（V3 已选定；V1/V2 存档作字体/面板参考）|
| `personal-ticket-detail.html` | 早期详情稿（Markdown 渲染 + 模板抽屉首次出现；被合并取代，存档）|
| `personal-ticket-branch-semantics.html` | 分支语义定版稿（两高度语法）|
| `personal-ticket-goal-directions.html` | A–E 布局比稿（A+D 已选定）|

## 7. 实施边界

本轮 HTML 是交互设计比较稿，不读真实项目数据，也不会修改 Personal Hub 或 VibeHub 文件。选定方向后再将对应布局迁移到主 Demo，并为 Goal list、Goal detail、Ticket branch、Inbox projection 和 VibeHub source badge 接入同一份 read model。

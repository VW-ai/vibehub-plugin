# Personal Hub · 真实登记簿读后：Ticket / Goal 该显示什么

> 状态：Findings，直接指导 read model 与 inspector 的字段定版
> 日期：2026-08-25
> 来源：Owner 手工维护的私有客户项目 ticket 登记簿（约 94 条工程/产品记录、45 条已交付、10 级状态词表、每票一个锁文件）。**本文件只提炼形状，不含任何私有内容**；私有 ID 前缀、客户名、PR 号一律不进本仓库。
> 相关：[`PERSONAL_HUB_MCP.zh-CN.md`](./PERSONAL_HUB_MCP.zh-CN.md) · [`GOAL_BRANCH_SEMANTICS.zh-CN.md`](./GOAL_BRANCH_SEMANTICS.zh-CN.md)

## 1. 最重要的一课：**Next gate 是第一字段**

登记簿里每一条记录、每一个视图，都围绕一句话组织：**「下一道门是什么」**。活跃队列的每一行都是 `ticket · 状态 · 证据 · next gate`；合并了的票留在队列里，只因为验证 gate 还没过。

→ Hub 的 Ticket 记录应把 `next_gate` 提为一级字段（schema 里已有雏形）；inspector 的「primary action + 一行理由」正是它的渲染；⚡ working 视图按 gate 类型分组比按状态分组更贴近真实用法。

## 2. 状态词表：真实生命周期比 inbox→draft→ready 长得多

真实词表（10 级）：`INTAKE`（发现但未授权）→ `PLANNED` → `GATED`（等依赖/权限/产品决定）→ `OPEN` → `ACTIVE-LOCAL` → `DEVELOPED-LOCAL`（已提交未出 PR）→ `MERGED-VERIFY`（已合并、**结果未验证**）→ `MERGED-PROVEN`（有生产证据）→ `ABSORBED`（并入他票）→ `ARCHIVE`。

实践中还有复合限定词：`DEVELOPED-LOCAL / REVIEW-BLOCKED`、`DRAFT PR / CI GREEN`、`PAUSED`。

→ 设计结论：
1. **「done 不是 done」**：合并 ≠ 完成，`MERGED-VERIFY` 是常驻队列的一等状态。Hub 的 done 应拆成「delivered / proven」两拍，或至少给 done 挂验证 gate；
2. Hub 的捕获层生命周期（inbox/draft/ready/archived）保持简单没问题，但 Ticket 需要一个 **`delivery` 子状态徽章**（none / local / pr-draft / merged-verify / proven / blocked / paused），行内显示为第二颗 chip；
3. `GATED` 与 `INTAKE` 都真实高频：GATED = 等人/等决定（needs-you 家族）；INTAKE = 捕获了但未授权开工——正好就是 hub 的 inbox 语义，验证了捕获默认进 inbox 的选择。

## 3. Ticket 单条要显示什么（真实记录的固定骨架）

真实的单票文件结构惊人地稳定，直接抄为 inspector 的分区顺序：

| 区 | 真实内容 | Hub 对应 |
|---|---|---|
| 头部 | id · title · status · **priority (P0/P1)** · owner · source channel · created/updated | 已有 + **补 priority** |
| Why this exists | 报告原话（verbatim 引用）+ 证据描述 + **隐私说明**（"截图含 PII 不入库，只转录最小证据"） | source_excerpt + redaction note——隐私边界模式被真实实践完全验证 |
| 与他票关系 | "adjacent to X、不被 X 吸收；若查明根因相同则显式 ABSORB" | 关系不止 task_of：需要 `see_also` 与 `absorbed_into` |
| Scope | in scope / out of scope 两个清单 | 新增：scope 两列表（防 Agent 越界的合同） |
| Debug flag | `DEBUG FIRST` + 开工前必须捕获的证据清单 | **前置 gate 清单**，与 acceptance 分开——Agent 动手前先过这关 |
| Acceptance | 编号验收条款（6-7 条常见） | 已有 checklist ✓ |
| Delivery | checkout · branch（命名约定）· parent · commits · PR · tests · review | 新增：**delivery 区块**，inspector 目前完全没有 |
| Next gate | 一句话 | 已有（primary action 行）|

## 4. Goal 层的真实形态：家族目录 + 账本

登记簿没有叫 "Goal" 的东西，但有两个真实聚合层：

1. **家族目录**（按 ID 前缀分 catalog，每族一页）≈ Goal detail：一族的全部票、各自状态与 next gate；
2. **交付账本**（COMPLETED）≈ Goal rollup 的真实口径：「45 developed：13 proven · 29 pending verification · 3 local」——**rollup 按 delivery 状态分桶计数，而不是 done/total 一根进度条**。

→ Goal 视图改进：rollup 显示 `proven / verify-pending / in-flight / gated` 四桶；Goal detail 是"每票一行 + next gate"的表，而不只是图。

## 5. 活跃队列的真实分组 = ⚡ working 视图的正确形状

真实 ACTIVE 视图按**注意力类型**分七组：可恢复的本地工作（带恢复 ref）、在途 PR、已合并待验证、按优先级排序的调查（1..N，每行 = 当前事实 + 下一步）、生产跟进（带指标）、按族的 open 队列、未授权 INTAKE。

→ ⚡ working 不应只有 running/needs-you 两桶；v1 至少三桶：**in-flight（Agent 在跑）· waiting-on-you（含 GATED）· verify（合并待验证）**，组内按 priority 排序。

## 6. Agent 会话 ↔ Ticket 的映射是真实需求

登记簿专门维护「哪个 Agent 任务产出了哪个结论」的映射表，并强调**任务标题是不可信的发现性标签，Git/registry 才是权威**；每张开工票还有一个**锁文件**（owner task、checkout、branch、状态、shipping gate），防止两个任务共用一个 checkout。

→ Hub 对应：
1. activity log 每条记 `agent_session` 引用（MCP 写自动附带）——这正是 THREADS 表的自动化版；
2. **执行锁**进 v2 工具面：`hub_task_state` 开工时登记 checkout/branch 声明，第二个 Agent 碰同一票时得到结构化提示（不是硬锁，是可见性）；
3. 「任务标题不可信、registry 是权威」原则照抄进 MCP server 的工具描述。

## 7. 源头与证据边界

真实通道表：团队 IM、GitHub/PR 元数据、本地私有文档、Git 分支/worktree 状态、Agent 任务转录、应用内反馈、生产只读审计——每条通道都记录「贡献什么证据」与「明确没做什么」（evidence boundary）。

→ `hub_capture` 的 `source_ref` 用 `channel:ref` 形式（如 `im:<thread>`、`pr:<num>`、`doc:<path>`、`agent:<task-id>`、`audit:<date>`）；Ticket 列表的 source 徽章按通道着色；捕获时记录「证据没覆盖什么」可选字段。

## 8. 对现行设计的修改清单（按优先级）

1. **inspector 增补**：priority chip、delivery 区块（branch/PR/tests/review）、scope in/out、debug-first 前置清单、see_also/absorbed_into 关系；
2. **行内**：第二颗 delivery chip（local / PR / verify / proven / blocked）；
3. **⚡ working**：三桶分组 + priority 排序；
4. **Goal rollup**：四桶计数替代单一进度条；
5. **schema 修订包追加**：`priority`、`delivery` 子状态、`scope`、`debug_first[]`、`see_also`/`absorbed_into`、锁/会话声明、`source_ref` 通道约定——与 task_of、personal_goal、activity log 同一批次；
6. **MCP 工具**：`hub_capture` 支持 priority 与通道化 source_ref；`hub_working` 返回三桶结构。

一句话总结：**真实登记簿 = next gate 驱动 + 交付双拍（merged ≠ proven）+ 隐私边界 + Agent 会话映射**。Hub 的骨架方向全部被验证，缺口集中在 delivery 维度、priority、scope/debug-first 合同，以及更诚实的 rollup。

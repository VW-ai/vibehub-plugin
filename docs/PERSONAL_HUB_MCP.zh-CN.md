# Personal Ticket Hub · MCP 工具面规划

> 状态：Plan，等待 Owner review 后立 Ticket 实施
> 日期：2026-08-25
> 背景：Owner 决定开始真实使用 Personal Hub，且**主要交互方是 Agent**（Claude Code、Codex 等），因此需要一个 MCP 工具面让 AI 直接读写 Ticket 系统。
> 相关：[`GOAL_BRANCH_SEMANTICS.zh-CN.md`](./GOAL_BRANCH_SEMANTICS.zh-CN.md)（Goal/Ticket/Task 语义）· [`PERSONAL_TICKET_HUB_SOLUTION.zh-CN.md`](./PERSONAL_TICKET_HUB_SOLUTION.zh-CN.md)（产品边界）· 已关闭的 data-core 与 dual-host capture Tickets（CLI 与捕获事实）

## 1. 定位：MCP 是第三个宿主适配层，不是新权威

已被接受的架构事实（来自成功关闭的 Tickets）：

- **`vh-personal` CLI 是唯一可执行权威**：结构化命令、稳定 exit code、revision+hash 守卫的原子写、进程身份锁与锁修复、schema 校验后的投影输出；
- **双宿主捕获**已经证明：Claude Code 与 Codex 的 Skills 各自包一层薄壳，调用同一个 CLI，读写同一份 canonical 记录，陈旧更新返回 `revision-conflict`（exit 3）；
- **数据边界**：外部 data root + OS config pointer；应用仓库里永远没有个人数据。

MCP 沿用同一形状：**MCP server 只是 CLI 之上的第三个薄适配层**，与两套捕获 Skills 平级。它不引入第二份状态、第二个生命周期或网络服务：

```text
Claude Code ──┐
Codex ────────┼─► MCP server（stdio, local）─► vh-personal CLI ─► data root（canonical YAML）
其他 MCP 宿主 ─┘         │
                         └── 同一份 read model 投影（未来 local-web 复用）
```

约束继承：

- **零依赖**：MCP 协议是 stdio 上的 JSON-RPC；用 Node 手写协议层（initialize / tools/list / tools/call），不引入 SDK 依赖，与仓库 dependency-free 基线一致；
- **本地 stdio only**：不开端口、不做远程、不碰凭证；数据路径完全由现有 config pointer 决定；
- **每次写都走 CLI 的原子写与锁**；MCP 并发调用天然获得 `revision-conflict` 语义，工具输出把冲突原样交给 Agent 重试；
- **投影即输出**：工具返回的是 schema 校验后的投影（与 goal-rail read model 同构），永远不是 data root 里的原始文件转储。

## 2. 工具面（v1 → v3）

命名统一 `hub_` 前缀，snake_case；每个工具有 JSON Schema 的 input/output 契约（进 contracts/，配 fixtures）。**动词即生命周期**：工具不发明 CLI 没有的能力。

名词对齐（2026-08-25 最终定版 · B emergent goals）：**Project → n × categories → n × tickets（可嵌套）**，只有一种 ticket 记录，Project 用已接受的 `personal-project` schema，category 是分组字段。**goal 是晋升态**：`hub_capture` 只落 category（永不要求 goal）；新工具 **`hub_promote`**（即 `hub_update` 置 `type: goal` + outcome）把长出结构的 ticket 晋升为 goal ★；`hub_goals` 变为派生视图（返回各 category 下已晋升的 tickets 及 rollup）；原 `hub_goal_add` / `hub_goal_link` 取消。schema 修订因此更小：`personal_ticket` 加可选 `type: goal`、`category`、`task_of`/`sub_goal_of` 关系与 activity log——不再需要独立 goal 记录。

**Ticket 正文 = Markdown（2026-08-25 定版）**：结构化字段只保留头部（id、type、state、priority、owner、source_ref、relations、next_gate…）；详情正文是 **Agent 写的自由 Markdown**，detail 页做优质渲染 + 从标题自动生成大纲，不硬编码节名。data root 里有**用户可改的模板**（如 `templates/task-ticket.md`）：`hub_capture` / 创建时 Agent 以模板起草正文，之后自由增删节。工具面因此增加：`hub_template`（读模板）与 `hub_update` 的 `body_md` 字段；正文与头部同走 revision 守卫。

### v1 · 读 + 捕获（先让 Agent 用起来，风险最低）

| 工具 | 作用 | 关键输入 | 输出要点 |
|---|---|---|---|
| `hub_capture` | 一句话捕获进 inbox（等价双宿主捕获 Skill） | title, source_ref, excerpt?, goal? | ticket_id + 确认摘要；幂等键防重复捕获 |
| `hub_inbox` | Inbox 队列（需要人/Agent 处理的入口） | limit? | 按进入时间排序的 inbox 投影 |
| `hub_list` | 查询 Tickets | state?, goal?, owner?, query? | 行级投影（id/title/state/owner/goal/任务数） |
| `hub_get` | 单条完整投影 | ticket_id | outcome、acceptance、tasks、relations、source、activity |
| `hub_working` | ⚡ working 视图（running + needs-you） | — | 与 UI quick view 同一推导：活跃分支 + 灰色上下文祖先 |
| `hub_goals` | Goal 森林 + 递归 rollup | — | goals、sub_goal_of、每个 Goal 的 N tickets/running/needs |

### v2 · 生命周期写（Agent 真正推进工作）

| 工具 | 作用 | 守卫 |
|---|---|---|
| `hub_update` | 改 desired_outcome / acceptance / next_gate | 必须携带读到的 revision；冲突返回 revision-conflict |
| `hub_transition` | inbox→draft→ready→archived | 语义合同校验（如 ready 需要 acceptance 非空）；非法转移结构化拒绝 |
| `hub_task_add` | 给 Ticket 拆 Task（写 `task_of`） | 目标必须存在、禁止成环；深度提示但不硬限 |
| `hub_task_state` | Task 状态推进；done ⇒ 渲染层自然汇回 | 同 revision 守卫 |
| `hub_goal_add` / `hub_goal_link` | 建 Goal（`personal_goal`）/ 挂 ticket_refs、sub_goal_of | 依赖 §4 的 schema 修订先落地 |
| `hub_log` | 追加一条 activity（run started、evidence note…） | append-only；这是 inspector activity 区的真实来源 |

### 下一个版本 · VibeHub 集成（本版本明确不做）

Owner 定调：**与 VibeHub 的集成整体归入下一个版本**。当前版本是一个完全独立的个人 Ticket 工具：捕获、拆解、推进、回看，全部只发生在个人 data root 里，不接触任何 VibeHub 仓库。

下一个版本再引入（届时立独立 Ticket）：

| 能力 | 说明 | 既有依据 |
|---|---|---|
| `hub_handoff_preview` / `hub_handoff` | 把 ready Ticket 物化进一个已注册的 VibeHub 仓库 | 完全执行 `ticket-personal-hub-vibehub-handoff` 已定稿的 acceptance：不可变 preview 快照、校验回执、可恢复 journal、幂等、不宣称执行 |
| VibeHub Ticket 只读投影 | 目标仓库 `.vibehub/tickets/` 的状态与 `depends_on` 投影进 Goal 视图（solution 文档的实线依赖边） | `depends_on` 是 VibeHub canonical——所以依赖边的渲染也属于下一个版本；当前版本的图里只有分支与汇回 |
| Run overlay | VibeHub 执行状态（RUNNING / Agent / heartbeat）叠加到对应 Ticket 节点 | solution 文档 §2 的权威表 |

## 3. Agent 使用剧本（设计校验用）

1. **捕获**：对话里出现一件事 → Agent 调 `hub_capture`（幂等键 = source_ref+title 哈希）→ 回一行确认，不打断对话；
2. **开工**：Agent 起手先 `hub_working` 一眼拿到「现在在干什么、哪里等人」，而不是翻聊天记录；
3. **拆解**：把一张 ready Ticket 拆成 Tasks（`hub_task_add`×N），逐个推进（`hub_task_state`），完成自动呈现汇回；
4. **要人**：需要 Owner 判断时 `hub_transition` 到 needs 语义（或 `hub_log` 一条 waiting-on-you）→ Owner 在 UI 的 Inbox/⚡ 视图看到；
5. **交接**（下一个版本）：Ticket ready 且属于某个代码仓库 → `hub_handoff_preview` 给 Owner 看，确认后 `hub_handoff`。

## 4. 契约影响（一次显式 schema 修订，合并处理）

本规划把此前排队的修订项收拢成一个包，一起进 fixtures：

1. `task_of` 关系（Ticket→Task，已在语义稿定版）；
2. `personal_goal` 记录 + `sub_goal_of` + `ticket_refs`；
3. **activity log**：每张 Ticket 一份 append-only 事件流（`hub_log` 的落点，inspector 的数据源）；
4. **MCP 工具契约**：每个工具的 input/output JSON Schema + 正反 fixtures + exit-code↔错误映射表（`revision-conflict`、`path-unavailable`、非法转移等原样透传）。

注意：v1 contracts 绑定在已关闭 Tickets 的证据链上，修订必须是显式的新版本 + 迁移说明，不静默改已接受文件。

## 5. 安全与隐私守则

- **源内容不出边界**：`hub_get` 返回 source_ref 与 excerpt（捕获时已裁剪的片段），never 原始私有文件内容；redaction 责任在捕获侧，与现有隐私边界一致；
- **无网络、无凭证**：server 只在本机 stdio 上活着，跟 CLI 一样不知道任何 secret；
- **写有回执**：每个写工具的输出包含新 revision 与一行人类可读摘要，Agent 必须能把它复述给 Owner；
- **破坏性操作不存在**：没有 delete 工具；archived 是唯一的"消失"，且可逆；
- **审计即 activity**：所有 MCP 写自动附一条 activity（谁、何时、哪个工具），Owner 在 inspector 里能看到 Agent 做过什么。

## 6. 分阶段验收草案（立 Ticket 时细化为 acceptance）

- **v1**：任一 MCP 宿主连上 server 后，`hub_capture` 创建的记录与双宿主 Skill 捕获的记录字节级同构；`hub_working` 与 goal-rail demo 的 working 推导在同一 fixtures 上输出一致；全程零依赖、零网络；
- **v2**：并发写在两个 Agent 会话下必得一个 `revision-conflict`，且重试路径可完成；非法生命周期转移全部被结构化拒绝；每次写产生 activity；
- **下一个版本（VibeHub 集成）**：handoff 全部沿用既有 firm Ticket 的 acceptance，不新增语义；投影与 Run overlay 届时另立验收。

## 7. 已定的默认选择（个人工具，从简）

Owner 定调：**这就是我一个人管 Tickets 的工具**。因此不留开放问题，直接取最简默认：

1. **MCP 是唯一入口**：现有双宿主捕获 Skills 在 MCP 落地前继续可用，落地后退役；
2. **捕获一律进 inbox**（可选带 goal 标记），结构化推进由后续 `hub_transition` 完成；
3. **不做权限分级**：单一 Owner，所有 Agent 宿主同权读写；审计靠 activity log；
4. **server 就是 `vh-personal mcp` 子命令**：一个入口、一份诊断、同一个进程模型。

## 8. 下一步

Review 本规划 → 用 VibeHub 立一张 firm Ticket（建议 `ticket-personal-hub-mcp-surface`，依赖 schema 修订项）→ v1 先行实施并在真实日常里 dogfood —— 这同时满足 `ticket-personal-hub-local-web` 等待的「MVP 每日使用」前置条件。

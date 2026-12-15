# 项目知识

以代码、配置、README 和已批准决定为依据。首次在本地安装 uv 后运行 pnpm knowledge:setup 和 pnpm knowledge:doctor。运行时独立于构建。MCP、hooks 和 knowledge:cli 使用当前 worktree 下的 docs/knowledge，数据库按真实路径隔离。项目技能说明检索、维护和清理方式。

[自动会话快照](../.codex/hooks.json)可能包含本机路径和会话信息。将快照保留在本地的 `docs/knowledge/codex/checkpoints/`，由[仓库忽略规则](../.gitignore)排除。需要共享的决定另行整理到 `codex/decisions/`，核对来源并去除私人信息后再提交。决策和 schema 仍由 Git 跟踪。

用 `pnpm knowledge:check --since <提交>` 检查变化。基点须为 HEAD 或其祖先。历史改写后若无法确认上次已复核的有效祖先，运行 `pnpm knowledge:check --all` 做全库盘点并记录覆盖限制。用 pnpm knowledge:find 关键词 --scope current 查现行候选，历史追溯使用 history。脚本输出仅为候选。

## 复核记录

按日期记录范围、起止提交、依据、结论、遗留问题及复验条件。只有语义复核完成的范围才更新基点。

2026-12-13 初始化，基于 `35dc2916` 和当前未提交文件。项目标识为 `mmdoki`，默认缓存位于用户目录的 `.cache/mmdoki-memory`，可用 `MMDOKI_MEMORY_CACHE` 覆盖。已核对项目绑定、运行时诊断及 `knowledge:check --all` 结果，当前仅有 schema，没有需要迁移的现行笔记。工程决策继续由项目文档维护。跨会话加载需在新会话复验。

### 2026-12-13 工程治理与检索复验

- 范围为 `35dc2916..cbfcd3b0` 的工程初始化和本轮未提交的 CI、浏览器测试、焦点顺序及治理文档。已分页核对 `pnpm knowledge:check --since 35dc2916` 和 `pnpm knowledge:check --all`。当前知识目录只有 schema，无关联笔记、未关联笔记或关系告警。提交与合并规则由[工程接入记录](engineering.md)维护。
- `pnpm knowledge:doctor` 通过。当前 Codex 会话通过 MCP 确认本地目录并读回决策 schema。临时副本中先用 CLI 读取初版测试规则，替代后从 `src/` 启动独立 MCP 进程读回新规则。按标题检索仅出现在正文的词返回空结果，字面回退在 `current`、`pending`、`history` 分别找到已批准规则、提议和带后继引用的旧规则。
- 尚未在多个全新 Codex 会话中验证启动钩子自动注入、连续开发时的主动收录和替代。下次调整项目配置、知识运行时或维护技能时，在独立样本中复验这条流程。该项保留初始化基点 `35dc2916`。

### 2026-12-15 跨会话加载与决策维护

- 本轮仅复核 Basic Memory 的跨会话流程。补查 `35dc2916..dbcad74b`，本轮起点 `2eea512a` 与合并结果的文件树相同。`pnpm knowledge:doctor` 通过。分页核对两个起点的 `knowledge:check --since` 和 `knowledge:check --all`，未发现需处理的候选、无来源笔记或关系告警。此次复核不包含当时工作区中尚未提交的模型库改动和验收文档。
- **主项目**。新会话首次通过 MCP 找到并读取本地历史快照，但启动时没有自动上下文。维护者审阅并信任[项目钩子](../.codex/hooks.json)后，另一个全新会话在首次工具调用前已能辨认 12 月 13 日的近期记录。随后通过 MCP 检索、读取，确认类型为 `coding_session`，仅用于追溯历史。
- **隔离样本**。两个开发会话先后主动记录已批准的规则和替代决定，保留 `supersedes` 关系并将旧决定标为 `superseded`。第三个只读会话通过副本内的检索脚本核对来源、实现和测试，正确选用 `accepted` 规则，排除旧决定和已提交的 `open` 提议。副本中 `pnpm check` 通过，关系检查无告警。样本与索引已清理，未写入主项目知识库。
- 五个验证会话均已归档。本项复核至 `dbcad74b`。更换本机环境、修改钩子、知识运行时或维护技能后，重新核对钩子信任状态，并分别复测首次工具调用前的上下文、主动检索和跨会话替代。

### 2026-12-15 快照提交边界

在 `dbcad74b` 基础上新增[暂存回归用例](../tests/knowledge.test.ts)。隔离仓库使用原忽略规则时，普通快照和嵌套快照都会随知识目录一起暂存。更新规则后，同样的 Git 操作仅暂存决策与 schema。调整快照目录或忽略规则时复测，保留原始快照。

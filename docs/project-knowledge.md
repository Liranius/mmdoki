# 项目知识

以代码、配置、README 和已批准决定为依据。首次在本地安装 uv 后运行 pnpm knowledge:setup 和 pnpm knowledge:doctor。运行时独立于构建。MCP、hooks 和 knowledge:cli 使用当前 worktree 下的 docs/knowledge，数据库按真实路径隔离。项目技能说明检索、维护和清理方式。

用 `pnpm knowledge:check --since <提交>` 检查变化。基点须为 HEAD 或其祖先。历史改写后若无法确认上次已复核的有效祖先，运行 `pnpm knowledge:check --all` 做全库盘点并记录覆盖限制。用 pnpm knowledge:find 关键词 --scope current 查现行候选，历史追溯使用 history。脚本输出仅为候选。

## 复核记录

按日期记录范围、起止提交、依据、结论、遗留问题及复验条件。只有语义复核完成的范围才更新基点。

2026-12-13 初始化，基于 `35dc2916` 和当前未提交文件。项目标识为 `mmdoki`，默认缓存位于用户目录的 `.cache/mmdoki-memory`，可用 `MMDOKI_MEMORY_CACHE` 覆盖。已核对项目绑定、运行时诊断及 `knowledge:check --all` 结果，当前仅有 schema，没有需要迁移的现行笔记。工程决策继续由项目文档维护。跨会话加载需在新会话复验。

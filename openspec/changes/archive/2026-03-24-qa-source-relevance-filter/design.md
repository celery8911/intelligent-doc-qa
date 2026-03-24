## Context

QA 引擎存在两条独立的问答路径，都有相同的 source 误报问题：

1. `qa.ask`（tRPC）：`packages/api/src/modules/qaEngine.ts`
2. `/api/chat`（Vercel AI SDK 流式）：`apps/server/src/index.ts`

两条路径都调用 `retrieve` 获取 top-K chunks，然后直接将文件名作为 sources 返回，没有相似度阈值过滤。这导致通用问题（如"介绍一下你自己"）也会显示文档引用。

## Goals / Non-Goals

**Goals:**
- 向量层：在 `retrieve` 中加入余弦距离阈值，过滤掉相似度不足的 chunks
- 语义层：在 `ask` 中检测 `NO_CONTENT_REPLY`，强制清空 sources 作为兜底
- 覆盖两条路径：`ask` 和 `/api/chat` 都使用相同的过滤逻辑
- 前端文案准确：source 标签改为"相关来源"，不暗示严格引用

**Non-Goals:**
- 不做真正的 citation（让模型返回 `citedChunkIds`）——这是进阶版，不在本次范围
- 不修改 `QAResponse` 接口结构
- 不引入动态阈值

## Decisions

**决策 1：在 `retrieve` SQL 中过滤，阈值 0.5**

pgvector `<=>` 返回余弦距离（0=完全相同）。0.5 是保守阈值，在召回率和精确率间取平衡。定义为 `SIMILARITY_THRESHOLD = 0.5` 常量，便于调整。

过滤在 SQL `WHERE` 子句中完成，避免传输无用数据。

**决策 2：`/api/chat` 复用同一个 `retrieve` 函数**

`/api/chat` 已经调用 `retrieve`，阈值过滤在 `retrieve` 内部完成后，两条路径自动受益，无需在 `index.ts` 额外处理。

**决策 3：语义兜底只在 `ask` 中做，`/api/chat` 依赖阈值过滤**

`/api/chat` 是流式路径，answer 在 `onFinish` 回调中才完整，可以在那里加兜底检测。两条路径都加。

**决策 4：前端文案改为"相关来源"**

准确反映"检索相关但不保证被答案引用"的语义，避免误导用户。

## Risks / Trade-offs

- [阈值过高] 可能过滤掉真正相关的 chunks → 通过常量配置，可根据实际使用情况调整
- [阈值过低] 效果不明显 → 初始值 0.5 是保守选择
- [语义兜底误判] LLM 改写措辞会漏判 → 方案1 是主防线，兜底误判影响有限
- [不是真正 citation] 用户可能仍然看到"相关但未被引用"的来源 → 文案已收窄为"相关来源"，进阶版 citation 留待后续

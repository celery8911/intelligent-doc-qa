## Why

当前 QA 引擎在每次回答时都会将 top-K 检索结果的文件名作为"相关来源"显示，无论这些 chunks 与问题是否真正相关。这导致"介绍一下你自己"等通用问题也会错误地引用文档来源，误导用户认为答案来自文档内容。

此问题存在于两条独立路径：`qa.ask`（tRPC）和 `/api/chat`（Vercel AI SDK 流式端点），两者都需要修复。

## What Changes

- 将相似度阈值过滤逻辑抽取为 `qaEngine.ts` 中的共享函数 `filterChunksByThreshold`
- 在 `retrieve` 函数中应用阈值过滤，只返回余弦距离 < `SIMILARITY_THRESHOLD`（默认 0.5）的 chunks
- 在 `ask` 函数中加入语义兜底：当 LLM 回答包含 `NO_CONTENT_REPLY` 时，强制清空 sources
- 在 `apps/server/src/index.ts` 的 `/api/chat` 路由中同步应用相同的阈值过滤逻辑
- 将 source 的 UI 文案从"Source"改为"相关来源"，准确反映其含义

## Capabilities

### New Capabilities

- `qa-source-relevance`: QA 引擎的相关来源过滤能力——向量层阈值过滤（主防线）+ 语义层兜底，减少无关 source 误报，同时覆盖 `ask` 和 `/api/chat` 两条路径

### Modified Capabilities

- `qa-streaming`: `/api/chat` 路由的 retrieve 调用增加阈值过滤，sources 写入历史前经过相关性过滤

## Impact

- `packages/api/src/modules/qaEngine.ts`：`retrieve` 增加阈值过滤，`ask` 增加语义兜底
- `apps/server/src/index.ts`：`/api/chat` 路由同步应用阈值过滤
- `apps/web/src/components/qa/chat-message.tsx`：source 标签文案调整
- 无 API 接口变更，`QAResponse` 结构不变
- 无数据库 schema 变更

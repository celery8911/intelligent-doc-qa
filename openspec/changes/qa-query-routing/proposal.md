## Why

当用户提问"总结这个文档"时，系统走向量检索路径，从多个不相关文档中混合召回 chunks，导致回答驴唇不对马嘴。根本原因是系统对所有问题一律走 chunk 检索，没有区分"检索型"和"总结型"意图，也没有文档级别的上下文绑定机制。

## What Changes

- **意图分类**：在 `retrieve` 之前加一层轻量 LLM 分类，将问题分为 `retrieval`（检索型）、`summarize`（总结型）、`chitchat`（闲聊型）三类
- **文档摘要预计算**：上传文档时异步生成并存储文档级摘要（`documents` 表新增 `summary` 字段）
- **总结型路由**：意图为 `summarize` 时，若用户已选定文档则直接返回预计算摘要（多文档时分段返回）；若未选定文档则在聊天气泡中内嵌文档选择器，用户选择后直接触发总结
- **闲聊型路由**：意图为 `chitchat` 时跳过检索，直接 LLM 回答，sources 为空
- **Documents 页面 Ask 按钮**：文档列表页每行加"提问"按钮，点击后进入该文档的专属 QA 会话，天然绑定文档上下文
- 两条 QA 路径（`qaEngine.ask` + `/api/chat`）均需同步更新路由逻辑

## Capabilities

### New Capabilities

- `qa-query-routing`: 意图分类 + 路由逻辑，将问题分发到检索/摘要/闲聊三条路径，多文档分段摘要
- `qa-document-summary`: 文档摘要预计算，上传时生成摘要并存储，供总结型问题直接使用
- `qa-document-ask`: Documents 页面的文档级 Ask 入口，实现上下文强绑定
- `qa-doc-picker`: 聊天流内嵌文档选择器，总结型问题未选文档时展示，选择后直接触发总结

### Modified Capabilities

- `qa-source-relevance`: 闲聊型问题直接返回空 sources，不再依赖 `NO_CONTENT_REPLY` 字符串匹配兜底

## Impact

- `packages/api/src/modules/qaEngine.ts`：新增 `classifyIntent()` 函数，`ask()` 加路由分支
- `packages/db/src/schema/`：`documents` 表新增 `summary` 字段，新增迁移文件
- `apps/server/src/index.ts`：`/api/chat` 加路由分支
- `apps/web/src/app/documents/`：文档列表页按设计稿更新操作按钮（提问/查看/删除），新增文档查看页 `/documents/[documentId]/page.tsx`
- `apps/web/src/hooks/useChat.ts`：支持携带 `documentIds` 初始化会话
- 新增 DB 迁移，需要 `pnpm --filter db migrate` 执行

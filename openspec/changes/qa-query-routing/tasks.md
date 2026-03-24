## 1. 数据库：documents 表新增 summary 字段

- [x] 1.1 在 `packages/db/src/schema/index.ts` 的 `documents` 表中新增 `summary: text("summary")` 可空字段
- [x] 1.2 生成 Drizzle 迁移文件：`pnpm --filter db generate`
- [x] 1.3 执行迁移：`pnpm --filter db migrate`

## 2. 意图分类模块

- [x] 2.1 在 `packages/api/src/modules/qaEngine.ts` 中新增 `IntentType` 类型（`'retrieval' | 'summarize' | 'chitchat'`）
- [x] 2.2 实现 `classifyIntent(question: string): Promise<IntentType>` 函数，使用轻量 LLM 调用（temperature=0，max_tokens=10），分类失败时回退 `retrieval`
- [x] 2.3 为 `classifyIntent` 编写单元测试（mock LLM 调用，覆盖三种意图 + 失败回退场景）

## 3. 文档摘要预计算

- [x] 3.1 在 `packages/api/src/modules/qaEngine.ts` 中实现 `generateDocumentSummary(documentId: string): Promise<void>` 函数，读取文档所有 chunks 内容，调用 LLM 生成摘要，写入 `documents.summary`
- [x] 3.2 在文档上传流程（`packages/api/src/routers/documents.ts` 或对应 upload handler）中，chunking 完成后异步调用 `generateDocumentSummary`（不 await，不阻塞响应）
- [x] 3.3 为 `generateDocumentSummary` 编写单元测试（mock DB 和 LLM，覆盖成功写入和失败静默场景）

## 4. qaEngine.ask() 路由逻辑

- [x] 4.1 在 `ask()` 函数中，检索前调用 `classifyIntent(question)`
- [x] 4.2 实现 `chitchat` 分支：跳过 `retrieve`，直接调用 `generate`（传空 chunks），sources 强制为空
- [x] 4.3 实现 `summarize` 分支（单文档）：若 `documentIds` 非空且 summary 存在，直接返回摘要；summary 为 null 时回退 chunk 检索
- [x] 4.4 实现 `summarize` 分支（多文档）：对每个 documentId 分别取摘要，拼接为 `## {filename}\n{summary}` 格式返回，sources 为所有文件名
- [x] 4.5 实现 `summarize` 分支（未选文档）：返回特殊响应标记 `{ type: 'doc-picker' }`，由调用方处理
- [x] 4.6 `retrieval` 分支保持现有逻辑不变
- [x] 4.7 为 `ask()` 路由逻辑编写单元测试（覆盖三种意图 × 各子场景，含多文档摘要）

## 5. /api/chat 流式路由逻辑

- [x] 5.1 在 `apps/server/src/index.ts` 的 `/api/chat` handler 中，检索前调用 `classifyIntent(question)`
- [x] 5.2 实现 `chitchat` 分支：跳过 `retrieve`，直接 `streamText`，`onFinish` 写入历史时 sources 为空
- [x] 5.3 实现 `summarize` 分支（已选文档）：单文档直接流式返回摘要；多文档拼接分段摘要后流式返回
- [x] 5.4 实现 `summarize` 分支（未选文档）：在流式响应中写入 `doc-picker` 数据帧（携带文档列表），不调用 LLM
- [x] 5.5 `retrieval` 分支保持现有逻辑不变

## 6. 前端：内嵌文档选择器组件

- [x] 6.1 新建 `apps/web/src/components/qa/doc-picker-bubble.tsx`，渲染内嵌文档选择器气泡（多选列表，选择即触发，无确认按钮）
- [x] 6.2 在 `apps/web/src/hooks/useChat.ts` 中识别 `doc-picker` 类型消息，存入聊天状态
- [x] 6.3 在 `apps/web/src/components/qa/chat-message.tsx` 中根据消息类型渲染 `DocPickerBubble`
- [x] 6.4 `DocPickerBubble` 选择文档后，以原始问题 + 选中 `documentIds` 重新调用 `/api/chat`，气泡变为 loading 状态
- [x] 6.5 总结完成后，`DocPickerBubble` 折叠为已完成状态（显示已选文档名，不再可交互）

## 7. Documents 页面操作按钮

- [x] 7.1 在 `apps/web/src/app/documents/page.tsx` 文档列表每行 Actions 区域，按设计稿顺序排列三个图标按钮：`forum`（提问，indigo 色）、`visibility`（查看，indigo 色）、`delete`（删除，red 色），样式参考 Stitch 设计稿（`p-2 text-primary hover:bg-primary/10 rounded-lg`）
- [x] 7.2 提问按钮点击后跳转到 `/qa?documentId={documentId}&documentName={filename}`
- [x] 7.3 新建 `apps/web/src/app/documents/[documentId]/page.tsx`，展示文档内容（调用 tRPC `documents.getContent` 或类似接口获取文档原文，以 `<pre>` 或 markdown 渲染）
- [x] 7.4 查看按钮点击后跳转到 `/documents/{documentId}`
- [x] 7.5 若后端暂无 `getContent` 接口，在 `packages/api/src/routers/documents.ts` 中新增，返回文档原始文本内容

## 8. QA 页面读取文档上下文

- [x] 8.1 在 `apps/web/src/app/qa/page.tsx` 中用 `useSearchParams` 读取 URL 参数 `documentId` 和 `documentName`
- [x] 8.2 若 `documentId` 参数存在，用 `useEffect` 在组件挂载时调用 `setSelectedDocIds([documentId])`，使该文档处于选中状态（文档选择器 dropdown 显示该文档名）
- [x] 8.3 输入框 `placeholder` 在 `selectedDocIds` 只有一个文档且来自 URL 参数时，显示"正在针对「{documentName}」提问"

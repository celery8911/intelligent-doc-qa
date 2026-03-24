## 1. 安装依赖

- [x] 1.1 在 `apps/server` 安装 `ai` 和 `@ai-sdk/openai`
- [x] 1.2 在 `apps/web` 安装 `ai` 和 `@ai-sdk/react`

## 2. 服务端：AI SDK model 工厂

- [x] 2.1 在 `packages/api/src/lib/` 新增 `aiSdkModel.ts`，实现 `getAiSdkModel()` 函数：读取 configManager 配置，用 `createOpenAI({ baseURL, apiKey })` 返回对应的 AI SDK model 对象（兼容 openai / deepseek / compatible / claude 四种 provider 类型）

## 3. 服务端：流式路由

- [x] 3.1 在 `apps/server/src/index.ts` 新增 `POST /api/chat` 路由：解析请求体（`messages`、`sessionId`、`documentIds`），调用 `retrieve` 检索 chunks，用 `streamText` + `getAiSdkModel()` 生成流，`onFinish` 回调中调用 `appendTurn` 写入历史，返回 `result.toUIMessageStreamResponse()`
- [x] 3.2 确保 `/api/chat` 路由应用与 `/trpc/*` 相同的 CORS 配置

## 4. 前端：替换 useChat hook

- [x] 4.1 在 `apps/web/src/hooks/useChat.ts` 中，将 `askMutation`（`trpc.qa.ask`）替换为 `@ai-sdk/react` 的 `useChat`，配置 `api`、`body`（传入 `sessionId`、`documentIds`）、`onFinish`（触发 `refetchHistory` 和 `refetchSessions`）、`onError`（显示 toast）
- [x] 4.2 保持 hook 对外暴露的接口不变（`question`、`setQuestion`、`submit`、`handleKeyDown`、`isPending`、`messagesEndRef`），内部用 AI SDK 的 `status` 映射 `isPending`（`submitted` 或 `streaming` 时为 true）

## 5. 前端：UI 适配流式渲染

- [x] 5.1 在 `apps/web/src/app/qa/page.tsx` 中，当 `status === 'submitted'` 时显示 `ThinkingIndicator`；当 `status === 'streaming'` 时，渲染 `useChat.messages` 中最后一条 assistant 消息的实时文字（样式与现有 AI 回答气泡一致）
- [x] 5.2 流结束后（`status === 'ready'`）切回数据库 `history` 渲染，清空流式临时消息显示

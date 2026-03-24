## Why

当前 QA 页面在等待 AI 回答时只显示"thinking"动画，用户需要等待完整响应返回后才能看到内容，对于长答案体验较差。引入流式输出可以让用户实时看到 AI 逐字生成的回答，显著提升感知响应速度。

## What Changes

- 新增服务端流式 QA 接口（HTTP SSE 或 tRPC subscription），逐 token 推送 AI 生成内容
- `qaEngine` 新增 `generateStream` 函数，使用 OpenAI streaming API
- 前端 `useChat` hook 改为消费流式接口，实时更新当前回答文本
- QA 页面将"thinking"指示器替换为实时流式文字渲染
- 流结束后将完整 turn 写入会话历史（行为与现有一致）

## Capabilities

### New Capabilities

- `qa-streaming`: 流式问答能力——服务端以 SSE 推送 token，前端实时渲染回答文字

### Modified Capabilities

- `qa-ask`: 现有 `qa.ask` mutation 保持不变作为降级方案；流式路径通过新端点提供，不破坏现有接口

## Impact

- `packages/api/src/modules/qaEngine.ts`：新增 `generateStream` 导出
- `packages/api/src/routers/qa.ts`：新增 `askStream` 路由（HTTP 端点或 tRPC subscription）
- `apps/server/src/index.ts`：注册流式路由
- `apps/web/src/hooks/useChat.ts`：切换为流式消费逻辑
- `apps/web/src/app/qa/page.tsx`：UI 适配流式状态（streaming token 显示）
- 依赖：OpenAI SDK 已支持 streaming，无需新增依赖

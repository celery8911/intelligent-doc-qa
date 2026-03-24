## Context

当前 QA 问答流程：前端调用 `trpc.qa.ask` mutation → 服务端完整生成答案后一次性返回 → 前端渲染。整个等待期间用户只能看到 bouncing dots 动画。

技术栈：Hono + tRPC（HTTP adapter）、OpenAI SDK、React + TanStack Query。OpenAI SDK 原生支持 `stream: true`，Hono 支持 SSE（`streamSSE`）。

## Goals / Non-Goals

**Goals:**
- 用户提交问题后立即看到 AI 逐 token 输出的文字
- 流结束后行为与现有一致（写入会话历史、刷新 session 列表）
- 保留现有 `qa.ask` mutation 作为降级路径，不破坏现有接口

**Non-Goals:**
- 不支持中断/取消正在进行的流
- 不修改 embedding 检索逻辑
- 不支持 tRPC subscription（复杂度高，SSE 已足够）

## Decisions

### 1. 传输层：Hono SSE 端点，而非 tRPC subscription

tRPC subscription 需要 WebSocket transport，改造成本高。Hono 提供 `streamSSE` helper，可以直接在现有 HTTP server 上新增 `POST /stream/qa` 端点，前端用原生 `fetch` + `ReadableStream` 消费，改动最小。

**替代方案**：tRPC subscription over WebSocket — 需要替换 transport 层，风险大，排除。

### 2. 流协议：SSE（text/event-stream）

每个 token 作为一个 SSE event 推送：
```
event: token
data: {"delta": "..."}

event: done
data: {"sources": [...], "turnId": "..."}

event: error
data: {"message": "..."}
```
`done` event 携带 sources 和 turnId，前端收到后刷新历史。

### 3. 会话历史写入时机：流结束后服务端写入

与现有 `ask` 行为一致，流完成后在服务端调用 `appendTurn`，前端收到 `done` event 后触发 `refetchHistory`。

### 4. 前端消费：自定义 `useStreamingChat` hook，替换 `useChat` 中的 mutation

用 `fetch` + `getReader()` 逐行解析 SSE，维护 `streamingAnswer` state。`isPending` 拆分为 `isStreaming`（流进行中）和 `isConnecting`（等待首个 token）两个状态，UI 可据此区分"连接中"和"输出中"。

### 5. qaEngine 新增 `generateStream`

```ts
export async function generateStream(
  question: string,
  chunks: ChunkRow[],
  history: Turn[],
): AsyncIterable<string>
```
使用 `aiClient.chat.completions.create({ stream: true })` 返回 async iterable，路由层消费并推送 SSE。

## Risks / Trade-offs

- [SSE 不支持 HTTP/2 多路复用] → 对当前单服务部署无影响，可接受
- [部分 OpenAI 兼容 provider 可能不支持 streaming] → 服务端捕获错误，降级返回 `error` event，前端 fallback 到非流式提示
- [前端 fetch 在网络中断时静默失败] → 设置超时（60s），超时后显示错误 toast
- [tRPC 类型安全丢失（新端点不走 tRPC）] → 新端点仅用于流式传输，输入/输出结构简单，手动定义类型即可

## Migration Plan

1. 服务端新增 `POST /stream/qa` 端点（不删除 `/trpc/qa.ask`）
2. 前端 `useChat` 切换为流式 hook
3. 两个端点并存，可随时回滚前端改动

## Open Questions

- 是否需要在流式输出时显示 sources（文档来源）？建议：流结束后随 `done` event 一起显示，与现有行为一致。

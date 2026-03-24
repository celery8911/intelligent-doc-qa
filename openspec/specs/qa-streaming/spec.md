## ADDED Requirements

### Requirement: 流式问答端点
系统 SHALL 提供 `POST /stream/qa` HTTP 端点，接受 `{ question, sessionId, documentIds? }` 请求体，以 SSE（text/event-stream）格式逐 token 推送 AI 生成内容。

#### Scenario: 正常流式输出
- **WHEN** 用户提交问题且 AI provider 支持 streaming
- **THEN** 服务端依次推送 `token` events（每个含 `delta` 字段），最后推送一个 `done` event（含 `sources` 和 `turnId`）

#### Scenario: AI provider 不支持 streaming 或发生错误
- **WHEN** streaming 调用抛出异常
- **THEN** 服务端推送 `error` event（含 `message` 字段）并关闭连接，不写入会话历史

#### Scenario: 流结束后写入会话历史
- **WHEN** 所有 token 推送完毕
- **THEN** 服务端将完整 turn（question、answer、sources、turnId、timestamp）写入会话历史，与现有 `qa.ask` 行为一致

### Requirement: 前端实时渲染流式回答
前端 SHALL 在收到第一个 `token` event 后立即开始渲染文字，并在每个新 token 到达时追加显示，替代原有的 bouncing dots 动画。

#### Scenario: 首个 token 到达
- **WHEN** 服务端推送第一个 `token` event
- **THEN** 页面停止显示"thinking"动画，开始显示已接收的文字内容

#### Scenario: 流持续输出
- **WHEN** 后续 `token` events 持续到达
- **THEN** 文字内容实时追加，用户可看到逐字生成效果

#### Scenario: 流正常结束
- **WHEN** 收到 `done` event
- **THEN** 前端刷新会话历史（显示完整 turn），并重置流式状态

#### Scenario: 流发生错误
- **WHEN** 收到 `error` event 或网络超时（60s）
- **THEN** 前端显示错误 toast，重置输入框状态，不写入本地历史

### Requirement: 保留非流式降级路径
系统 SHALL 保留现有 `trpc.qa.ask` mutation 端点，不做任何修改，确保向后兼容。

#### Scenario: 现有 ask mutation 不受影响
- **WHEN** 客户端调用 `trpc.qa.ask`
- **THEN** 行为与引入流式功能前完全一致

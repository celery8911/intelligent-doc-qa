## MODIFIED Requirements

### Requirement: 流式问答端点
系统 SHALL 提供 `POST /api/chat` HTTP 端点，接受 `{ messages, sessionId, documentIds? }` 请求体，以流式格式逐 token 推送 AI 生成内容。检索阶段使用相似度阈值过滤，写入历史的 `sources` 只包含余弦距离 < `SIMILARITY_THRESHOLD` 的文档，且当回答包含 `NO_CONTENT_REPLY` 时 sources 强制清空。

#### Scenario: 正常流式输出
- **WHEN** 用户提交问题且 AI provider 支持 streaming
- **THEN** 服务端逐 token 推送内容，流结束后将经过相关性过滤的 sources 写入会话历史

#### Scenario: AI provider 不支持 streaming 或发生错误
- **WHEN** streaming 调用抛出异常
- **THEN** 服务端返回错误响应，不写入会话历史

#### Scenario: 流结束后写入会话历史
- **WHEN** 所有 token 推送完毕（onFinish 触发）
- **THEN** 服务端将完整 turn（question、answer、经过相关性过滤的 sources、turnId、timestamp）写入会话历史

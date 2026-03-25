## ADDED Requirements

### Requirement: 内嵌文档选择器消息类型
系统 SHALL 支持一种特殊的聊天消息类型 `doc-picker`，用于在聊天流中内嵌文档选择器气泡。服务端在总结型问题未选定文档时，通过流式响应返回此类型消息；前端识别后渲染为可交互的内嵌气泡。

#### Scenario: 服务端返回 doc-picker 消息
- **WHEN** 意图为 `summarize` 且 `documentIds` 为空
- **THEN** `/api/chat` 流式响应中包含 `type: "doc-picker"` 的数据帧，携带当前知识库所有文档列表（`documentId`、`filename`）

#### Scenario: 前端渲染内嵌选择器气泡
- **WHEN** 前端收到 `type: "doc-picker"` 消息
- **THEN** 聊天列表中渲染一个内嵌气泡，展示可多选的文档列表，每项显示文件名和文件类型图标

#### Scenario: 选择器气泡与普通消息共存
- **WHEN** 聊天历史中同时存在普通文本消息和 doc-picker 气泡
- **THEN** 两种消息类型正常共存，doc-picker 气泡保持可交互状态直到用户完成选择

### Requirement: 文档选择后直接触发总结
系统 SHALL 在用户于内嵌选择器中完成文档选择后，自动以原始问题和选中的 `documentIds` 重新发起请求，无需用户重新输入。

#### Scenario: 单文档选择后触发总结
- **WHEN** 用户在内嵌选择器中勾选一个文档
- **THEN** 前端立即以原始问题文本和该文档的 `documentId` 发起新的 `/api/chat` 请求，内嵌气泡变为 loading 状态

#### Scenario: 多文档选择后触发总结
- **WHEN** 用户在内嵌选择器中勾选多个文档
- **THEN** 前端以原始问题文本和所有选中的 `documentIds` 发起新的 `/api/chat` 请求，响应为分段摘要

#### Scenario: 总结完成后选择器状态
- **WHEN** 总结请求完成，摘要内容已展示
- **THEN** 内嵌选择器气泡折叠或标记为已完成，不再可交互

### Requirement: 内嵌选择器 UI 规范
系统 SHALL 按以下规范渲染内嵌文档选择器气泡，与现有聊天 UI 风格保持一致。

#### Scenario: 选择器气泡样式
- **WHEN** 渲染 doc-picker 气泡
- **THEN** 气泡使用与 AI 回复相同的左对齐样式，顶部显示"请选择要总结的文档"提示文字，文档列表支持多选复选框，底部无需确认按钮（选择即触发）

#### Scenario: 空文档库时的选择器
- **WHEN** 知识库中没有任何文档
- **THEN** 内嵌气泡显示"知识库中暂无文档，请先上传文档"，不展示选择列表

## ADDED Requirements

### Requirement: 意图分类
系统 SHALL 在执行向量检索之前，通过 `classifyIntent(question)` 函数将用户问题分类为 `retrieval`、`summarize`、`chitchat` 三类之一。分类使用轻量 LLM 调用（temperature=0，max_tokens=10），两条 QA 路径均须调用此函数。

#### Scenario: 检索型问题
- **WHEN** 用户提问需要从文档中查找具体信息（如"XX 政策是什么？"）
- **THEN** `classifyIntent` 返回 `retrieval`，系统走向量检索路径

#### Scenario: 总结型问题
- **WHEN** 用户提问要求总结文档内容（如"总结这个文档"、"这篇文章讲了什么"）
- **THEN** `classifyIntent` 返回 `summarize`，系统走摘要路径

#### Scenario: 闲聊型问题
- **WHEN** 用户提问与文档无关（如"你好"、"介绍一下你自己"）
- **THEN** `classifyIntent` 返回 `chitchat`，系统跳过检索直接 LLM 回答，sources 为空数组

#### Scenario: 分类调用失败
- **WHEN** 意图分类 LLM 调用抛出异常
- **THEN** 系统回退到 `retrieval` 路径，不中断问答流程

### Requirement: 总结型路由 — 已选定文档
系统 SHALL 在意图为 `summarize` 且 `documentIds` 非空时，优先返回对应文档的预计算摘要，不走 chunk 检索。

#### Scenario: 摘要已就绪
- **WHEN** 意图为 `summarize`，`documentIds` 包含一个文档 ID，且该文档 `summary` 字段非空
- **THEN** 系统直接返回摘要内容，`sources` 为该文档的文件名

#### Scenario: 摘要尚未生成
- **WHEN** 意图为 `summarize`，`documentIds` 非空，但文档 `summary` 字段为 null
- **THEN** 系统回退到 chunk 检索路径，行为与 `retrieval` 意图相同

### Requirement: 总结型路由 — 多文档摘要
系统 SHALL 在意图为 `summarize` 且 `documentIds` 包含多个文档 ID 时，对每个文档分别生成摘要，合并为一条消息返回，每个文档摘要以文件名为标题分段展示。

#### Scenario: 多文档摘要全部就绪
- **WHEN** 意图为 `summarize`，`documentIds` 包含多个文档 ID，且所有文档 `summary` 字段非空
- **THEN** 系统返回一条消息，内容为每个文档摘要按 `## {filename}` 分段拼接，`sources` 为所有文档文件名列表

#### Scenario: 多文档摘要部分未就绪
- **WHEN** 意图为 `summarize`，`documentIds` 包含多个文档 ID，部分文档 `summary` 为 null
- **THEN** 已有摘要的文档正常展示，`summary` 为 null 的文档回退到 chunk 检索路径补充内容

### Requirement: 总结型路由 — 未选定文档时展示内嵌文档选择器
系统 SHALL 在意图为 `summarize` 且 `documentIds` 为空时，在聊天气泡中返回内嵌文档选择器，而非纯文字提示，用户选择文档后直接触发总结，无需重新提问。

#### Scenario: 未选定文档时提问总结
- **WHEN** 意图为 `summarize`，`documentIds` 为空或未传入
- **THEN** 系统在聊天流中返回特殊消息类型 `doc-picker`，前端渲染为内嵌气泡，展示可多选的文档列表

#### Scenario: 用户在内嵌选择器中选择文档
- **WHEN** 用户在内嵌文档选择器中勾选一个或多个文档并确认
- **THEN** 前端以选中的 `documentIds` 重新发起总结请求，直接触发摘要流程，不需要用户重新输入问题

#### Scenario: 用户取消选择
- **WHEN** 用户关闭内嵌文档选择器但未选择任何文档
- **THEN** 内嵌气泡保持展示，不触发任何请求

### Requirement: 闲聊型路由
系统 SHALL 在意图为 `chitchat` 时跳过向量检索，直接调用 LLM 回答，`sources` 强制为空数组。

#### Scenario: 闲聊问题不触发检索
- **WHEN** 意图为 `chitchat`
- **THEN** 系统不调用 `retrieve`，不产生 embedding 请求，LLM 直接回答，`sources` 为空

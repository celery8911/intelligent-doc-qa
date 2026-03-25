## MODIFIED Requirements

### Requirement: 语义层 source 兜底清空
系统 SHALL 在 `ask` 函数和 `/api/chat` 的 `onFinish` 回调中，当意图分类为 `chitchat` 时直接将 sources 设为空数组，不依赖 `NO_CONTENT_REPLY` 字符串匹配。`NO_CONTENT_REPLY` 字符串匹配作为兜底机制保留，仅用于检索型问题 LLM 明确表示无相关信息的场景。

#### Scenario: 闲聊型问题 sources 强制为空（ask 路径）
- **WHEN** 意图分类为 `chitchat`，`ask` 路径跳过检索直接回答
- **THEN** `ask` 返回的 `sources` 为空数组，不依赖回答内容判断

#### Scenario: 闲聊型问题 sources 强制为空（/api/chat 路径）
- **WHEN** 意图分类为 `chitchat`，`/api/chat` 路径跳过检索直接回答
- **THEN** 写入历史的 `sources` 为空数组

#### Scenario: LLM 明确表示无相关信息（兜底，ask 路径）
- **WHEN** 意图为 `retrieval`，chunks 通过了相似度阈值但 `ask` 路径的 LLM 回答包含"无法从现有文档找到相关信息"
- **THEN** `ask` 返回的 `sources` 为空数组

#### Scenario: LLM 明确表示无相关信息（兜底，/api/chat 路径）
- **WHEN** 意图为 `retrieval`，chunks 通过了相似度阈值但 `/api/chat` 流式回答包含"无法从现有文档找到相关信息"
- **THEN** 写入历史的 `sources` 为空数组

#### Scenario: LLM 正常回答
- **WHEN** 意图为 `retrieval`，LLM 基于 chunks 内容给出了实质性回答（不含 NO_CONTENT_REPLY）
- **THEN** 两条路径均正常返回 chunks 对应的 sources

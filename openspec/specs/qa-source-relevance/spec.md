## ADDED Requirements

### Requirement: 向量检索相似度阈值过滤
系统 SHALL 在 `retrieve` 函数中对检索结果应用余弦距离阈值过滤，只返回距离小于 `SIMILARITY_THRESHOLD`（默认 0.5）的 chunks。此过滤对 `ask` 和 `/api/chat` 两条路径均生效。

#### Scenario: 问题与文档高度相关
- **WHEN** 用户提问与知识库文档内容高度相关（余弦距离 < 0.5）
- **THEN** `retrieve` 返回相关 chunks，两条路径均正常显示相关来源

#### Scenario: 问题与文档不相关
- **WHEN** 用户提问为通用问题（如"介绍一下你自己"），所有 chunks 余弦距离 >= 0.5
- **THEN** `retrieve` 返回空数组，两条路径均返回空 sources 列表

#### Scenario: 部分 chunks 通过阈值
- **WHEN** top-K 结果中只有部分 chunks 余弦距离 < 0.5
- **THEN** `retrieve` 只返回通过阈值的 chunks，sources 只包含对应文件名

### Requirement: 语义层 source 兜底清空
系统 SHALL 在 `ask` 函数和 `/api/chat` 的 `onFinish` 回调中检测 LLM 回答是否包含 `NO_CONTENT_REPLY` 标记，若包含则强制将 sources 设为空数组。

#### Scenario: LLM 明确表示无相关信息（ask 路径）
- **WHEN** chunks 通过了相似度阈值但 `ask` 路径的 LLM 回答包含"无法从现有文档找到相关信息"
- **THEN** `ask` 返回的 `sources` 为空数组

#### Scenario: LLM 明确表示无相关信息（/api/chat 路径）
- **WHEN** chunks 通过了相似度阈值但 `/api/chat` 流式回答包含"无法从现有文档找到相关信息"
- **THEN** 写入历史的 `sources` 为空数组

#### Scenario: LLM 正常回答
- **WHEN** LLM 基于 chunks 内容给出了实质性回答（不含 NO_CONTENT_REPLY）
- **THEN** 两条路径均正常返回 chunks 对应的 sources

### Requirement: 前端相关来源文案
系统 SHALL 将 source 标签显示为"相关来源"，准确反映其为"检索相关但不保证被答案引用"的语义。

#### Scenario: 有相关来源时显示
- **WHEN** sources 非空
- **THEN** 前端显示"相关来源"标签，列出文件名

#### Scenario: 无相关来源时不显示
- **WHEN** sources 为空数组
- **THEN** 前端不显示任何来源区域

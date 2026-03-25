## ADDED Requirements

### Requirement: 文档摘要预计算
系统 SHALL 在文档上传并完成 chunking 后，异步生成文档级摘要并存储到 `documents.summary` 字段。摘要生成不阻塞上传响应。

#### Scenario: 上传后异步生成摘要
- **WHEN** 文档上传成功，chunking 完成
- **THEN** 系统异步调用 LLM 生成摘要，成功后将摘要写入 `documents.summary` 字段

#### Scenario: 摘要生成失败
- **WHEN** 摘要生成过程中 LLM 调用失败
- **THEN** `documents.summary` 保持 null，不影响文档的正常检索功能

#### Scenario: 摘要字段初始状态
- **WHEN** 文档刚完成上传，摘要尚未生成
- **THEN** `documents.summary` 为 null，总结型问题回退到 chunk 检索路径

### Requirement: 摘要数据库字段
系统 SHALL 在 `documents` 表中新增 `summary text` 可空字段，用于存储文档级摘要。

#### Scenario: 新文档无摘要
- **WHEN** 查询刚上传的文档记录
- **THEN** `summary` 字段为 null

#### Scenario: 摘要生成后可读取
- **WHEN** 摘要生成完成后查询文档记录
- **THEN** `summary` 字段包含非空摘要文本

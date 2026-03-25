## ADDED Requirements

### Requirement: 文档列表操作按钮
系统 SHALL 在 Documents 页面的文档列表每行 Actions 区域，按设计稿顺序提供三个图标按钮：提问（`forum` 图标，indigo 色）、查看（`visibility` 图标，indigo 色）、删除（`delete` 图标，red 色）。

#### Scenario: 操作按钮渲染
- **WHEN** 文档列表渲染每一行
- **THEN** Actions 列显示三个图标按钮，顺序为提问 → 查看 → 删除，样式与设计稿一致（`p-2 rounded-lg`，hover 有背景色反馈）

### Requirement: 文档列表提问入口
系统 SHALL 在文档列表每行提供"提问"按钮，点击后跳转到 QA 页面并自动绑定该文档为检索范围。

#### Scenario: 点击提问按钮
- **WHEN** 用户点击某文档行的提问按钮（`forum` 图标）
- **THEN** 系统跳转到 `/qa?documentId={documentId}&documentName={filename}`

#### Scenario: QA 页面读取文档上下文
- **WHEN** QA 页面 URL 包含 `documentId` 参数
- **THEN** 页面自动将该文档设为选中状态，输入框 placeholder 显示"正在针对「{filename}」提问"，所有问答请求携带该 `documentId`

#### Scenario: 清除文档绑定
- **WHEN** 用户在 QA 页面手动取消文档选择
- **THEN** URL 参数被清除，恢复为全局检索模式

### Requirement: 文档内容查看页
系统 SHALL 提供文档内容查看页（`/documents/{documentId}`），展示文档原始文本内容，支持从文档列表直接跳转。

#### Scenario: 点击查看按钮
- **WHEN** 用户点击某文档行的查看按钮（`visibility` 图标）
- **THEN** 系统跳转到 `/documents/{documentId}`

#### Scenario: 查看页展示文档内容
- **WHEN** 用户访问 `/documents/{documentId}`
- **THEN** 页面展示文档文件名、上传时间、文件大小等元信息，以及文档原始文本内容（`.txt`/`.md` 文件以适当格式渲染）

#### Scenario: 文档不存在
- **WHEN** 用户访问不存在的 `documentId`
- **THEN** 页面显示"文档不存在"提示，提供返回文档列表的链接

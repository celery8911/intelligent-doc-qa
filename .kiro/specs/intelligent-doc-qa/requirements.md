# 需求文档

## 简介

智能文档问答助手系统（intelligent-doc-qa）是一个基于 AI 的文档问答平台。用户可以上传多种格式的文档，通过自然语言提问获取精准答案，并支持多轮对话保持上下文连贯性。系统采用前后端分离架构，提供统一风格的 UI 界面，支持配置多种 AI 服务提供商，并可通过 Docker 镜像部署运行。

---

## 术语表

- **System**：智能文档问答助手系统整体
- **Document_Manager**：负责文档上传、解析、存储、查询和删除的后端模块
- **Parser**：负责将上传文档解析为可检索文本块的组件
- **Pretty_Printer**：负责将内部文档结构格式化输出为标准文本的组件
- **QA_Engine**：负责接收用户问题、检索相关文档片段并生成答案的核心模块
- **Conversation_Manager**：负责维护多轮对话上下文的组件
- **AI_Provider**：外部 AI 服务提供商（如 OpenAI、Claude、DeepSeek、本地模型等）
- **Config_Manager**：负责管理系统配置（包括 AI 服务提供商配置）的模块
- **Frontend**：基于 React 或 Vue 框架实现的前端应用
- **Backend**：基于 Python 或 Go 实现的后端服务
- **API**：前后端之间的 RESTful 接口
- **Document**：用户上传的文档文件，支持 TXT、Markdown（加分项：PDF、Word）格式
- **Chunk**：文档被切分后的文本片段，用于向量检索
- **Session**：一次多轮对话的会话上下文

---

## 需求列表

### 需求 1：文档上传与解析

**用户故事：** 作为用户，我希望能够上传 TXT 和 Markdown 格式的文档，以便系统能够解析并存储文档内容供后续问答使用。

#### 验收标准

1. WHEN 用户上传一个有效的 TXT 或 Markdown 文件，THE Document_Manager SHALL 将文件内容解析为若干 Chunk 并持久化存储。
2. WHEN 用户上传一个不支持格式的文件，THE Document_Manager SHALL 返回包含支持格式列表的错误提示信息。
3. WHEN 用户上传的文件大小超过 50MB，THE Document_Manager SHALL 拒绝上传并返回文件大小超限的错误信息。
4. WHEN 用户上传一个有效文档，THE Document_Manager SHALL 在 30 秒内完成解析并返回文档元数据（文档 ID、文件名、上传时间、文件大小）。
5. THE Parser SHALL 将文档切分为不超过 1000 个字符的 Chunk，相邻 Chunk 之间保留 100 个字符的重叠以保持语义连贯性。
6. THE Pretty_Printer SHALL 将已存储的 Chunk 序列格式化还原为与原始文档语义等价的文本。
7. FOR ALL 有效文档，经过解析后再通过 Pretty_Printer 输出，再次解析所得 Chunk 集合 SHALL 与首次解析结果语义等价（往返属性）。

---

### 需求 2：文档查询与删除

**用户故事：** 作为用户，我希望能够查看已上传的文档列表并删除不需要的文档，以便管理我的文档库。

#### 验收标准

1. THE Document_Manager SHALL 提供接口返回所有已上传文档的列表，包含文档 ID、文件名、上传时间和文件大小。
2. WHEN 用户请求删除一个存在的文档，THE Document_Manager SHALL 删除该文档及其所有关联的 Chunk 数据，并返回删除成功的确认信息。
3. WHEN 用户请求删除一个不存在的文档 ID，THE Document_Manager SHALL 返回文档不存在的错误信息。
4. WHEN 文档被成功删除后，THE QA_Engine SHALL 不再基于该文档的内容生成答案。

---

### 需求 3：文档问答

**用户故事：** 作为用户，我希望能够针对已上传的文档提出自然语言问题并获得准确答案，以便快速获取文档中的信息。

#### 验收标准

1. WHEN 用户提交一个问题，THE QA_Engine SHALL 从已存储的 Chunk 中检索与问题最相关的片段，并基于这些片段调用 AI_Provider 生成答案。
2. WHEN QA_Engine 生成答案时，THE QA_Engine SHALL 在答案中标注所引用的文档来源（文档名称）。
3. WHEN 用户提交的问题在已上传文档中无相关内容，THE QA_Engine SHALL 返回明确说明无法从现有文档中找到相关信息的提示，而非生成无依据的答案。
4. WHEN AI_Provider 调用失败，THE QA_Engine SHALL 返回包含错误原因的提示信息，并保留当前会话上下文。
5. WHEN 用户提交一个问题，THE QA_Engine SHALL 在 60 秒内返回答案或错误信息。

---

### 需求 4：多轮对话

**用户故事：** 作为用户，我希望能够在一次会话中进行多轮连续提问，系统能够理解上下文，以便进行深入的文档探讨。

#### 验收标准

1. THE Conversation_Manager SHALL 为每个对话会话维护一个包含历史问答记录的 Session 上下文。
2. WHEN 用户在同一 Session 中提交后续问题，THE QA_Engine SHALL 将 Session 历史记录作为上下文传递给 AI_Provider，以生成连贯的答案。
3. WHEN 用户创建新的 Session，THE Conversation_Manager SHALL 初始化一个空的上下文，不携带其他 Session 的历史记录。
4. THE Conversation_Manager SHALL 支持每个 Session 最多保留 50 轮对话历史记录；WHEN 历史记录超过 50 轮，THE Conversation_Manager SHALL 移除最早的记录以保持上限。
5. WHEN 用户请求删除一个 Session，THE Conversation_Manager SHALL 清除该 Session 的所有历史记录。

---

### 需求 5：AI 服务提供商配置

**用户故事：** 作为系统管理员，我希望能够配置不同的 AI 服务提供商，以便根据实际需求灵活切换 AI 后端。

#### 验收标准

1. THE Config_Manager SHALL 支持配置以下 AI 服务提供商类型：OpenAI、Claude、DeepSeek 以及兼容 OpenAI 接口的本地模型。
2. WHEN 管理员提交有效的 AI 服务提供商配置（包含提供商类型、API 地址、API Key、模型名称），THE Config_Manager SHALL 保存配置并返回保存成功的确认信息。
3. WHEN 管理员提交缺少必填字段的配置，THE Config_Manager SHALL 返回指明缺失字段的错误信息。
4. WHEN 管理员更新 AI 服务提供商配置后，THE QA_Engine SHALL 在下一次问答请求时使用新的配置。
5. THE Config_Manager SHALL 对存储的 API Key 进行加密存储，不在任何 API 响应中以明文返回 API Key。

---

### 需求 6：前端用户界面

**用户故事：** 作为用户，我希望拥有一个风格统一、体验良好的 Web 界面，以便方便地使用文档管理、问答和系统配置功能。

#### 验收标准

1. THE Frontend SHALL 提供文档管理页面，支持文档上传、文档列表展示和文档删除操作。
2. THE Frontend SHALL 提供 Agent 问答页面，支持创建新会话、发送问题、展示答案及来源引用、查看历史对话记录。
3. THE Frontend SHALL 提供系统配置页面，支持 AI 服务提供商的配置填写和保存。
4. WHEN 用户执行上传、删除、提问等操作时，THE Frontend SHALL 展示操作进行中的加载状态，直至操作完成或失败。
5. IF 后端 API 返回错误，THEN THE Frontend SHALL 以用户可理解的提示信息展示错误内容，而非展示原始错误码。
6. THE Frontend SHALL 在主流现代浏览器（Chrome、Firefox、Safari、Edge 最新版本）中正常运行。

---

### 需求 7：后端 API 接口

**用户故事：** 作为开发者，我希望后端提供规范的 RESTful API，以便前端和第三方客户端能够集成使用。

#### 验收标准

1. THE Backend SHALL 提供符合 RESTful 规范的 HTTP API，涵盖文档管理、问答和配置管理的所有功能。
2. THE API SHALL 使用 JSON 格式进行请求和响应的数据交换。
3. IF 请求参数不合法，THEN THE API SHALL 返回 HTTP 400 状态码及包含错误详情的 JSON 响应体。
4. THE Backend SHALL 提供 OpenAPI（Swagger）格式的接口文档，描述所有 API 端点、请求参数和响应结构。
5. THE Backend SHALL 为所有核心模块（Document_Manager、QA_Engine、Conversation_Manager、Config_Manager）提供单元测试，测试覆盖率不低于 70%。

---

### 需求 8：容器化部署

**用户故事：** 作为运维人员，我希望系统能够通过 Docker 镜像构建和运行，以便简化部署流程。

#### 验收标准

1. THE System SHALL 提供 Dockerfile 或 docker-compose.yml，支持通过单条命令构建可运行的 Docker 镜像。
2. WHEN 使用构建好的 Docker 镜像启动容器，THE System SHALL 在容器内正常提供前端页面访问和后端 API 服务。
3. THE System SHALL 支持通过环境变量注入运行时配置（如 AI_PROVIDER、API_KEY、MODEL_NAME 等），而非将敏感配置硬编码在镜像中。
4. THE System SHALL 提供包含构建步骤、环境变量说明和启动命令的部署文档。

---

### 需求 9：系统文档

**用户故事：** 作为开发者和用户，我希望系统提供完善的文档，以便理解系统架构、快速上手使用和进行二次开发。

#### 验收标准

1. THE System SHALL 提供架构设计文档，描述系统整体架构、核心模块职责及模块间交互关系。
2. THE System SHALL 提供用户使用文档，说明系统功能的操作步骤。
3. THE System SHALL 提供 API 接口文档（可通过 OpenAPI/Swagger 自动生成），描述所有接口的请求和响应格式。
4. THE System SHALL 提供 README 文件，包含项目简介、快速启动步骤和 GitHub 仓库地址。

---

### 需求 10（加分项）：扩展文档格式支持

**用户故事：** 作为用户，我希望能够上传 PDF 和 Word 格式的文档，以便处理更多类型的文档。

#### 验收标准

1. WHERE PDF 格式支持已启用，WHEN 用户上传有效的 PDF 文件，THE Document_Manager SHALL 提取 PDF 中的文本内容并解析为 Chunk。
2. WHERE Word 格式支持已启用，WHEN 用户上传有效的 .docx 文件，THE Document_Manager SHALL 提取 Word 文档中的文本内容并解析为 Chunk。
3. WHERE PDF 或 Word 格式支持已启用，IF 文件内容无法提取文本（如纯图片 PDF），THEN THE Document_Manager SHALL 返回说明文件内容无法解析的错误信息。

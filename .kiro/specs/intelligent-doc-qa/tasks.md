# 实现计划：智能文档问答助手系统

## 概述

基于 Better-T-Stack monorepo 架构，分阶段实现文档上传解析、向量检索问答、多轮对话、AI 提供商配置及前端界面。每个任务均可独立执行，并在完成后通过测试验证。

## 任务列表

- [x] 1. 搭建项目基础结构与数据库 Schema
  - 在 `apps/server/src/db/schema.ts` 中定义 Drizzle ORM Schema（documents、chunks、sessions、turns、config 五张表）
  - 配置 pgvector 扩展，为 chunks.embedding 字段创建 HNSW 索引
  - 编写 `docker-compose.yml`，包含 PostgreSQL（pgvector 镜像）、MinIO 服务
  - 配置 Drizzle 迁移脚本，确保 `drizzle-kit push` 可正常执行
  - 在 `apps/server/src/lib/minio.ts` 中初始化 MinIO 客户端
  - _需求：1.1, 2.1, 8.1_

- [x] 2. 实现 Parser 与 Pretty_Printer
  - [x] 2.1 实现 `apps/server/src/modules/parser.ts`
    - 按字符数滑动窗口切分（chunk_size=1000，overlap=100）
    - Markdown 文件优先在段落边界切分
    - 返回带 index 的 Chunk 数组
    - _需求：1.1, 1.5_

  - [ ]* 2.2 为 Parser 编写属性测试（属性 1）
    - **属性 1：文档解析产生非空 Chunk 集合**
    - **验证需求：1.1**
    - 使用 `fc.string({ minLength: 1 })` 生成任意非空文档内容
    - 断言 chunks.length > 0 且每个 chunk.content.length > 0

  - [ ]* 2.3 为 Parser 编写属性测试（属性 2）
    - **属性 2：Chunk 长度不变量**
    - **验证需求：1.5**
    - 使用 `fc.string({ minLength: 100 })` 生成文档内容
    - 断言所有 chunk.content.length ≤ 1000
    - 断言相邻 Chunk 末尾/开头 100 字符重叠

  - [x] 2.4 实现 `apps/server/src/modules/prettyPrinter.ts`
    - 将 Chunk 数组按 index 排序后拼接还原为文本
    - _需求：1.6_

  - [ ]* 2.5 为 Parser + Pretty_Printer 编写属性测试（属性 3）
    - **属性 3：解析往返属性**
    - **验证需求：1.6, 1.7**
    - 使用 `fc.string({ minLength: 1 })` 生成文档内容
    - 断言 `parse(prettyPrint(parse(doc)))` 与 `parse(doc)` 内容等价（忽略空白差异）

  - [ ]* 2.6 为 Parser 编写单元测试
    - 测试空文档、单字符文档、恰好 1000 字符文档、中文/emoji 字符
    - _需求：1.1, 1.5_

- [x] 3. 实现 Document_Manager
  - [x] 3.1 实现文档上传逻辑 `apps/server/src/modules/documentManager.ts`
    - 校验文件格式（.txt、.md、.pdf、.docx）和大小（≤ 50MB）
    - 上传原始文件到 MinIO，写入 documents 表元数据
    - 调用 Parser 切分 Chunk，调用 OpenAI Embedding API 生成向量
    - 批量写入 chunks 表（含 embedding 向量）
    - 使用数据库事务，解析失败时回滚
    - _需求：1.1, 1.2, 1.3, 1.4_

  - [ ]* 3.2 为 Document_Manager 编写属性测试（属性 4）
    - **属性 4：不支持格式被拒绝且包含格式列表**
    - **验证需求：1.2**
    - 使用 `fc.constantFrom('.exe', '.zip', '.jpg', '.png', '.mp4')` 生成非法扩展名
    - 断言返回错误且错误信息包含所有支持格式名称

  - [x] 3.3 实现文档列表与删除逻辑
    - `listDocuments()`：查询 documents 表返回元数据列表
    - `delete(documentId)`：事务删除 documents、chunks 记录及 MinIO 对象
    - 删除不存在文档时抛出 `TRPCError({ code: 'NOT_FOUND' })`
    - _需求：2.1, 2.2, 2.3_

  - [ ]* 3.4 为 Document_Manager 编写属性测试（属性 5）
    - **属性 5：文档列表与上传操作一致**
    - **验证需求：2.1**
    - 每次成功上传后断言列表长度恰好增加 1，且新文档元数据出现在列表中

  - [ ]* 3.5 为 Document_Manager 编写属性测试（属性 6）
    - **属性 6：删除后文档不可检索**
    - **验证需求：2.2, 2.4**
    - 断言删除后文档列表不含该 ID，chunks 表不含该文档的向量

  - [ ]* 3.6 为 Document_Manager 编写属性测试（属性 7）
    - **属性 7：删除不存在文档返回错误**
    - **验证需求：2.3**
    - 使用 `fc.uuid()` 生成随机 ID，断言返回错误且错误信息说明文档不存在

  - [ ]* 3.7 为 Document_Manager 编写单元测试
    - 测试文件大小恰好 50MB 的边界、MinIO 上传失败时的事务回滚
    - _需求：1.3, 1.4_

- [x] 4. 检查点 —— 确保所有测试通过
  - 确保所有测试通过，如有问题请向用户说明。

- [x] 5. 实现 Conversation_Manager
  - [x] 5.1 实现 `apps/server/src/modules/conversationManager.ts`
    - `createSession()`：插入 sessions 表，返回空 Session
    - `getHistory(sessionId)`：查询 turns 表按 turnIndex 排序返回
    - `appendTurn(sessionId, turn)`：插入 turns 表，超过 50 轮时删除最早记录
    - `deleteSession(sessionId)`：级联删除 sessions 及关联 turns
    - _需求：4.1, 4.3, 4.4, 4.5_

  - [ ]* 5.2 为 Conversation_Manager 编写属性测试（属性 10）
    - **属性 10：会话历史记录上限不变量**
    - **验证需求：4.4**
    - 使用 `fc.integer({ min: 51, max: 200 })` 生成追加轮数
    - 断言 `session.turns.length` 始终 ≤ 50，且保留的是最新记录

  - [ ]* 5.3 为 Conversation_Manager 编写属性测试（属性 11）
    - **属性 11：会话历史记录完整性与传递性**
    - **验证需求：4.1, 4.2**
    - 使用 `fc.array(turnArbitrary(), { maxLength: 50 })` 生成 Turn 序列
    - 断言 `getHistory` 返回与追加序列一致的记录

  - [ ]* 5.4 为 Conversation_Manager 编写单元测试
    - 测试新建会话为空（需求 4.3）、删除会话后不可访问（需求 4.5）
    - _需求：4.3, 4.5_

- [x] 6. 实现 Config_Manager
  - [x] 6.1 实现 `apps/server/src/modules/configManager.ts`
    - 使用 Node.js `crypto` 模块 AES-256-GCM 加密 API Key，密钥从环境变量读取
    - `saveProviderConfig(config)`：校验必填字段，加密 apiKey 后写入 config 表
    - `getProviderConfig()`：读取配置，返回脱敏（masked）的 apiKey
    - `getActiveProvider()`：解密 apiKey，实例化对应 AIProvider 返回
    - _需求：5.1, 5.2, 5.3, 5.5_

  - [ ]* 6.2 为 Config_Manager 编写属性测试（属性 12）
    - **属性 12：配置保存往返属性**
    - **验证需求：5.2, 5.4**
    - 使用 `providerConfigArbitrary()` 生成任意有效配置
    - 断言保存后读取的 providerType、apiBase、modelName 与原始值相同

  - [ ]* 6.3 为 Config_Manager 编写属性测试（属性 13）
    - **属性 13：缺少必填字段的配置被拒绝**
    - **验证需求：5.3**
    - 使用 `incompleteConfigArbitrary()` 生成缺少至少一个必填字段的配置
    - 断言返回错误且错误信息包含缺失字段名称

  - [ ]* 6.4 为 Config_Manager 编写属性测试（属性 14）
    - **属性 14：API Key 不以明文返回**
    - **验证需求：5.5**
    - 使用 `fc.string({ minLength: 8 })` 生成任意 API Key
    - 断言任意 API 端点的响应体中不包含原始 API Key 明文

  - [ ]* 6.5 为 Config_Manager 编写单元测试
    - 测试四种提供商类型均可保存、AES-256-GCM 加解密正确性
    - _需求：5.1, 5.5_

- [x] 7. 集成 Mastra 框架与实现 QA_Engine
  - [x] 7.1 初始化 Mastra 配置 `apps/server/src/lib/mastra.ts`
    - 安装 `@mastra/core` 依赖
    - 初始化 Mastra 实例，配置 pgvector 向量存储后端（连接字符串从环境变量读取）
    - 实现 `getMastraInstance(providerConfig)`：根据 `Config_Manager` 返回的配置动态构建 Mastra provider（支持 openai、claude、deepseek、compatible 四种类型）
    - _需求：5.1, 5.4_

  - [x] 7.2 实现 `apps/server/src/modules/qaEngine.ts`
    - `retrieve(question, topK=5)`：通过 Mastra RAG pipeline 生成问题 embedding，使用 pgvector `<=>` 余弦相似度检索 top-K Chunk
    - `generate(question, chunks, history)`：构建 prompt，通过 Mastra Agent 调用（将 Session 历史注入 Agent context）
    - `ask(question, sessionId)`：组合 retrieve + generate，成功后调用 `appendTurn`；AI 调用失败时不写入历史，抛出 TRPCError
    - 无相关内容时返回"无法从现有文档找到相关信息"提示
    - _需求：3.1, 3.2, 3.3, 3.4, 4.2_

  - [ ]* 7.3 为 QA_Engine 编写属性测试（属性 8）
    - **属性 8：答案包含来源引用**
    - **验证需求：3.2**
    - 断言成功响应的 sources 字段为非空列表，且每个文档名称对应系统中实际存在的文档

  - [ ]* 7.4 为 QA_Engine 编写属性测试（属性 9）
    - **属性 9：AI 调用失败时会话上下文不变**
    - **验证需求：3.4**
    - 模拟 AIProvider 抛出异常，断言会话历史记录与调用前完全相同

  - [ ]* 7.5 为 QA_Engine 编写单元测试
    - 测试无相关文档时的提示（需求 3.3）、AI 超时处理（需求 3.4）
    - _需求：3.3, 3.4_

- [x] 8. 检查点 —— 确保所有测试通过
  - 确保所有测试通过，如有问题请向用户说明。

- [x] 9. 实现 tRPC 路由层
  - [x] 9.1 实现 `apps/server/src/routers/documents.ts`
    - 暴露 `documents.upload`、`documents.list`、`documents.delete`、`documents.getById` 路由
    - 使用 Zod 校验输入参数，非法参数抛出 `TRPCError({ code: 'BAD_REQUEST' })`
    - _需求：1.1, 1.2, 1.3, 2.1, 2.2, 2.3, 7.3_

  - [x] 9.2 实现 `apps/server/src/routers/qa.ts`
    - 暴露 `qa.ask` 路由，60 秒超时处理
    - _需求：3.1, 3.5_

  - [x] 9.3 实现 `apps/server/src/routers/sessions.ts`
    - 暴露 `sessions.create`、`sessions.getHistory`、`sessions.delete` 路由
    - _需求：4.1, 4.3, 4.5_

  - [x] 9.4 实现 `apps/server/src/routers/config.ts`
    - 暴露 `config.getProvider`、`config.saveProvider` 路由
    - _需求：5.1, 5.2, 5.3_

  - [ ]* 9.5 为 API 层编写属性测试（属性 15）
    - **属性 15：API 响应为合法 JSON**
    - **验证需求：7.2**
    - 使用 `arbitraryRequest()` 生成任意请求，断言响应 Content-Type 为 `application/json` 且响应体可解析

  - [ ]* 9.6 为 API 层编写属性测试（属性 16）
    - **属性 16：非法请求返回 400**
    - **验证需求：7.3**
    - 使用 `invalidParamArbitrary()` 生成非法参数请求，断言返回 HTTP 400 且响应体包含错误描述字段

  - [ ]* 9.7 为 API 层编写集成测试
    - 测试所有 tRPC 路由端点可访问、OpenAPI 文档端点可访问
    - _需求：7.1, 7.4_

- [x] 10. 实现前端页面
  - [x] 10.1 实现文档管理页面 `apps/web/src/app/documents/page.tsx`
    - 文件上传组件（拖拽/点击），展示上传进度加载状态
    - 文档列表表格（文档名、上传时间、文件大小、删除按钮）
    - 删除操作确认对话框，操作失败时展示用户可读错误提示
    - _需求：6.1, 6.4, 6.5_

  - [x] 10.2 实现问答页面 `apps/web/src/app/qa/page.tsx`
    - 会话列表侧边栏（创建新会话、切换会话）
    - 对话消息流展示（问题/答案气泡、来源引用标签）
    - 问题输入框，提交时展示加载状态
    - 操作失败时展示用户可读错误提示
    - _需求：6.2, 6.4, 6.5_

  - [x] 10.3 实现配置页面 `apps/web/src/app/config/page.tsx`
    - 提供商类型选择（OpenAI/Claude/DeepSeek/本地模型）
    - API 地址、API Key（密码输入框）、模型名称输入
    - 保存按钮，展示保存中加载状态，成功/失败提示
    - _需求：6.3, 6.4, 6.5_

  - [x] 10.4 配置 tRPC 客户端 `apps/web/src/lib/trpc.ts`
    - 初始化 tRPC 客户端，连接后端服务
    - _需求：6.1, 6.2, 6.3_

- [x] 11. 容器化配置
  - [x] 11.1 编写 `apps/server/Dockerfile` 和 `apps/web/Dockerfile`
    - 多阶段构建，生产镜像最小化
    - _需求：8.1, 8.2_

  - [x] 11.2 完善 `docker-compose.yml`
    - 包含 web、server、postgres（pgvector）、minio 四个服务
    - 通过环境变量注入 `ENCRYPTION_KEY`、`OPENAI_API_KEY`、`MINIO_*` 等配置
    - _需求：8.1, 8.2, 8.3_

  - [x] 11.3 编写 `README.md`
    - 包含项目简介、快速启动步骤（`docker-compose up`）、环境变量说明
    - _需求：8.4, 9.4_

- [x] 12. 最终检查点 —— 确保所有测试通过
  - 确保所有测试通过，如有问题请向用户说明。

## 备注

- 标有 `*` 的子任务为可选测试任务，可跳过以加快 MVP 进度
- 每个任务均引用具体需求条款以保证可追溯性
- 检查点任务确保增量验证，避免问题积累
- 属性测试使用 fast-check，每个属性最少运行 100 次迭代（`{ numRuns: 100 }`）
- 单元测试与属性测试互补，前者验证具体示例，后者验证通用属性

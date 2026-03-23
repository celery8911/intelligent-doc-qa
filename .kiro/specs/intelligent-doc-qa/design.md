# 技术设计文档

## 概述

智能文档问答助手系统（intelligent-doc-qa）是一个基于 AI 的文档问答平台，采用 TypeScript 全栈架构。用户可上传 TXT、Markdown（可选 PDF/Word）格式的文档，通过自然语言提问获取精准答案，并支持多轮对话保持上下文连贯性。系统支持配置多种 AI 服务提供商（OpenAI、Claude、DeepSeek、本地兼容模型），并可通过 Docker 容器化部署。

### 核心设计目标

- **模块化**：Document_Manager、QA_Engine、Conversation_Manager、Config_Manager 职责清晰，互相解耦
- **可扩展**：AI 提供商通过统一接口抽象，新增提供商无需修改核心逻辑
- **可测试**：核心模块覆盖率 ≥ 70%，关键属性通过属性测试验证
- **可部署**：单条命令完成 Docker 构建与启动

---

## 架构

系统采用 Better-T-Stack monorepo 结构，分为 `apps/web`（Next.js 前端）和 `apps/server`（Hono 后端），通过 tRPC 实现端到端类型安全的 API 调用。存储层统一使用 PostgreSQL + pgvector，对象文件存储使用 MinIO。

```mermaid
graph TB
    subgraph Frontend["前端 (Next.js / apps/web)"]
        DocPage["文档管理页"]
        QAPage["问答页"]
        ConfigPage["配置页"]
    end

    subgraph Backend["后端 (Hono / apps/server)"]
        tRPCRouter["tRPC Router"]

        DocMgr["Document_Manager"]
        Parser["Parser"]
        PrettyPrinter["Pretty_Printer"]
        QAEngine["QA_Engine"]
        ConvMgr["Conversation_Manager"]
        CfgMgr["Config_Manager"]
    end

    subgraph Storage["存储层"]
        PG["PostgreSQL + pgvector\n(元数据 / 会话历史 / 配置 / 向量)"]
        MinIO["MinIO\n(原始文档文件 S3 兼容)"]
    end

    subgraph Mastra["Mastra 框架"]
        MastraRAG["RAG Pipeline\n(Embedding + 向量检索)"]
        MastraAgent["Agent\n(多轮对话上下文)"]
        subgraph AIProviders["AI 服务提供商（统一管理）"]
            OpenAI["OpenAI"]
            Claude["Claude"]
            DeepSeek["DeepSeek"]
            LocalModel["本地模型\n(OpenAI 兼容)"]
        end
    end

    Frontend -->|tRPC| tRPCRouter
    tRPCRouter --> DocMgr
    tRPCRouter --> QAEngine
    tRPCRouter --> ConvMgr
    tRPCRouter --> CfgMgr

    DocMgr --> Parser
    DocMgr --> PrettyPrinter
    DocMgr --> PG
    DocMgr --> MinIO

    ConvMgr --> PG
    CfgMgr --> PG

    QAEngine --> PG
    QAEngine --> CfgMgr
    QAEngine --> Mastra
    MastraRAG --> PG
    MastraAgent --> AIProviders
```

### 技术选型

| 层次 | 技术 | 理由 |
|------|------|------|
| 脚手架 | Better-T-Stack (monorepo) | 统一 TypeScript 全栈，apps/web + apps/server 结构清晰 |
| 前端框架 | Next.js + TypeScript + shadcn/ui | 生态成熟，SSR/SSG 支持，组件库开箱即用 |
| 后端框架 | Hono + TypeScript | 轻量高性能，Edge 兼容，与 tRPC 集成良好 |
| API 层 | tRPC | 端到端类型安全，无需手写 API 类型定义 |
| ORM | Drizzle ORM | TypeScript 原生，类型安全，与 PostgreSQL 集成优秀 |
| 关系+向量存储 | PostgreSQL + pgvector | 统一存储，向量检索直接用 `<=>` 余弦相似度操作符 |
| 对象存储 | MinIO | S3 兼容，本地可自托管，替代本地磁盘存储 |
| Embedding 模型 | OpenAI text-embedding-3-small | 高质量向量，API 调用简单，1536 维 |
| AI 框架 | Mastra | TypeScript 原生 AI 框架，内置 RAG pipeline、多 provider 支持、pgvector 集成 |
| 单元测试 | Vitest | 与 TypeScript/Vite 生态无缝集成 |
| 属性测试 | fast-check | TypeScript 原生属性测试库，功能完整 |
| 容器化 | Docker + docker-compose | 包含 PostgreSQL、pgvector、MinIO 服务 |

---

## 组件与接口

### Document_Manager

负责文档的上传、解析、存储、查询和删除。

**tRPC 路由：**
```
documents.upload        上传文档
documents.list          获取文档列表
documents.delete        删除文档
documents.getById       获取文档详情
```

**内部接口：**
```typescript
interface DocumentManager {
  upload(file: File): Promise<DocumentMeta>;
  listDocuments(): Promise<DocumentMeta[]>;
  delete(documentId: string): Promise<void>;
  getChunks(documentId: string): Promise<Chunk[]>;
}
```

### Parser

将文档原始内容切分为 Chunk 序列。

```typescript
interface Parser {
  parse(content: string, docType: DocType): Promise<Chunk[]>;
  // chunk_size=1000, overlap=100
}
```

切分策略：按字符数滑动窗口切分，保留 100 字符重叠；Markdown 文件优先在段落边界切分。

### Pretty_Printer

将 Chunk 序列还原为语义等价的文本。

```typescript
interface PrettyPrinter {
  print(chunks: Chunk[]): string;
}
```

### QA_Engine

检索相关 Chunk 并通过 Mastra Agent 生成答案。

**tRPC 路由：**
```
qa.ask
```

```typescript
interface QAEngine {
  ask(question: string, sessionId: string): Promise<QAResponse>;
  retrieve(question: string, topK?: number): Promise<Chunk[]>;
  generate(question: string, chunks: Chunk[], history: Turn[]): Promise<string>;
}
```

`retrieve` 步骤通过 Mastra RAG pipeline 执行：使用 Mastra 内置的 embedding 工具生成问题向量，再通过 pgvector 余弦相似度检索 top-K Chunk：

```sql
SELECT * FROM chunks
ORDER BY embedding <=> $1
LIMIT $2;
```

`generate` 步骤通过 Mastra Agent 调用：Agent 持有对话上下文，根据 `Config_Manager` 提供的 provider 配置（providerType、apiBase、apiKey、modelName）动态路由到对应的 AI 服务提供商（OpenAI、Claude、DeepSeek、本地兼容模型），无需手写各 Provider 类。

### Conversation_Manager

维护多轮对话 Session 上下文。

**tRPC 路由：**
```
sessions.create         创建新会话
sessions.getHistory     获取会话历史
sessions.delete         删除会话
```

```typescript
interface ConversationManager {
  createSession(): Promise<Session>;
  getHistory(sessionId: string): Promise<Turn[]>;
  appendTurn(sessionId: string, turn: Turn): Promise<void>;
  deleteSession(sessionId: string): Promise<void>;
  // 超过 50 轮时自动移除最早记录
}
```

### Config_Manager

管理 AI 服务提供商配置，API Key 使用 Node.js crypto 模块（AES-256-GCM）加密存储。

**tRPC 路由：**
```
config.getProvider      获取当前配置（不返回明文 Key）
config.saveProvider     保存配置
```

```typescript
interface ConfigManager {
  saveProviderConfig(config: ProviderConfig): Promise<void>;
  getProviderConfig(): Promise<ProviderConfigMasked>;
  getActiveProvider(): Promise<AIProvider>; // 供 QA_Engine 调用
}
```

### Mastra 集成

系统使用 `@mastra/core` 统一管理 AI provider 和 RAG pipeline，替代手写各 Provider 类的方式。

```typescript
import { Mastra } from '@mastra/core';

// 初始化 Mastra 实例，provider 配置从 Config_Manager 动态读取
const mastra = new Mastra({
  providers: { /* openai / claude / deepseek / compatible */ },
  vectors: { pgvector: { connectionString: process.env.DATABASE_URL } },
});
```

**职责划分：**

- **RAG pipeline**：使用 Mastra 内置 RAG 工具处理文档 embedding 生成与向量检索，向量存储后端为 pgvector
- **Agent**：使用 Mastra Agent 处理多轮对话上下文，将 `Conversation_Manager` 维护的 Session 历史注入 Agent memory
- **多 provider 切换**：通过 Mastra provider 配置实现，支持 OpenAI、Claude、DeepSeek 及兼容 OpenAI 接口的本地模型，切换时只需更新 `Config_Manager` 中的配置，无需修改业务逻辑

---

## 数据模型

### DocumentMeta（文档元数据）

```typescript
interface DocumentMeta {
  documentId: string;     // UUID
  filename: string;       // 原始文件名
  uploadTime: Date;       // 上传时间 (UTC)
  fileSize: number;       // 字节数
  docType: DocType;       // 'txt' | 'markdown' | 'pdf' | 'word'
  chunkCount: number;     // 切分后 Chunk 数量
  storageKey: string;     // MinIO 对象键
}
```

### Chunk（文本片段）

```typescript
interface Chunk {
  chunkId: string;        // UUID
  documentId: string;     // 所属文档 ID
  content: string;        // 文本内容，≤ 1000 字符
  index: number;          // 在文档中的顺序索引
  embedding: number[];    // 向量表示（存储于 pgvector）
}
```

### Session（对话会话）

```typescript
interface Session {
  sessionId: string;      // UUID
  createdAt: Date;
  turns: Turn[];          // 最多 50 轮，超出时移除最早记录
}
```

### Turn（单轮对话）

```typescript
interface Turn {
  turnId: string;
  question: string;
  answer: string;
  sources: string[];      // 引用的文档名称列表
  timestamp: Date;
}
```

### ProviderConfig（AI 提供商配置）

```typescript
interface ProviderConfig {
  providerType: 'openai' | 'claude' | 'deepseek' | 'compatible';
  apiBase: string;        // API 地址
  apiKey: string;         // AES-256-GCM 加密存储，响应中脱敏
  modelName: string;      // 模型名称
}
```

### API 响应结构

所有 tRPC 调用通过类型安全的返回值传递数据，错误通过 `TRPCError` 抛出：

```typescript
// 成功响应直接返回数据类型
// 错误通过 TRPCError 抛出，前端通过 error.message 获取描述
throw new TRPCError({
  code: 'NOT_FOUND',
  message: '文档 ID xxx 不存在',
});
```

HTTP 兼容层（供第三方客户端使用）仍遵循统一 JSON 结构：

```json
{
  "success": true,
  "data": { ... },
  "error": null
}
```

### Drizzle ORM Schema（PostgreSQL）

```typescript
// apps/server/src/db/schema.ts
import { pgTable, text, integer, timestamp, vector, index } from 'drizzle-orm/pg-core';

export const documents = pgTable('documents', {
  documentId: text('document_id').primaryKey(),
  filename:   text('filename').notNull(),
  uploadTime: timestamp('upload_time').notNull(),
  fileSize:   integer('file_size').notNull(),
  docType:    text('doc_type').notNull(),
  chunkCount: integer('chunk_count').notNull(),
  storageKey: text('storage_key').notNull(),
});

export const chunks = pgTable('chunks', {
  chunkId:    text('chunk_id').primaryKey(),
  documentId: text('document_id').notNull().references(() => documents.documentId, { onDelete: 'cascade' }),
  content:    text('content').notNull(),
  index:      integer('index').notNull(),
  embedding:  vector('embedding', { dimensions: 1536 }),
}, (table) => ({
  embeddingIdx: index('chunks_embedding_idx').using('hnsw', table.embedding.op('vector_cosine_ops')),
}));

export const sessions = pgTable('sessions', {
  sessionId: text('session_id').primaryKey(),
  createdAt: timestamp('created_at').notNull(),
});

export const turns = pgTable('turns', {
  turnId:     text('turn_id').primaryKey(),
  sessionId:  text('session_id').notNull().references(() => sessions.sessionId, { onDelete: 'cascade' }),
  question:   text('question').notNull(),
  answer:     text('answer').notNull(),
  sources:    text('sources').notNull(), // JSON 数组
  timestamp:  timestamp('timestamp').notNull(),
  turnIndex:  integer('turn_index').notNull(),
});

export const config = pgTable('config', {
  key:   text('key').primaryKey(),
  value: text('value').notNull(), // JSON，API Key 字段 AES-256-GCM 加密
});
```

---

## 正确性属性

*属性（Property）是在系统所有有效执行中都应成立的特征或行为——本质上是对系统应做什么的形式化陈述。属性是人类可读规范与机器可验证正确性保证之间的桥梁。*

### 属性 1：文档解析产生非空 Chunk 集合

*对于任意* 有效的 TXT 或 Markdown 文档内容（非空字符串），经 Parser 解析后，所得 Chunk 列表长度应大于 0，且每个 Chunk 的内容长度应大于 0。

**验证需求：1.1**

---

### 属性 2：Chunk 长度不变量

*对于任意* 文档内容，经 Parser 解析后，所有 Chunk 的字符长度均不超过 1000；且对于文档中任意相邻两个 Chunk（索引 i 和 i+1），Chunk[i] 的末尾 100 个字符应与 Chunk[i+1] 的开头 100 个字符相同（重叠不变量）。

**验证需求：1.5**

---

### 属性 3：解析往返属性

*对于任意* 有效文档，将其解析为 Chunk 序列，再通过 Pretty_Printer 还原为文本，再次解析所得 Chunk 集合的内容应与首次解析结果等价（忽略空白差异）。即 `parse(prettyPrint(parse(doc)))` ≡ `parse(doc)`。

**验证需求：1.6, 1.7**

---

### 属性 4：不支持格式被拒绝且包含格式列表

*对于任意* 扩展名不在支持列表（.txt, .md, .pdf, .docx）中的文件，Document_Manager 应返回错误响应，且错误信息中应包含所有支持的格式名称。

**验证需求：1.2**

---

### 属性 5：文档列表与上传操作一致

*对于任意* 初始文档集合，每次成功上传一个新文档后，文档列表长度应恰好增加 1，且新文档的元数据（文档 ID、文件名、文件大小）应出现在列表中。

**验证需求：2.1**

---

### 属性 6：删除后文档不可检索

*对于任意* 已存在的文档，成功删除后：(a) 文档列表中不再包含该文档 ID；(b) 向量存储中不再包含该文档的任何 Chunk；(c) 对任意问题的检索结果中不再出现该文档的内容。

**验证需求：2.2, 2.4**

---

### 属性 7：删除不存在文档返回错误

*对于任意* 不存在于系统中的文档 ID（随机 UUID），删除请求应返回错误响应，且错误信息应说明文档不存在。

**验证需求：2.3**

---

### 属性 8：答案包含来源引用

*对于任意* 成功生成的问答响应，响应中的 sources 字段应为非空列表，且列表中的每个文档名称应对应系统中实际存在的已上传文档。

**验证需求：3.2**

---

### 属性 9：AI 调用失败时会话上下文不变

*对于任意* 会话，当 AI_Provider 调用失败时，该会话的历史记录（Turn 列表）应与调用前完全相同，即失败的问答不应被追加到历史记录中。

**验证需求：3.4**

---

### 属性 10：会话历史记录上限不变量

*对于任意* 会话，无论追加多少轮对话，`session.turns.length` 始终 ≤ 50；当超过 50 轮时，保留的应是最新的 50 轮（最早的记录被移除）。

**验证需求：4.4**

---

### 属性 11：会话历史记录完整性与传递性

*对于任意* 会话和追加的 Turn 序列，通过 `getHistory` 检索到的历史记录应与追加的 Turn 序列一致（在上限范围内）；且 QA_Engine 调用 AI_Provider 时传入的 history 参数应包含该会话的完整历史记录。

**验证需求：4.1, 4.2**

---

### 属性 12：配置保存往返属性

*对于任意* 有效的 ProviderConfig（包含所有必填字段），保存后通过 `getProviderConfig` 读取，应得到相同的 providerType、apiBase 和 modelName；且 QA_Engine 在下一次请求时应使用新配置的提供商。

**验证需求：5.2, 5.4**

---

### 属性 13：缺少必填字段的配置被拒绝

*对于任意* 缺少至少一个必填字段（providerType、apiBase、apiKey、modelName）的配置请求，Config_Manager 应返回错误响应，且错误信息中应包含缺失字段的名称。

**验证需求：5.3**

---

### 属性 14：API Key 不以明文返回

*对于任意* 包含 API Key 的配置，保存后通过任意 API 端点获取的响应体中，不应包含原始 API Key 的明文字符串。

**验证需求：5.5**

---

### 属性 15：API 响应为合法 JSON

*对于任意* 发送到后端 API 的请求（无论参数是否合法），响应的 Content-Type 应为 `application/json`，且响应体应为可解析的合法 JSON。

**验证需求：7.2**

---

### 属性 16：非法请求返回 400

*对于任意* 包含非法参数的 API 请求（如缺少必填字段、类型错误、超出范围的值），后端应返回 HTTP 400 状态码，且响应体中应包含描述错误原因的字段。

**验证需求：7.3**

---

## 错误处理

### 错误分类与处理策略

| 错误类型 | 场景 | 处理方式 | HTTP 状态码 / tRPC 错误码 |
|---------|------|---------|------------|
| 文件格式不支持 | 上传非 TXT/MD/PDF/DOCX 文件 | 返回支持格式列表 | 400 / BAD_REQUEST |
| 文件过大 | 上传超过 50MB 的文件 | 返回大小限制说明 | 400 / BAD_REQUEST |
| 文档不存在 | 删除/查询不存在的文档 ID | 返回文档不存在错误 | 404 / NOT_FOUND |
| 会话不存在 | 操作不存在的 Session ID | 返回会话不存在错误 | 404 / NOT_FOUND |
| 配置缺失字段 | 提交不完整的 AI 配置 | 返回缺失字段列表 | 400 / BAD_REQUEST |
| AI 提供商调用失败 | 网络超时、API Key 无效等 | 返回错误原因，保留会话上下文 | 502 / INTERNAL_SERVER_ERROR |
| 无相关文档内容 | 问题与文档无关 | 返回"无法从现有文档找到相关信息"提示 | 200 / 正常返回 |
| 内部服务器错误 | 未预期异常 | 返回通用错误信息，记录详细日志 | 500 / INTERNAL_SERVER_ERROR |

### 错误响应格式

tRPC 错误通过 `TRPCError` 抛出，前端通过 `error.message` 展示用户友好提示：

```typescript
throw new TRPCError({
  code: 'NOT_FOUND',
  message: '文档 ID xxx 不存在',
});
```

HTTP 兼容层统一错误格式：

```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "ERROR_CODE",
    "message": "用户可读的错误描述",
    "details": {}
  }
}
```

### 关键错误处理细节

- **AI 调用失败**：QA_Engine 捕获所有 AIProvider 异常，不将失败的 Turn 写入会话历史，抛出 `TRPCError` 返回错误原因
- **文档解析失败**：Parser 异常时通过数据库事务回滚已写入的 Chunk，确保不存在部分解析的文档
- **并发删除**：使用 Drizzle ORM 事务确保文档元数据、Chunk 和 MinIO 对象的原子性删除
- **API Key 加密**：使用 Node.js `crypto` 模块 AES-256-GCM 加密，密钥从环境变量读取，不硬编码

---

## 测试策略

### 双轨测试方法

系统采用单元测试与属性测试相结合的方式，两者互补：

- **单元测试**：验证具体示例、边界条件和错误场景
- **属性测试**：验证对所有输入都成立的通用属性

### 属性测试配置

- 使用 **fast-check**（TypeScript 属性测试库）
- 每个属性测试最少运行 **100 次迭代**（通过 `{ numRuns: 100 }` 配置）
- 每个属性测试必须通过注释标注对应的设计属性：
  ```typescript
  // Feature: intelligent-doc-qa, Property 3: 解析往返属性
  it('parse roundtrip', () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1 }), (content) => {
        const chunks = parse(content, 'txt');
        const restored = prettyPrint(chunks);
        const rechunked = parse(restored, 'txt');
        return chunksEquivalent(chunks, rechunked);
      }),
      { numRuns: 100 }
    );
  });
  ```

### 属性测试列表

每个正确性属性对应一个属性测试：

| 属性 | 测试函数 | fast-check 生成器策略 |
|------|---------|-----------|
| 属性 1：Chunk 非空 | `test_parse_produces_chunks` | `fc.string({ minLength: 1 })` |
| 属性 2：Chunk 长度不变量 | `test_chunk_size_invariant` | `fc.string({ minLength: 100 })` |
| 属性 3：解析往返 | `test_parse_roundtrip` | `fc.string({ minLength: 1 })` |
| 属性 4：不支持格式被拒绝 | `test_unsupported_format_rejected` | `fc.constantFrom('.exe', '.zip', '.jpg', '.png', '.mp4')` |
| 属性 5：文档列表一致性 | `test_upload_grows_list` | `fc.array(fc.string({ minLength: 1 }), { minLength: 1 })` |
| 属性 6：删除后不可检索 | `test_delete_removes_chunks` | `fc.string({ minLength: 1 })` |
| 属性 7：删除不存在文档 | `test_delete_nonexistent` | `fc.uuid()` |
| 属性 8：答案包含来源 | `test_answer_has_sources` | `fc.string({ minLength: 1 })` |
| 属性 9：失败不修改会话 | `test_ai_failure_preserves_session` | `fc.array(turnArbitrary())` |
| 属性 10：会话上限不变量 | `test_session_history_limit` | `fc.integer({ min: 51, max: 200 })` |
| 属性 11：历史记录完整性 | `test_history_completeness` | `fc.array(turnArbitrary(), { maxLength: 50 })` |
| 属性 12：配置往返 | `test_config_roundtrip` | `providerConfigArbitrary()` |
| 属性 13：缺字段配置被拒 | `test_incomplete_config_rejected` | `incompleteConfigArbitrary()` |
| 属性 14：API Key 不明文 | `test_api_key_not_exposed` | `fc.string({ minLength: 8 })` |
| 属性 15：响应为合法 JSON | `test_response_is_json` | `arbitraryRequest()` |
| 属性 16：非法请求返回 400 | `test_invalid_request_returns_400` | `invalidParamArbitrary()` |

### 单元测试重点

单元测试聚焦于具体示例和边界条件，避免与属性测试重复：

- **Parser**：空文档、单字符文档、恰好 1000 字符的文档、多语言字符（中文、emoji）
- **Document_Manager**：文件大小恰好 50MB 的边界、MinIO 上传失败回滚
- **QA_Engine**：无相关文档时的提示（需求 3.3）、AI 超时处理
- **Conversation_Manager**：新建会话为空（需求 4.3）、删除会话后不可访问（需求 4.5）
- **Config_Manager**：所有四种提供商类型均可保存（需求 5.1）、AES-256-GCM 加解密正确性
- **API 集成**：tRPC 路由端点可访问、OpenAPI 文档端点可访问（需求 7.4）

### 测试覆盖率目标

核心模块（Document_Manager、QA_Engine、Conversation_Manager、Config_Manager）测试覆盖率 ≥ 70%，通过 Vitest 的 `--coverage` 选项在 CI 中强制检查。

### 测试目录结构

```
apps/server/
└── src/
    └── __tests__/
        ├── unit/
        │   ├── parser.test.ts
        │   ├── prettyPrinter.test.ts
        │   ├── documentManager.test.ts
        │   ├── qaEngine.test.ts
        │   ├── conversationManager.test.ts
        │   └── configManager.test.ts
        ├── property/
        │   ├── parser.property.test.ts
        │   ├── document.property.test.ts
        │   ├── qa.property.test.ts
        │   ├── session.property.test.ts
        │   ├── config.property.test.ts
        │   └── api.property.test.ts
        └── integration/
            ├── api.integration.test.ts
            └── docker.integration.test.ts
```

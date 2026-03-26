# intelligent-doc-qa

一个基于 RAG（检索增强生成）技术的智能文档问答系统，采用 TypeScript 全栈开发，结合 Monorepo 架构与现代化工程实践。

系统支持上传 TXT / Markdown 文档，通过 PostgreSQL + pgvector 实现高性能向量检索，使用 LLM 进行智能意图分类（检索/总结/闲聊），提供精准的文档问答能力。支持多轮对话、上下文理解、多 AI 提供商切换（OpenAI / Claude / DeepSeek / 本地模型），并采用 AES-256-GCM 加密保护敏感信息。

技术栈涵盖 Next.js 15、Hono、tRPC、Drizzle ORM、Vercel AI SDK 等现代化工具链，配合 Turborepo + pnpm workspaces 实现高效的 Monorepo 管理，具备完整的类型安全、测试覆盖、容器化部署等特性。

## 🎯 项目特点

### 技术架构

- **💎 TypeScript 全栈工程**：前后端 100% TypeScript，从数据库 Schema 到 UI 组件全链路类型安全
- **🏗️ 现代化 Monorepo 架构**：采用 Turborepo + pnpm workspaces，实现代码复用与高效构建
- **🔒 端到端类型安全**：TypeScript + tRPC 全栈类型推导，消除前后端接口不一致问题
- **🧠 智能意图分类**：基于 LLM 的意图识别系统，自动将问题路由到检索/总结/闲聊流程
- **🔍 高性能向量检索**：PostgreSQL + pgvector 实现毫秒级语义搜索，支持大规模文档库
- **🔄 多 AI 提供商支持**：统一接口适配 OpenAI、Claude、DeepSeek、本地模型，灵活切换
- **🔐 企业级安全设计**：AES-256-GCM 加密存储敏感信息，符合数据安全最佳实践
- **⚡ 实时流式响应**：基于 Vercel AI SDK 的流式输出，提升用户体验

### 工程实践

- **📦 模块化设计**：业务逻辑、数据层、UI 组件完全解耦，易于维护和扩展
- **🎨 统一代码风格**：Biome 统一格式化与 Lint，配合 Husky Git Hooks 强制执行
- **🧪 测试驱动开发**：Vitest 单元测试覆盖核心业务逻辑
- **🐳 容器化部署**：Docker Compose 一键启动，支持本地开发与生产部署
- **📊 类型安全的环境变量**：Zod 校验环境配置，避免运行时错误
- **🔧 开发体验优化**：热重载、类型提示、错误追踪完整支持

### 业务特色

- **智能上下文理解**：多轮对话保持上下文，支持追问与澄清
- **灵活文档管理**：支持多文档上传、删除、选择性问答
- **自适应回答策略**：根据文档内容和问题类型动态调整回答方式
- **透明引用溯源**：回答附带原文引用，可追溯信息来源

## ✨ 核心功能

- 📄 **文档管理**：支持 TXT、Markdown 文档上传与管理
- 🤖 **智能问答**：基于向量检索的精准文档问答
- 🎯 **意图分类**：自动识别问题类型（检索/总结/闲聊），智能路由
- 💬 **多轮对话**：支持上下文关联的连续对话
- 🔄 **多 AI 提供商**：支持 OpenAI、Claude、DeepSeek、本地模型
- 🔐 **安全加密**：API Key 使用 AES-256-GCM 加密存储
- 🎨 **现代 UI**：基于 shadcn/ui 的精美界面

## 技术栈

- **前端**：Next.js 15 + TypeScript + shadcn/ui + TanStack Query
- **后端**：Hono + TypeScript + tRPC
- **数据库**：PostgreSQL + pgvector（向量检索）
- **ORM**：Drizzle ORM
- **对象存储**：MinIO（S3 兼容）
- **AI SDK**：Vercel AI SDK（支持 OpenAI、Claude、DeepSeek、本地模型）
- **向量化**：OpenAI Embeddings (text-embedding-3-small)
- **Monorepo**：Turborepo + pnpm workspaces
- **代码质量**：Biome (格式化 + Lint) + Husky (Git Hooks)

## 快速启动（Docker）

### 1. 准备环境变量

```bash
cp .env.example .env
```

编辑 `.env`，至少设置以下必填项：

```bash
# 生成 ENCRYPTION_KEY（32 字节 hex）
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 2. 启动所有服务

```bash
docker compose up -d
```

首次启动会自动构建镜像，包含 PostgreSQL、MinIO、后端服务和前端应用。

### 3. 访问应用

| 服务 | 地址 |
|------|------|
| 前端应用 | http://localhost:3001 |
| 后端 API | http://localhost:3000 |
| MinIO 控制台 | http://localhost:9001 |

### 4. 配置 AI 提供商

打开 http://localhost:3001/config，填写 AI 服务提供商信息：

#### AI Orchestration（聊天配置）

1. 选择 AI 提供商（OpenAI / Claude / DeepSeek / 本地模型）
2. 填写 API Endpoint URL
3. 填写 Secret API Key
4. 填写 Model Version

#### Embedding Configuration（文档向量化配置）

为了控制文档向量化成本，建议配置您自己的 Embedding API Key：

1. 填写 API Endpoint URL（通常为 `https://api.openai.com/v1`）
2. 填写 Secret API Key（您的 OpenAI API Key）
3. 填写 Model Version（默认 `text-embedding-3-small`）

**说明**：
- 配置后，文档上传时将使用您的 API Key 进行向量化
- 必须配置才能使用文档上传功能

5. 点击 Save Changes

### 停止服务

```bash
docker compose down
```

清除数据卷（慎用）：

```bash
docker compose down -v
```

## 环境变量说明

项目支持两种开发/部署方式，使用不同的环境变量文件：

### 方式 1：Docker Compose（推荐用于生产部署）

使用 `docker compose up -d` 启动所有服务（包括前后端应用）。

**环境变量文件**：根目录 `.env`

```bash
cp .env.example .env
# 编辑 .env，填写必填项
```

| 变量 | 必填 | 默认值 | 说明 |
|------|------|--------|------|
| `ENCRYPTION_KEY` | ✅ | — | 32 字节 hex，用于 AES-256-GCM 加密 API Key |
| `POSTGRES_PASSWORD` | — | `password` | PostgreSQL 密码 |
| `MINIO_ROOT_USER` | — | `minioadmin` | MinIO 访问密钥 |
| `MINIO_ROOT_PASSWORD` | — | `minioadmin` | MinIO 密钥 |
| `MINIO_BUCKET` | — | `intelligent-doc-qa` | MinIO 存储桶名称 |

### 方式 2：本地开发（推荐用于开发调试）

使用 `pnpm dev` 在本地运行前后端，只用 Docker 启动数据库和 MinIO。

**启动命令**：
```bash
# 1. 启动数据库和对象存储（Docker）
docker compose up -d postgres minio

# 2. 启动前后端开发服务器（本地 Node.js）
pnpm dev
```

**环境变量文件**：
- `apps/server/.env` - 后端配置
- `apps/web/.env` - 前端配置

```bash
# 1. 配置后端
cp apps/server/.env.example apps/server/.env
# 编辑 apps/server/.env，填写 ENCRYPTION_KEY

# 2. 配置前端（通常不需要修改）
cp apps/web/.env.example apps/web/.env
```

**后端配置项**（`apps/server/.env`）：
- `DATABASE_URL`：PostgreSQL 连接字符串（指向本地 Docker 容器）
- `MINIO_ENDPOINT`：MinIO 服务地址（`localhost:9000`）
- `ENCRYPTION_KEY`：加密密钥（32 字节 hex）
- `CORS_ORIGIN`：允许的前端域名（`http://localhost:3001`）

**前端配置项**（`apps/web/.env`）：
- `NEXT_PUBLIC_SERVER_URL`：后端 API 地址（`http://localhost:3000`）

### 如何选择？

- **Docker Compose**：适合一键部署、生产环境、演示
- **本地开发**：适合开发调试、热重载、快速迭代

## 本地开发

### 前置条件

- Node.js 22+
- pnpm 10+
- Docker（用于启动 PostgreSQL 和 MinIO）

### 1. 安装依赖

```bash
pnpm install
```

### 2. 启动基础服务

```bash
# 只启动 PostgreSQL + MinIO（不启动前后端应用）
docker compose up -d postgres minio
```

### 3. 配置环境变量

```bash
cp apps/server/.env.example apps/server/.env
```

编辑 `apps/server/.env`，填写必填项（`ENCRYPTION_KEY`）。

### 4. 初始化数据库

```bash
pnpm run db:push
```

### 5. 启动开发服务器

```bash
pnpm run dev
```

- 前端：http://localhost:3001
- 后端：http://localhost:3000

## 项目结构

```
intelligent-doc-qa/
├── apps/
│   ├── web/              # 前端应用（Next.js）
│   │   └── Dockerfile
│   └── server/           # 后端服务（Hono + tRPC）
│       └── Dockerfile
├── packages/
│   ├── api/              # 业务逻辑模块（Document_Manager、QA_Engine 等）
│   ├── db/               # Drizzle ORM Schema 与迁移
│   ├── env/              # 环境变量类型安全封装
│   ├── ui/               # 共享 shadcn/ui 组件
│   └── config/           # 共享 TypeScript 配置
├── docker-compose.yml    # 完整服务编排
└── .env.example          # 环境变量模板
```

## 可用脚本

```bash
pnpm run dev          # 启动所有服务（开发模式）
pnpm run build        # 构建所有应用
pnpm run check-types  # TypeScript 类型检查
pnpm run db:push      # 推送 Schema 变更到数据库
pnpm run db:studio    # 打开 Drizzle Studio
pnpm run check        # Biome 格式化与 lint
```

## 系统架构

### 整体架构图

```
┌─────────────────────────────────────────────────────────────────┐
│                         Frontend (Next.js)                       │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │ Document Mgmt│  │  Chat UI     │  │  Config Console      │  │
│  │   Upload     │  │  Streaming   │  │  Provider Settings   │  │
│  └──────┬───────┘  └──────┬───────┘  └──────────┬───────────┘  │
│         │                 │                      │               │
│         └─────────────────┴──────────────────────┘               │
│                           │                                      │
│                    tRPC + HTTP Stream                            │
└───────────────────────────┼──────────────────────────────────────┘
                            │
┌───────────────────────────┼──────────────────────────────────────┐
│                    Backend (Hono + tRPC)                         │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │              Business Logic (packages/api)               │    │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │    │
│  │  │   Document   │  │  QA Engine   │  │    Config    │  │    │
│  │  │   Manager    │  │  - Intent    │  │   Manager    │  │    │
│  │  │              │  │  - Retrieval │  │              │  │    │
│  │  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘  │    │
│  └─────────┼──────────────────┼──────────────────┼─────────┘    │
│            │                  │                  │               │
│  ┌─────────┼──────────────────┼──────────────────┼─────────┐    │
│  │         │    Data Layer (Drizzle ORM)         │         │    │
│  └─────────┼──────────────────┼──────────────────┼─────────┘    │
└────────────┼──────────────────┼──────────────────┼──────────────┘
             │                  │                  │
    ┌────────┴────────┐  ┌──────┴──────┐  ┌───────┴────────┐
    │   PostgreSQL    │  │   MinIO     │  │  AI Providers  │
    │   + pgvector    │  │  (S3 API)   │  │  OpenAI/Claude │
    │  Vector Store   │  │   Storage   │  │  DeepSeek/Local│
    └─────────────────┘  └─────────────┘  └────────────────┘
```

### 核心流程

#### 1. 文档处理流程

```
Upload → Chunk → Vectorize → Store
  │        │         │          │
  │        │         │          ├─→ PostgreSQL (metadata)
  │        │         │          └─→ pgvector (embeddings)
  │        │         └─→ OpenAI Embeddings API
  │        └─→ Text Splitter (configurable chunk size)
  └─→ MinIO (original file storage)
```

#### 2. 智能问答流程

```
User Question
     │
     ├─→ Intent Classification (LLM)
     │        │
     │        ├─→ retrieval: 向量检索 + RAG
     │        │        │
     │        │        ├─→ Similarity Search (pgvector)
     │        │        ├─→ Context Assembly
     │        │        └─→ LLM Generation (streaming)
     │        │
     │        ├─→ summarize: 文档摘要生成
     │        │        │
     │        │        └─→ LLM Summarization
     │        │
     │        └─→ chitchat: 通用对话
     │                 │
     │                 └─→ LLM Direct Response
     │
     └─→ Streaming Response to Frontend
```

#### 3. 多 AI 提供商架构

```
┌─────────────────────────────────────────────────┐
│         Unified AI Provider Interface           │
│  (packages/api/src/modules/aiSdkModel.ts)       │
└─────────────────┬───────────────────────────────┘
                  │
      ┌───────────┼───────────┬───────────┐
      │           │           │           │
┌─────▼─────┐ ┌──▼──────┐ ┌──▼──────┐ ┌─▼────────┐
│  OpenAI   │ │ Claude  │ │DeepSeek │ │  Local   │
│  Provider │ │ Provider│ │ Provider│ │  Models  │
└───────────┘ └─────────┘ └─────────┘ └──────────┘
```

### 技术决策

#### 为什么选择 Monorepo？

- **代码复用**：业务逻辑、类型定义、UI 组件在前后端共享
- **统一构建**：Turborepo 智能缓存，增量构建提升效率
- **类型安全**：跨包引用保持完整的 TypeScript 类型推导
- **依赖管理**：pnpm workspaces 避免重复安装，节省磁盘空间

#### 为什么选择 tRPC？

- **端到端类型安全**：后端定义即前端类型，无需手写接口定义
- **自动补全**：IDE 完整支持，减少运行时错误
- **开发效率**：修改后端接口，前端立即感知类型变化
- **轻量级**：相比 GraphQL 更简单，无需学习新的查询语言

#### 为什么选择 PostgreSQL + pgvector？

- **统一存储**：元数据和向量数据在同一数据库，简化架构
- **ACID 保证**：事务支持确保数据一致性
- **成熟生态**：丰富的工具链和运维经验
- **成本优势**：相比专用向量数据库（Pinecone/Weaviate）更经济

#### 为什么选择 Vercel AI SDK？

- **统一接口**：一套代码适配多个 AI 提供商
- **流式支持**：原生支持 Server-Sent Events，用户体验更好
- **类型安全**：完整的 TypeScript 支持
- **活跃维护**：Vercel 官方维护，持续更新

#### 为什么选择 Drizzle ORM？

- **类型安全**：Schema 即类型，编译时检查
- **性能优越**：接近原生 SQL 的性能
- **轻量级**：相比 Prisma 更轻量，启动更快
- **灵活性**：支持原生 SQL 查询，不受 ORM 限制

### 安全性设计

#### API Key 加密存储

```
User Input (API Key)
     │
     ├─→ AES-256-GCM Encryption
     │        │
     │        ├─→ ENCRYPTION_KEY (32-byte hex)
     │        └─→ Random IV (Initialization Vector)
     │
     ├─→ Store Encrypted Data in PostgreSQL
     │
     └─→ Frontend Display: Masked (sk-1****)
```

#### 数据隔离

- 用户配置存储在数据库，不同用户数据隔离
- 文档存储在 MinIO，支持访问控制
- 环境变量与代码分离，敏感信息不提交到版本控制

## 架构说明

### 意图分类与智能路由

系统使用 LLM 对用户问题进行意图分类，自动路由到不同处理流程：

1. **retrieval（检索）**：从文档中检索具体信息回答问题
2. **summarize（总结）**：生成文档摘要或概览
3. **chitchat（闲聊）**：处理与文档无关的对话

分类后根据意图和上下文（是否选择文档、摘要是否可用）智能选择最优处理路径。

### 向量检索流程

1. 文档上传后自动分块（chunk）
2. 使用 OpenAI Embeddings 生成向量
3. 存储到 PostgreSQL + pgvector
4. 问答时通过余弦相似度检索相关文档片段
5. 将检索结果作为上下文传递给 LLM

### AI 提供商配置

- **Embedding**：用户必须在 UI 配置页面的 "Embedding Configuration" 部分配置自己的 OpenAI API Key，未配置时文档上传不生成向量
- **Chat/QA**：可在 UI 配置页面选择不同提供商（OpenAI、Claude、DeepSeek、本地模型）

### 安全性

- API Key 使用 AES-256-GCM 加密存储在数据库
- 需要配置 32 字节 hex 格式的 `ENCRYPTION_KEY`
- 前端显示时自动脱敏（如 `sk-1****`）

## 开发指南

详见 [AGENTS.md](./AGENTS.md) - 包含项目架构、开发规范、测试指南等。

## License

MIT

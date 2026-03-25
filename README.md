# intelligent-doc-qa

智能文档问答助手系统 —— 基于 AI 的文档问答平台。上传 TXT / Markdown 文档，通过自然语言提问获取精准答案，支持多轮对话与多种 AI 服务提供商配置。

## ✨ 核心功能

- 📄 **文档管理**：支持 TXT、Markdown 文档上传与管理
- 🤖 **智能问答**：基于向量检索的精准文档问答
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

编辑 `.env`，至少设置 `ENCRYPTION_KEY`（32 字节 hex 字符串）：

```bash
# 生成随机 ENCRYPTION_KEY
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

1. 选择 AI 提供商（OpenAI / Claude / DeepSeek / 本地模型）
2. 填写 API Endpoint URL
3. 填写 Secret API Key
4. 填写 Model Version
5. 点击 Save Changes

**注意**：文档向量化始终使用 OpenAI Embeddings，需在 `.env` 中配置 `OPENAI_API_KEY`。

### 停止服务

```bash
docker compose down
```

清除数据卷（慎用）：

```bash
docker compose down -v
```

## 环境变量说明

| 变量 | 必填 | 默认值 | 说明 |
|------|------|--------|------|
| `ENCRYPTION_KEY` | ✅ | — | 32 字节 hex，用于 AES-256-GCM 加密 API Key |
| `OPENAI_API_KEY` | ✅ | — | OpenAI API Key（用于文档向量化，必填） |
| `POSTGRES_PASSWORD` | — | `password` | PostgreSQL 密码 |
| `MINIO_ROOT_USER` | — | `minioadmin` | MinIO 访问密钥 |
| `MINIO_ROOT_PASSWORD` | — | `minioadmin` | MinIO 密钥 |
| `MINIO_BUCKET` | — | `intelligent-doc-qa` | MinIO 存储桶名称 |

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
# 启动 PostgreSQL + MinIO
pnpm run db:start
```

### 3. 配置环境变量

```bash
cp apps/server/.env.example apps/server/.env  # 按需修改
```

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

## 架构说明

### 向量检索流程

1. 文档上传后自动分块（chunk）
2. 使用 OpenAI Embeddings 生成向量
3. 存储到 PostgreSQL + pgvector
4. 问答时通过余弦相似度检索相关文档片段
5. 将检索结果作为上下文传递给 LLM

### AI 提供商配置

- **Embedding**：始终使用 OpenAI (text-embedding-3-small)，需在 `apps/server/.env` 配置 `OPENAI_API_KEY`
- **Chat/QA**：可在 UI 配置页面选择不同提供商（OpenAI、Claude、DeepSeek、本地模型）

### 安全性

- API Key 使用 AES-256-GCM 加密存储在数据库
- 需要配置 32 字节 hex 格式的 `ENCRYPTION_KEY`
- 前端显示时自动脱敏（如 `sk-1****`）

## 开发指南

详见 [AGENTS.md](./AGENTS.md) - 包含项目架构、开发规范、测试指南等。

## License

MIT

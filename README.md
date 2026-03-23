# intelligent-doc-qa

智能文档问答助手系统 —— 基于 AI 的文档问答平台。上传 TXT / Markdown 文档，通过自然语言提问获取精准答案，支持多轮对话与多种 AI 服务提供商配置。

## 技术栈

- **前端**：Next.js + TypeScript + shadcn/ui + tRPC
- **后端**：Hono + TypeScript + tRPC
- **数据库**：PostgreSQL + pgvector（向量检索）
- **对象存储**：MinIO（S3 兼容）
- **AI 框架**：Mastra（支持 OpenAI、Claude、DeepSeek、本地模型）
- **Monorepo**：Turborepo + pnpm workspaces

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

打开 http://localhost:3001/config，填写 AI 服务提供商信息（API Key、模型名称等）。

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
| `POSTGRES_PASSWORD` | — | `password` | PostgreSQL 密码 |
| `MINIO_ROOT_USER` | — | `minioadmin` | MinIO 访问密钥 |
| `MINIO_ROOT_PASSWORD` | — | `minioadmin` | MinIO 密钥 |
| `MINIO_BUCKET` | — | `intelligent-doc-qa` | MinIO 存储桶名称 |
| `OPENAI_API_KEY` | — | — | OpenAI API Key（也可通过 UI 配置） |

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

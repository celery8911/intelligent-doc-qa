# Agent Guide — intelligent-doc-qa

> 给 AI agent 快速定向用的。聚焦"容易踩坑的地方"和"必须知道的约定"。

---

## 项目结构

```
apps/
  web/        # Next.js 前端，端口 3001
  server/     # Hono API 服务，端口 3000
packages/
  api/        # 业务逻辑（qaEngine、conversationManager、configManager 等）
  db/         # Drizzle ORM schema + 迁移
  env/        # 环境变量类型定义（zod）
  ui/         # 共享 UI 组件
  config/     # 共享配置（biome、tsconfig 等）
```

**职责边界**：业务逻辑写在 `packages/api`，不要直接在 `apps/server` 里堆逻辑。`apps/server` 只负责 HTTP 路由和 tRPC 挂载。

---

## 开发服务器

```bash
pnpm dev          # 同时启动 web(3001) + server(3000)
pnpm --filter web dev        # 只启动前端
pnpm --filter server dev     # 只启动后端
```

---

## 代码规范

- 格式化 / lint 工具：**Biome**（不是 ESLint / Prettier）
- 有 **pre-commit hook**（husky + biome），**不能用 `--no-verify` 跳过**
- 提交前本地检查：`pnpm biome check --write .`
- 如果 lint 报错，必须修完再提交，不能绕过

---

## 测试

```bash
pnpm --filter server test --run   # 跑 server 单测（vitest，不是 jest）
pnpm --filter web test --run      # 跑 web 单测
```

测试框架是 **vitest**，不是 jest，命令和 mock API 有差异。

---

## 关键架构：QA 流式问答

**QA 问答使用 HTTP 流式 API**，入口在 `apps/server/src/index.ts` 的 `/api/chat` 路由。

- 前端通过 `apps/web/src/hooks/useChat.ts` 调用流式 API
- 后端使用 Vercel AI SDK 的 `streamText` 实现实时流式响应
- 核心业务逻辑在 `packages/api/src/modules/qaEngine.ts`

**意图分类与路由**：
- 使用 `classifyIntent()` 将问题分类为 retrieval / summarize / chitchat
- 根据意图和上下文（文档选择、摘要可用性）智能路由到不同处理流程

---

## 关键架构：向量检索

- 相似度阈值：`SIMILARITY_THRESHOLD = 0.5`（余弦距离，越小越相关）
- 定义在 `packages/api/src/modules/qaEngine.ts`
- `retrieve()` 函数统一控制阈值和检索逻辑

sources 语义：当 answer 包含"无法从现有文档找到相关信息"时清空 sources，避免误导性引用显示。

---

## 关键架构：Embedding 配置

**用户必须配置 Embedding Key**：
- 用户必须在 UI 配置页面（`/config`）的 "Embedding Configuration" 部分配置自己的 OpenAI API Key
- 未配置时文档上传不会生成向量（无法检索）
- 配置后，文档上传时使用用户的 API Key 进行向量化

**实现位置**：
- 配置管理：`packages/api/src/modules/configManager.ts`
- Embedding 逻辑：`packages/api/src/modules/documentManager.ts` 的 `generateEmbeddings()` 函数
- 前端配置：`apps/web/src/app/config/page.tsx` 和 `apps/web/src/components/config/embedding-configuration.tsx`

---

## openspec 工作流

**改功能前先走 openspec 流程，不要直接改代码。**

```
openspec propose   # 新功能提案
openspec apply     # 执行变更
openspec archive   # 归档已完成变更
```

已归档的变更在 `openspec/changes/archive/`，活跃变更在 `openspec/changes/`。

---

## 数据库

- ORM：Drizzle，schema 在 `packages/db/src/schema/`
- 迁移：`pnpm --filter db migrate`
- 本地开发用 docker-compose：`docker-compose up -d`

---

## 环境变量

- 定义在 `packages/env/`（zod 校验），不要直接用 `process.env`
- 模板：`.env.example`

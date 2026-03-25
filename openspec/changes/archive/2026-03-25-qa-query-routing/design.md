## Context

当前 QA 系统对所有问题一律走向量检索路径（`retrieve` → `generate`），没有意图区分。这导致：
- 总结型问题（"总结这个文档"）从多个不相关文档混合召回 chunks，回答质量差
- 闲聊型问题（"你好"）也触发向量检索，浪费 embedding 调用，且可能带出无关 sources

现有架构：`qaEngine.ts` 的 `ask()` 和 `apps/server/src/index.ts` 的 `/api/chat` 是两条独立路径，任何逻辑变更必须同步更新两处。

DB schema 中 `documents` 表目前无摘要字段，`chunks` 表有 pgvector embedding 索引。

## Goals / Non-Goals

**Goals:**
- 在检索前加意图分类，将问题路由到正确处理路径
- 上传文档时预计算摘要，总结型问题直接返回摘要，不走 chunk 检索
- Documents 页面加"提问"按钮，点击后进入该文档的专属 QA 会话（强绑定上下文）
- 两条 QA 路径（`ask` + `/api/chat`）行为保持一致

**Non-Goals:**
- HyDE / 查询改写（后续迭代）
- Reranker（后续迭代）
- 多文档联合摘要（本期只支持单文档摘要）
- 摘要的增量更新（文档内容变更后重新生成摘要不在本期范围）

## Decisions

### 1. 意图分类：轻量 LLM 调用 vs 规则分类器

选择**轻量 LLM 调用**（单次 chat completion，temperature=0，max_tokens=10）。

理由：规则分类器需要维护关键词列表，中文语义复杂容易漏判；LLM 分类成本极低（单次调用 < 100 tokens），准确率更高。

分类结果为三类枚举：`retrieval` | `summarize` | `chitchat`

Prompt 设计：
```
你是一个意图分类器。将用户问题分类为以下三类之一，只输出类别名称：
- retrieval：需要从文档中检索具体信息
- summarize：需要总结文档内容
- chitchat：闲聊或与文档无关的问题

问题：{question}
```

### 2. 摘要预计算时机：上传时 vs 按需生成

选择**上传时异步生成**。

理由：按需生成会让用户等待较长时间（全文摘要需要较多 tokens）；上传时生成一次，后续查询直接读取，响应速度快。

实现：`documents` 表新增 `summary text` 字段（nullable，生成中为 null）。上传流程在 chunking 完成后异步触发摘要生成，不阻塞上传响应。

### 3. 总结型路由逻辑

```
if intent === 'summarize':
  if documentIds 非空（用户已选定文档）:
    取第一个 documentId 的 summary 字段
    if summary 存在: 直接返回摘要，sources = [filename]
    if summary 为 null（生成中）: 回退到 chunk 检索路径
  else（未选定文档）:
    返回提示语："请先在文档列表中选择要总结的文档"，sources = []
```

### 4. Documents Ask 按钮：路由方式

点击文档行的"提问"按钮后，跳转到 `/qa?documentId={documentId}&documentName={filename}`。

QA 页面读取 URL 参数，自动将该文档设为选中状态，并在输入框 placeholder 显示"正在针对「{filename}」提问"。

不新建独立路由，复用现有 `/qa` 页面，降低实现复杂度。

### 5. 意图分类的位置

分类逻辑封装为 `classifyIntent(question: string): Promise<IntentType>` 函数，放在 `packages/api/src/modules/qaEngine.ts`。

两条路径（`ask` 和 `/api/chat`）都调用此函数，保持行为一致。

## Risks / Trade-offs

- **意图分类增加一次 LLM 调用** → 每次问答多 ~100ms 延迟。可接受，后续可加本地缓存或规则预过滤优化。
- **摘要质量依赖 LLM** → 摘要可能不够准确。可接受，用户可通过 chunk 检索路径补充。
- **summary 字段 nullable** → 文档刚上传时摘要未就绪，总结型问题会回退到 chunk 检索。需在前端提示"摘要生成中"状态（可选，本期不做）。
- **URL 参数传递 documentId** → 用户可手动修改 URL 绕过选择。可接受，这是前端辅助功能，不涉及权限控制。

## Migration Plan

1. 新增 DB 迁移：`documents` 表加 `summary` 字段
2. 执行 `pnpm --filter db migrate`
3. 部署新代码（现有文档 summary 为 null，总结型问题自动回退 chunk 检索，无破坏性）
4. 可选：对已有文档批量补跑摘要生成（不在本期任务范围，手动触发）

回滚：删除 `summary` 字段迁移，回退代码。意图分类逻辑可独立回滚（移除 `classifyIntent` 调用，恢复直接走 `retrieve`）。

## Open Questions

- 摘要生成失败时是否需要重试机制？（本期：静默失败，summary 保持 null，回退 chunk 检索）
- 是否需要在 UI 上显示"摘要生成中"的 loading 状态？（本期：不做，summary 为 null 时静默回退）

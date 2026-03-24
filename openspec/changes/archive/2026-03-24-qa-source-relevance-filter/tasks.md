## 1. 向量层相似度阈值过滤

- [x] 1.1 在 `qaEngine.ts` 中定义 `SIMILARITY_THRESHOLD = 0.5` 常量
- [x] 1.2 修改 `retrieve` 函数的 SQL 查询，加入 `WHERE c.embedding <=> $vector < $threshold` 条件（documentIds 和全量两个分支都要改）
- [x] 1.3 验证无文档或所有 chunks 距离超阈值时 `retrieve` 返回空数组

## 2. 语义层兜底清空（两条路径）

- [x] 2.1 修改 `ask` 函数：在生成 sources 后检测 `answer.includes(NO_CONTENT_REPLY)`，若为 true 则将 sources 设为 `[]`
- [x] 2.2 修改 `apps/server/src/index.ts` 的 `/api/chat` 路由：在 `onFinish` 回调中同样检测 `text.includes(NO_CONTENT_REPLY)`，若为 true 则写入历史时 sources 为 `[]`

## 3. 前端文案调整

- [x] 3.1 修改 `chat-message.tsx`：将 source 标签文案从 "Source" 改为 "相关来源"

## 4. 测试

- [x] 4.1 为 `retrieve` 添加单元测试：验证超阈值 chunks 被过滤，通过阈值的 chunks 正常返回
- [x] 4.2 为 `ask` 添加单元测试：验证 NO_CONTENT_REPLY 回答时 sources 为空
- [x] 4.3 为 `/api/chat` 的 `onFinish` 逻辑添加单元测试：验证 NO_CONTENT_REPLY 时写入历史的 sources 为空

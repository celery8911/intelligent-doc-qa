import { randomUUID } from "node:crypto";
import { trpcServer } from "@hono/trpc-server";
import { createContext } from "@intelligent-doc-qa/api/context";
import { appendTurn } from "@intelligent-doc-qa/api/modules/conversationManager";
import {
	classifyIntent,
	getDocumentsForPicker,
	getSummariesForDocuments,
	retrieve,
} from "@intelligent-doc-qa/api/modules/qaEngine";
import { appRouter } from "@intelligent-doc-qa/api/routers/index";
import { env } from "@intelligent-doc-qa/env/server";
import type { UIMessage } from "ai";
import {
	convertToModelMessages,
	createUIMessageStream,
	createUIMessageStreamResponse,
	streamText,
} from "ai";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { getAiSdkModel } from "./aiSdkModel.js";

const app = new Hono();

app.use(logger());
app.use(
	"/*",
	cors({
		origin: env.CORS_ORIGIN,
		allowMethods: ["GET", "POST", "OPTIONS"],
		credentials: true,
		exposeHeaders: ["X-Doc-Picker"],
	}),
);

app.use(
	"/trpc/*",
	trpcServer({
		router: appRouter,
		createContext: (_opts, context) => {
			return createContext({ context });
		},
	}),
);

app.get("/", (c) => {
	return c.text("OK");
});

app.post("/api/chat", async (c) => {
	const body = await c.req.json<{
		messages: UIMessage[];
		sessionId: string;
		documentIds?: string[];
	}>();

	const { messages, sessionId, documentIds } = body;
	const lastUserMessage = [...messages]
		.reverse()
		.find((m) => m.role === "user");
	const question =
		lastUserMessage?.parts.find((p) => p.type === "text")?.text ?? "";

	const NO_CONTENT_REPLY_TEXT = "无法从现有文档找到相关信息";
	const model = await getAiSdkModel();
	const turnId = randomUUID();
	const modelMessages = await convertToModelMessages(messages);

	// 意图分类
	const intent = await classifyIntent(question);

	// --- chitchat 分支 ---
	if (intent === "chitchat") {
		const result = streamText({
			model,
			system: "你是一个智能助手，请友好地回答用户的问题。",
			messages: modelMessages,
			onFinish: async ({ text }) => {
				try {
					await appendTurn(sessionId, {
						turnId,
						question,
						answer: text,
						sources: [],
						timestamp: new Date(),
					});
				} catch {
					// best-effort
				}
			},
		});
		return result.toUIMessageStreamResponse();
	}

	// --- summarize 分支 ---
	if (intent === "summarize") {
		// 未选文档：返回 doc-picker 数据帧（标准 AI SDK stream 格式）
		if (!documentIds || documentIds.length === 0) {
			const docs = await getDocumentsForPicker();
			const stream = createUIMessageStream({
				execute: ({ writer }) => {
					// data-* is the AI SDK extension point for custom stream parts
					(writer as unknown as { write: (v: unknown) => void }).write({
						type: "data-doc-picker",
						documents: docs,
					});
				},
			});
			return createUIMessageStreamResponse({ stream });
		}

		// 已选文档：取摘要，拼接后流式返回
		const docSummaries = await getSummariesForDocuments(documentIds);

		const parts: string[] = [];
		const sources: string[] = [];

		for (const row of docSummaries) {
			sources.push(row.filename);
			if (row.summary) {
				parts.push(
					documentIds.length > 1
						? `## ${row.filename}\n${row.summary}`
						: row.summary,
				);
			} else {
				// summary 未就绪，回退 chunk 检索
				const fallbackChunks = await retrieve(question, 5, [row.documentId]);
				const fallbackText =
					fallbackChunks.length > 0
						? fallbackChunks.map((c) => c.content).join("\n\n")
						: "（无相关文档片段）";
				parts.push(
					documentIds.length > 1
						? `## ${row.filename}\n${fallbackText}`
						: fallbackText,
				);
			}
		}

		const summaryText = parts.join("\n\n");

		const result = streamText({
			model,
			system: "你是一个文档摘要助手，请直接输出以下摘要内容，不要修改。",
			messages: [{ role: "user", content: summaryText }],
			onFinish: async ({ text }) => {
				try {
					await appendTurn(sessionId, {
						turnId,
						question,
						answer: text,
						sources,
						timestamp: new Date(),
					});
				} catch {
					// best-effort
				}
			},
		});
		return result.toUIMessageStreamResponse();
	}

	// --- retrieval 分支 ---
	let chunks: Awaited<ReturnType<typeof retrieve>> = [];
	try {
		chunks = await retrieve(question, 5, documentIds);
	} catch {
		// embedding failure: continue with empty chunks
	}

	const rawSources = [...new Set(chunks.map((c) => c.filename))];
	const chunkText =
		chunks.length > 0
			? chunks.map((c) => c.content).join("\n\n")
			: "（无相关文档片段）";

	const systemPrompt = `你是一个文档问答助手。请根据以下文档片段回答用户的问题。
如果文档中没有相关信息，请明确说明"无法从现有文档找到相关信息"。

文档片段：
${chunkText}`;

	const result = streamText({
		model,
		system: systemPrompt,
		messages: modelMessages,
		onFinish: async ({ text }) => {
			try {
				const finalSources = text.includes(NO_CONTENT_REPLY_TEXT)
					? []
					: rawSources;
				await appendTurn(sessionId, {
					turnId,
					question,
					answer: text,
					sources: finalSources,
					timestamp: new Date(),
				});
			} catch {
				// best-effort: don't fail the stream if history write fails
			}
		},
	});

	return result.toUIMessageStreamResponse();
});

import { serve } from "@hono/node-server";

serve(
	{
		fetch: app.fetch,
		port: 3000,
	},
	(info) => {
		console.log(`Server is running on http://localhost:${info.port}`);
	},
);

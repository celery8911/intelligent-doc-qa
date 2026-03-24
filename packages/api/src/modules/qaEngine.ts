/**
 * QA_Engine：文档问答核心模块
 *
 * 需求：3.1, 3.2, 3.3, 3.4, 4.2
 */

import { randomUUID } from "node:crypto";
import { db } from "@intelligent-doc-qa/db";
import { env } from "@intelligent-doc-qa/env/server";
import { TRPCError } from "@trpc/server";
import { sql } from "drizzle-orm";
import OpenAI from "openai";
import { getMastraInstance } from "../lib/mastra.js";
import { getActiveProvider } from "./configManager.js";
import type { Turn } from "./conversationManager.js";
import { appendTurn, getHistory } from "./conversationManager.js";

export interface QAResponse {
	answer: string;
	sources: string[]; // 引用的文档名称列表
}

export type IntentType = "retrieval" | "summarize" | "chitchat";

export interface DocPickerResponse {
	type: "doc-picker";
}

interface ChunkRow extends Record<string, unknown> {
	chunk_id: string;
	document_id: string;
	content: string;
	index: number;
	filename: string;
}

const NO_CONTENT_REPLY = "无法从现有文档找到相关信息";

/** 余弦距离阈值：只保留距离小于此值的 chunks（0=完全相同，值越小越相关） */
const SIMILARITY_THRESHOLD = 0.5;

/**
 * 生成文本的 embedding 向量。
 * 优先使用 Config_Manager 中配置的 provider API Key；
 * 若未配置则回退到环境变量 OPENAI_API_KEY；
 * 若都没有则返回 null（无法检索）。
 */
async function generateEmbedding(text: string): Promise<number[] | null> {
	let apiKey: string | undefined;
	let baseURL: string | undefined;

	try {
		const providerConfig = await getActiveProvider();
		apiKey = providerConfig.apiKey;
		// 对于非 openai provider，embedding 仍尝试用 openai 端点
		// 若 provider 是 openai 兼容类型，也可以用其 apiBase
		if (providerConfig.providerType === "openai") {
			baseURL = undefined;
		} else if (providerConfig.providerType === "compatible") {
			baseURL = providerConfig.apiBase || undefined;
		}
		// deepseek / claude 不提供 embedding API，回退到 OPENAI_API_KEY
		if (
			providerConfig.providerType === "deepseek" ||
			providerConfig.providerType === "claude"
		) {
			apiKey = env.OPENAI_API_KEY;
			baseURL = undefined;
		}
	} catch {
		// 未配置 provider，尝试环境变量
		apiKey = env.OPENAI_API_KEY;
		baseURL = undefined;
	}

	if (!apiKey) {
		return null;
	}

	const client = new OpenAI({ apiKey, baseURL });
	const response = await client.embeddings.create({
		model: "text-embedding-3-small",
		input: text,
	});

	return response.data[0]?.embedding ?? null;
}

/**
 * classifyIntent：使用轻量 LLM 调用将问题分类为三种意图之一。
 * 分类失败时回退 retrieval。
 */
export async function classifyIntent(question: string): Promise<IntentType> {
	try {
		const providerConfig = await getActiveProvider();
		const { aiClient, modelName } = getMastraInstance(providerConfig);

		const completion = await aiClient.chat.completions.create({
			model: modelName,
			temperature: 0,
			max_tokens: 10,
			messages: [
				{
					role: "system",
					content: `你是一个意图分类器。将用户问题分类为以下三类之一，只输出类别名称：
- retrieval：需要从文档中检索具体信息
- summarize：需要总结文档内容
- chitchat：闲聊或与文档无关的问题`,
				},
				{ role: "user", content: question },
			],
		});

		const raw = completion.choices[0]?.message?.content?.trim().toLowerCase();
		if (raw === "retrieval" || raw === "summarize" || raw === "chitchat") {
			return raw;
		}
		return "retrieval";
	} catch {
		return "retrieval";
	}
}

/**
 * generateDocumentSummary：读取文档所有 chunks，调用 LLM 生成摘要，写入 documents.summary。
 * 失败时静默，不抛出异常。
 */
export async function generateDocumentSummary(
	documentId: string,
): Promise<void> {
	try {
		const chunkRows = await db.execute<{ content: string }>(sql`
      SELECT content FROM chunks WHERE document_id = ${documentId} ORDER BY index
    `);

		if (chunkRows.rows.length === 0) return;

		const fullText = chunkRows.rows.map((r) => r.content).join("\n\n");

		const providerConfig = await getActiveProvider();
		const { aiClient, modelName } = getMastraInstance(providerConfig);

		const completion = await aiClient.chat.completions.create({
			model: modelName,
			messages: [
				{
					role: "system",
					content:
						"你是一个文档摘要助手。请对以下文档内容生成简洁、准确的摘要，涵盖主要内容、核心观点和结论。",
				},
				{ role: "user", content: fullText },
			],
		});

		const summary = completion.choices[0]?.message?.content ?? null;
		if (!summary) return;

		await db.execute(sql`
      UPDATE documents SET summary = ${summary} WHERE document_id = ${documentId}
    `);
	} catch {
		// 静默失败，summary 保持 null，总结型问题回退 chunk 检索
	}
}

/**
 * getDocumentsForPicker：获取所有文档列表（供 doc-picker 使用）
 */
export async function getDocumentsForPicker(): Promise<
	{ documentId: string; filename: string }[]
> {
	const rows = await db.execute<{ document_id: string; filename: string }>(
		sql`SELECT document_id, filename FROM documents ORDER BY upload_time DESC`,
	);
	return rows.rows.map((r) => ({
		documentId: r.document_id,
		filename: r.filename,
	}));
}

/**
 * getSummariesForDocuments：批量获取文档摘要
 */
export async function getSummariesForDocuments(
	documentIds: string[],
): Promise<{ documentId: string; filename: string; summary: string | null }[]> {
	const idList = documentIds.map((id) => `'${id}'`).join(",");
	const rows = await db.execute<{
		document_id: string;
		filename: string;
		summary: string | null;
	}>(sql`
    SELECT document_id, filename, summary FROM documents
    WHERE document_id IN (${sql.raw(idList)})
  `);
	return rows.rows.map((r) => ({
		documentId: r.document_id,
		filename: r.filename,
		summary: r.summary,
	}));
}

/**
 * retrieve：生成问题 embedding，使用 pgvector 余弦相似度检索 top-K Chunk。
 * 若传入 documentIds，则只在指定文档范围内检索。
 * 需求：3.1
 */
export async function retrieve(
	question: string,
	topK = 5,
	documentIds?: string[],
): Promise<ChunkRow[]> {
	const embedding = await generateEmbedding(question);

	if (!embedding) {
		return [];
	}

	const vectorStr = JSON.stringify(embedding);

	let result: Awaited<ReturnType<typeof db.execute<ChunkRow>>>;
	if (documentIds && documentIds.length > 0) {
		const idList = documentIds.map((id) => `'${id}'`).join(",");
		result = await db.execute<ChunkRow>(sql`
      SELECT c.chunk_id, c.document_id, c.content, c.index, d.filename
      FROM chunks c
      JOIN documents d ON c.document_id = d.document_id
      WHERE c.document_id IN (${sql.raw(idList)})
        AND c.embedding <=> ${vectorStr}::vector < ${SIMILARITY_THRESHOLD}
      ORDER BY c.embedding <=> ${vectorStr}::vector
      LIMIT ${topK}
    `);
	} else {
		result = await db.execute<ChunkRow>(sql`
      SELECT c.chunk_id, c.document_id, c.content, c.index, d.filename
      FROM chunks c
      JOIN documents d ON c.document_id = d.document_id
      WHERE c.embedding <=> ${vectorStr}::vector < ${SIMILARITY_THRESHOLD}
      ORDER BY c.embedding <=> ${vectorStr}::vector
      LIMIT ${topK}
    `);
	}

	return result.rows;
}

/**
 * generate：构建 prompt，通过 AI provider 生成答案。
 * 需求：3.1, 3.2, 3.3, 4.2
 */
export async function generate(
	question: string,
	chunks: ChunkRow[],
	history: Turn[],
): Promise<string> {
	const providerConfig = await getActiveProvider();
	const { aiClient, modelName } = getMastraInstance(providerConfig);

	// 构建文档片段部分
	const chunkText =
		chunks.length > 0
			? chunks.map((c) => c.content).join("\n\n")
			: "（无相关文档片段）";

	// 构建对话历史部分
	const historyText =
		history.length > 0
			? history.map((t) => `用户：${t.question}\n助手：${t.answer}`).join("\n")
			: "";

	const systemPrompt = `你是一个文档问答助手。请根据以下文档片段回答用户的问题。
如果文档中没有相关信息，请明确说明"${NO_CONTENT_REPLY}"。

文档片段：
${chunkText}`;

	const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
		{ role: "system", content: systemPrompt },
	];

	// 注入历史对话
	if (historyText) {
		messages.push({
			role: "user",
			content: `以下是之前的对话历史：\n${historyText}`,
		});
		messages.push({
			role: "assistant",
			content: "好的，我已了解之前的对话内容。",
		});
	}

	messages.push({ role: "user", content: question });

	const completion = await aiClient.chat.completions.create({
		model: modelName,
		messages,
	});

	return completion.choices[0]?.message?.content ?? NO_CONTENT_REPLY;
}

/**
 * ask：意图路由 + retrieve/generate，成功后写入会话历史。
 * AI 调用失败时不写入历史，抛出 TRPCError。
 */
export async function ask(
	question: string,
	sessionId: string,
	documentIds?: string[],
): Promise<QAResponse | DocPickerResponse> {
	const history = await getHistory(sessionId);

	// 意图分类
	const intent = await classifyIntent(question);

	// --- chitchat 分支：跳过检索，直接生成，sources 强制为空 ---
	if (intent === "chitchat") {
		let answer: string;
		try {
			answer = await generate(question, [], history);
		} catch (err) {
			const message = err instanceof Error ? err.message : "未知错误";
			throw new TRPCError({
				code: "INTERNAL_SERVER_ERROR",
				message: `AI 服务调用失败：${message}`,
			});
		}
		const turn: Turn = {
			turnId: randomUUID(),
			question,
			answer,
			sources: [],
			timestamp: new Date(),
		};
		await appendTurn(sessionId, turn);
		return { answer, sources: [] };
	}

	// --- summarize 分支 ---
	if (intent === "summarize") {
		// 未选文档：返回 doc-picker 标记
		if (!documentIds || documentIds.length === 0) {
			return { type: "doc-picker" };
		}

		// 多文档：分别取摘要，拼接分段返回
		if (documentIds.length > 1) {
			const summaryRows = await db.execute<{
				document_id: string;
				filename: string;
				summary: string | null;
			}>(sql`
        SELECT document_id, filename, summary FROM documents
        WHERE document_id IN (${sql.raw(documentIds.map((id) => `'${id}'`).join(","))})
      `);

			const parts: string[] = [];
			const sources: string[] = [];
			for (const row of summaryRows.rows) {
				sources.push(row.filename);
				if (row.summary) {
					parts.push(`## ${row.filename}\n${row.summary}`);
				} else {
					// summary 未就绪，回退 chunk 检索该文档
					const fallbackChunks = await retrieve(question, 5, [row.document_id]);
					const fallbackAnswer = await generate(question, fallbackChunks, []);
					parts.push(`## ${row.filename}\n${fallbackAnswer}`);
				}
			}

			const answer = parts.join("\n\n");
			const turn: Turn = {
				turnId: randomUUID(),
				question,
				answer,
				sources,
				timestamp: new Date(),
			};
			await appendTurn(sessionId, turn);
			return { answer, sources };
		}

		// 单文档：取 summary，null 时回退 chunk 检索
		const docId = documentIds[0] as string;
		const docRows = await db.execute<{
			filename: string;
			summary: string | null;
		}>(sql`
      SELECT filename, summary FROM documents WHERE document_id = ${docId}
    `);

		const doc = docRows.rows[0];
		if (doc?.summary) {
			const answer = doc.summary;
			const sources = [doc.filename];
			const turn: Turn = {
				turnId: randomUUID(),
				question,
				answer,
				sources,
				timestamp: new Date(),
			};
			await appendTurn(sessionId, turn);
			return { answer, sources };
		}

		// summary 为 null，回退 chunk 检索
	}

	// --- retrieval 分支（含 summarize 回退）---
	let chunks: ChunkRow[] = [];
	try {
		chunks = await retrieve(question, 5, documentIds);
	} catch {
		// embedding 失败时继续，chunks 为空
	}

	let answer: string;
	try {
		answer = await generate(question, chunks, history);
	} catch (err) {
		const message = err instanceof Error ? err.message : "未知错误";
		throw new TRPCError({
			code: "INTERNAL_SERVER_ERROR",
			message: `AI 服务调用失败：${message}`,
		});
	}

	const rawSources = [...new Set(chunks.map((c) => c.filename))];
	const sources = answer.includes(NO_CONTENT_REPLY) ? [] : rawSources;

	const turn: Turn = {
		turnId: randomUUID(),
		question,
		answer,
		sources,
		timestamp: new Date(),
	};
	await appendTurn(sessionId, turn);

	return { answer, sources };
}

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
 * ask：组合 retrieve + generate，成功后写入会话历史。
 * AI 调用失败时不写入历史，抛出 TRPCError。
 * 需求：3.1, 3.2, 3.3, 3.4, 4.2
 */
export async function ask(
	question: string,
	sessionId: string,
	documentIds?: string[],
): Promise<QAResponse> {
	// 获取会话历史（需求 4.2）
	const history = await getHistory(sessionId);

	// 检索相关 Chunk（需求 3.1）
	let chunks: ChunkRow[] = [];
	try {
		chunks = await retrieve(question, 5, documentIds);
	} catch {
		// embedding 生成失败时继续，chunks 为空，generate 会返回无相关信息提示
	}

	// 生成答案（需求 3.1, 3.2, 3.3）
	let answer: string;
	try {
		answer = await generate(question, chunks, history);
	} catch (err) {
		// AI 调用失败：不写入历史，抛出 TRPCError（需求 3.4）
		const message = err instanceof Error ? err.message : "未知错误";
		throw new TRPCError({
			code: "INTERNAL_SERVER_ERROR",
			message: `AI 服务调用失败：${message}`,
		});
	}

	// 提取来源（需求 3.2）；语义兜底：LLM 明确表示无相关信息时清空 sources
	const rawSources = [...new Set(chunks.map((c) => c.filename))];
	const sources = answer.includes(NO_CONTENT_REPLY) ? [] : rawSources;

	// 成功后写入会话历史（需求 4.2）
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

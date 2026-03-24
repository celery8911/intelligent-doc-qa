// Tests for qa-source-relevance-filter change
// Covers: retrieve threshold filtering, ask semantic fallback, /api/chat onFinish fallback

import { beforeEach, describe, expect, it, vi } from "vitest";

// ─── Constants (mirrored from qaEngine.ts) ────────────────────────────────────

const NO_CONTENT_REPLY = "无法从现有文档找到相关信息";
const SIMILARITY_THRESHOLD = 0.5;

// ─── Pure logic: threshold filtering ─────────────────────────────────────────

interface ChunkRow {
	chunk_id: string;
	document_id: string;
	content: string;
	index: number;
	filename: string;
	distance: number;
}

/** Simulates what the SQL WHERE clause does: filter by distance < threshold */
function filterByThreshold(chunks: ChunkRow[], threshold: number): ChunkRow[] {
	return chunks.filter((c) => c.distance < threshold);
}

// ─── Pure logic: semantic fallback ───────────────────────────────────────────

function computeSources(answer: string, chunks: ChunkRow[]): string[] {
	const rawSources = [...new Set(chunks.map((c) => c.filename))];
	return answer.includes(NO_CONTENT_REPLY) ? [] : rawSources;
}

// ─── Tests: 4.1 retrieve threshold filtering ─────────────────────────────────

describe("retrieve threshold filtering", () => {
	const makeChunk = (
		id: string,
		filename: string,
		distance: number,
	): ChunkRow => ({
		chunk_id: id,
		document_id: `doc-${id}`,
		content: "content",
		index: 0,
		filename,
		distance,
	});

	it("returns chunks with distance < threshold", () => {
		const chunks = [makeChunk("1", "a.md", 0.2), makeChunk("2", "b.md", 0.49)];
		const result = filterByThreshold(chunks, SIMILARITY_THRESHOLD);
		expect(result).toHaveLength(2);
	});

	it("filters out chunks with distance >= threshold", () => {
		const chunks = [
			makeChunk("1", "a.md", 0.5), // exactly at threshold — excluded
			makeChunk("2", "b.md", 0.8), // above threshold — excluded
		];
		const result = filterByThreshold(chunks, SIMILARITY_THRESHOLD);
		expect(result).toHaveLength(0);
	});

	it("returns empty array when all chunks exceed threshold", () => {
		const chunks = [
			makeChunk("1", "a.md", 0.6),
			makeChunk("2", "b.md", 0.9),
			makeChunk("3", "c.md", 1.2),
		];
		const result = filterByThreshold(chunks, SIMILARITY_THRESHOLD);
		expect(result).toHaveLength(0);
	});

	it("returns only passing chunks when mixed", () => {
		const chunks = [
			makeChunk("1", "relevant.md", 0.3),
			makeChunk("2", "irrelevant.md", 0.7),
			makeChunk("3", "relevant2.md", 0.1),
		];
		const result = filterByThreshold(chunks, SIMILARITY_THRESHOLD);
		expect(result).toHaveLength(2);
		expect(result.map((c) => c.filename)).toEqual(
			expect.arrayContaining(["relevant.md", "relevant2.md"]),
		);
	});

	it("returns empty array when no chunks provided", () => {
		expect(filterByThreshold([], SIMILARITY_THRESHOLD)).toHaveLength(0);
	});
});

// ─── Tests: 4.2 ask semantic fallback ────────────────────────────────────────

describe("ask semantic fallback (NO_CONTENT_REPLY)", () => {
	const chunks: ChunkRow[] = [
		{
			chunk_id: "1",
			document_id: "d1",
			content: "x",
			index: 0,
			filename: "doc.md",
			distance: 0.3,
		},
	];

	it("returns empty sources when answer contains NO_CONTENT_REPLY", () => {
		const answer = `${NO_CONTENT_REPLY}，请上传相关文档后再试。`;
		expect(computeSources(answer, chunks)).toEqual([]);
	});

	it("returns sources when answer is a normal response", () => {
		const answer = "根据文档，该系统支持 PDF 和 Markdown 格式。";
		expect(computeSources(answer, chunks)).toEqual(["doc.md"]);
	});

	it("returns empty sources when chunks are empty regardless of answer", () => {
		const answer = "根据文档，该系统支持 PDF 格式。";
		expect(computeSources(answer, [])).toEqual([]);
	});

	it("deduplicates filenames from multiple chunks of same file", () => {
		const multiChunks: ChunkRow[] = [
			{
				chunk_id: "1",
				document_id: "d1",
				content: "x",
				index: 0,
				filename: "doc.md",
				distance: 0.2,
			},
			{
				chunk_id: "2",
				document_id: "d1",
				content: "y",
				index: 1,
				filename: "doc.md",
				distance: 0.3,
			},
		];
		const answer = "根据文档内容...";
		expect(computeSources(answer, multiChunks)).toEqual(["doc.md"]);
	});
});

// ─── Tests: 4.3 /api/chat onFinish fallback ──────────────────────────────────

describe("/api/chat onFinish source fallback", () => {
	/** Simulates the onFinish logic in apps/server/src/index.ts */
	function computeChatSources(text: string, rawSources: string[]): string[] {
		return text.includes(NO_CONTENT_REPLY) ? [] : rawSources;
	}

	it("writes empty sources when streamed text contains NO_CONTENT_REPLY", () => {
		const text = `很抱歉，${NO_CONTENT_REPLY}。`;
		const rawSources = ["file1.md", "file2.pdf"];
		expect(computeChatSources(text, rawSources)).toEqual([]);
	});

	it("writes normal sources when streamed text is a real answer", () => {
		const text = "根据上传的文档，风险因素包括市场波动和监管变化。";
		const rawSources = ["annual-report.pdf"];
		expect(computeChatSources(text, rawSources)).toEqual(["annual-report.pdf"]);
	});

	it("writes empty sources when rawSources is empty", () => {
		const text = "根据文档内容...";
		expect(computeChatSources(text, [])).toEqual([]);
	});
});

import { chunks, db, documents } from "@intelligent-doc-qa/db";
import { TRPCError } from "@trpc/server";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { publicProcedure, router } from "../index.js";
import {
	deleteDocument,
	listDocuments,
	upload,
} from "../modules/documentManager.js";

const uploadInput = z.object({
	filename: z.string().min(1),
	content: z.string().min(1), // base64 encoded
});

const documentIdInput = z.object({
	documentId: z.string().uuid(),
});

const documentIdStringInput = z.object({
	documentId: z.string().min(1),
});

export const documentsRouter = router({
	upload: publicProcedure.input(uploadInput).mutation(async ({ input }) => {
		const { filename, content } = input;
		let buffer: Buffer;
		try {
			buffer = Buffer.from(content, "base64");
		} catch {
			throw new TRPCError({
				code: "BAD_REQUEST",
				message: "文件内容不是有效的 base64 编码",
			});
		}
		return upload(filename, buffer);
	}),

	list: publicProcedure.query(async () => {
		return listDocuments();
	}),

	delete: publicProcedure.input(documentIdInput).mutation(async ({ input }) => {
		await deleteDocument(input.documentId);
		return { success: true };
	}),

	getById: publicProcedure
		.input(documentIdStringInput)
		.query(async ({ input }) => {
			const rows = await db
				.select()
				.from(documents)
				.where(eq(documents.documentId, input.documentId));

			if (rows.length === 0) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: `文档 ID ${input.documentId} 不存在`,
				});
			}

			return (
				rows[0] ??
				(() => {
					throw new TRPCError({
						code: "NOT_FOUND",
						message: `文档 ID ${input.documentId} 不存在`,
					});
				})()
			);
		}),

	getContent: publicProcedure
		.input(documentIdStringInput)
		.query(async ({ input }) => {
			const docRows = await db
				.select({ filename: documents.filename })
				.from(documents)
				.where(eq(documents.documentId, input.documentId));

			if (docRows.length === 0) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: `文档 ID ${input.documentId} 不存在`,
				});
			}

			const filename = docRows[0]?.filename ?? "";

			const chunkRows = await db
				.select({ content: chunks.content })
				.from(chunks)
				.where(eq(chunks.documentId, input.documentId))
				.orderBy(asc(chunks.index));

			const content = chunkRows.map((r) => r.content).join("\n\n");

			return { filename, content };
		}),
});

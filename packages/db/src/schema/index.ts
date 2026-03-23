import { index, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { vector } from "drizzle-orm/pg-core";

export const documents = pgTable("documents", {
  documentId: text("document_id").primaryKey(),
  filename: text("filename").notNull(),
  uploadTime: timestamp("upload_time").notNull(),
  fileSize: integer("file_size").notNull(),
  docType: text("doc_type").notNull(),
  chunkCount: integer("chunk_count").notNull(),
  storageKey: text("storage_key").notNull(),
});

export const chunks = pgTable(
  "chunks",
  {
    chunkId: text("chunk_id").primaryKey(),
    documentId: text("document_id")
      .notNull()
      .references(() => documents.documentId, { onDelete: "cascade" }),
    content: text("content").notNull(),
    index: integer("index").notNull(),
    embedding: vector("embedding", { dimensions: 1536 }),
  },
  (table) => ({
    embeddingIdx: index("chunks_embedding_idx").using(
      "hnsw",
      table.embedding.op("vector_cosine_ops"),
    ),
  }),
);

export const sessions = pgTable("sessions", {
  sessionId: text("session_id").primaryKey(),
  createdAt: timestamp("created_at").notNull(),
});

export const turns = pgTable("turns", {
  turnId: text("turn_id").primaryKey(),
  sessionId: text("session_id")
    .notNull()
    .references(() => sessions.sessionId, { onDelete: "cascade" }),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  sources: text("sources").notNull(), // JSON 数组
  timestamp: timestamp("timestamp").notNull(),
  turnIndex: integer("turn_index").notNull(),
});

export const config = pgTable("config", {
  key: text("key").primaryKey(),
  value: text("value").notNull(), // JSON，API Key 字段 AES-256-GCM 加密
});

import { randomUUID } from 'crypto';
import { TRPCError } from '@trpc/server';
import { eq } from 'drizzle-orm';
import OpenAI from 'openai';
import { db } from '@intelligent-doc-qa/db';
import { chunks, documents } from '@intelligent-doc-qa/db';
import { env } from '@intelligent-doc-qa/env/server';
import { BUCKET_NAME, ensureBucket, minioClient } from '../lib/minio.js';
import { getActiveProvider } from './configManager.js';
import { parse, type DocType } from './parser.js';

export interface DocumentMeta {
  documentId: string;
  filename: string;
  uploadTime: Date;
  fileSize: number;
  docType: DocType;
  chunkCount: number;
  storageKey: string;
}

const SUPPORTED_EXTENSIONS: Record<string, DocType> = {
  '.txt': 'txt',
  '.md': 'markdown',
  '.pdf': 'pdf',
  '.docx': 'word',
};

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
const EMBEDDING_BATCH_SIZE = 100;

function getDocType(filename: string): DocType {
  const ext = filename.slice(filename.lastIndexOf('.')).toLowerCase();
  const docType = SUPPORTED_EXTENSIONS[ext];
  if (!docType) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: '不支持的文件格式，支持的格式：.txt, .md, .pdf, .docx',
    });
  }
  return docType;
}

async function generateEmbeddings(texts: string[]): Promise<number[][] | null> {
  let apiKey: string | undefined;
  let baseURL: string | undefined;

  try {
    const providerConfig = await getActiveProvider();
    apiKey = providerConfig.apiKey;
    if (providerConfig.providerType === 'compatible') {
      baseURL = providerConfig.apiBase || undefined;
    }
    // deepseek/claude don't support embeddings, fall back to env var
    if (providerConfig.providerType === 'deepseek' || providerConfig.providerType === 'claude') {
      apiKey = env.OPENAI_API_KEY;
      baseURL = undefined;
    }
  } catch {
    apiKey = env.OPENAI_API_KEY;
    baseURL = undefined;
  }

  if (!apiKey) {
    return null;
  }

  const client = new OpenAI({ apiKey, baseURL });
  const results: number[][] = [];

  for (let i = 0; i < texts.length; i += EMBEDDING_BATCH_SIZE) {
    const batch = texts.slice(i, i + EMBEDDING_BATCH_SIZE);
    const response = await client.embeddings.create({
      model: 'text-embedding-3-small',
      input: batch,
    });
    for (const item of response.data) {
      results.push(item.embedding);
    }
  }

  return results;
}

export async function upload(
  filename: string,
  content: Buffer,
): Promise<DocumentMeta> {
  if (content.length > MAX_FILE_SIZE) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: '文件大小超过 50MB 限制',
    });
  }

  const docType = getDocType(filename);
  const documentId = randomUUID();
  const storageKey = `documents/${documentId}/${filename}`;
  const uploadTime = new Date();
  const fileSize = content.length;

  // Upload raw file to MinIO
  await ensureBucket();
  await minioClient.putObject(BUCKET_NAME, storageKey, content, fileSize);

  // Parse content into chunks
  const textContent = content.toString('utf-8');
  const parsedChunks = parse(textContent, docType, documentId);

  // Generate embeddings
  const embeddings = await generateEmbeddings(
    parsedChunks.map((c) => c.content),
  );

  // Write metadata and chunks in a transaction
  try {
    await db.transaction(async (tx) => {
      await tx.insert(documents).values({
        documentId,
        filename,
        uploadTime,
        fileSize,
        docType,
        chunkCount: parsedChunks.length,
        storageKey,
      });

      if (parsedChunks.length > 0 && embeddings) {
        await tx.insert(chunks).values(
          parsedChunks.map((chunk, i) => ({
            chunkId: chunk.chunkId,
            documentId,
            content: chunk.content,
            index: chunk.index,
            embedding: embeddings[i] ?? [],
          })),
        );
      }
    });
  } catch (err) {
    // Rollback MinIO upload on DB failure
    await minioClient.removeObject(BUCKET_NAME, storageKey).catch(() => {});
    throw err;
  }

  return {
    documentId,
    filename,
    uploadTime,
    fileSize,
    docType,
    chunkCount: parsedChunks.length,
    storageKey,
  };
}

export async function listDocuments(): Promise<DocumentMeta[]> {
  const rows = await db.select().from(documents);
  return rows.map((row) => ({
    documentId: row.documentId,
    filename: row.filename,
    uploadTime: row.uploadTime,
    fileSize: row.fileSize,
    docType: row.docType as DocType,
    chunkCount: row.chunkCount,
    storageKey: row.storageKey,
  }));
}

export async function deleteDocument(documentId: string): Promise<void> {
  const existing = await db
    .select({ storageKey: documents.storageKey })
    .from(documents)
    .where(eq(documents.documentId, documentId));

  if (existing.length === 0) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: `文档 ID ${documentId} 不存在`,
    });
  }

  const { storageKey } = existing[0]!;

  await db.transaction(async (tx) => {
    // chunks are cascade-deleted via FK, but explicit delete is fine too
    await tx.delete(chunks).where(eq(chunks.documentId, documentId));
    await tx.delete(documents).where(eq(documents.documentId, documentId));
  });

  // Remove from MinIO after DB transaction succeeds
  await minioClient.removeObject(BUCKET_NAME, storageKey).catch(() => {});
}

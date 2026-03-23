import { randomUUID } from 'crypto';

export type DocType = 'txt' | 'markdown' | 'pdf' | 'word';

export interface Chunk {
  chunkId: string;
  documentId: string;
  content: string;
  index: number;
  embedding: number[];
}

const CHUNK_SIZE = 1000;
const OVERLAP = 100;

/**
 * Split content into chunks using a sliding window approach.
 * For markdown, prefer splitting at paragraph boundaries (\n\n).
 */
export function parse(content: string, docType: DocType, documentId = ''): Chunk[] {
  if (!content || content.length === 0) {
    return [];
  }

  let segments: string[];

  if (docType === 'markdown') {
    segments = splitMarkdown(content);
  } else {
    segments = splitByWindow(content);
  }

  return segments.map((seg, i) => ({
    chunkId: randomUUID(),
    documentId,
    content: seg,
    index: i,
    embedding: [],
  }));
}

/**
 * Sliding window split for plain text.
 */
function splitByWindow(content: string): string[] {
  if (content.length <= CHUNK_SIZE) {
    return [content];
  }

  const chunks: string[] = [];
  let start = 0;

  while (start < content.length) {
    const end = Math.min(start + CHUNK_SIZE, content.length);
    chunks.push(content.slice(start, end));
    if (end === content.length) break;
    start = end - OVERLAP;
  }

  return chunks;
}

/**
 * Markdown-aware split: prefer paragraph boundaries (\n\n),
 * fall back to sliding window if a paragraph exceeds CHUNK_SIZE.
 */
function splitMarkdown(content: string): string[] {
  const paragraphs = content.split(/\n\n+/);
  const chunks: string[] = [];
  let current = '';

  for (const para of paragraphs) {
    const separator = current.length > 0 ? '\n\n' : '';
    const candidate = current + separator + para;

    if (candidate.length <= CHUNK_SIZE) {
      current = candidate;
    } else {
      // Flush current buffer
      if (current.length > 0) {
        chunks.push(current);
        // Start new chunk with overlap from end of previous chunk
        const overlap = current.slice(-OVERLAP);
        current = overlap + (overlap.length > 0 ? '\n\n' : '') + para;
        // If the new current still exceeds CHUNK_SIZE, split it further
        if (current.length > CHUNK_SIZE) {
          const subChunks = splitByWindow(current);
          // Push all but the last as complete chunks
          for (let i = 0; i < subChunks.length - 1; i++) {
            chunks.push(subChunks[i]!);
          }
          current = subChunks[subChunks.length - 1]!;
        }
      } else {
        // Single paragraph exceeds CHUNK_SIZE — split by window
        const subChunks = splitByWindow(para);
        for (let i = 0; i < subChunks.length - 1; i++) {
          chunks.push(subChunks[i]!);
        }
        current = subChunks[subChunks.length - 1]!;
      }
    }
  }

  if (current.length > 0) {
    chunks.push(current);
  }

  return chunks;
}

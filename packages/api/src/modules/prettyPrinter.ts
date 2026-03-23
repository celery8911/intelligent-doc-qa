import type { Chunk } from './parser.js';

/**
 * Reconstruct the original text from a Chunk array.
 * Sorts by index, then concatenates content.
 * For overlapping chunks, the overlap is already embedded in the content,
 * so we just join them directly (the caller is responsible for deduplication
 * if needed; here we faithfully restore the stored chunks).
 */
export function prettyPrint(chunks: Chunk[]): string {
  if (chunks.length === 0) return '';

  const sorted = [...chunks].sort((a, b) => a.index - b.index);
  return sorted.map((c) => c.content).join('');
}

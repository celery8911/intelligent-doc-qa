// Feature: intelligent-doc-qa
import { describe, it } from 'vitest';
import * as fc from 'fast-check';
import { parse } from '@intelligent-doc-qa/api/modules/parser';

const CHUNK_SIZE = 1000;
const OVERLAP = 100;

describe('Parser property tests', () => {
  // Property 1: 文档解析产生非空 Chunk 集合
  // Validates: Requirements 1.1
  it('Property 1: parse produces non-empty chunks for any non-empty content', () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1 }), (content) => {
        const chunks = parse(content, 'txt', 'doc-1');
        return chunks.length > 0 && chunks.every((c) => c.content.length > 0);
      }),
      { numRuns: 100 },
    );
  });

  // Property 2: Chunk 长度不变量
  // Validates: Requirements 1.5
  it('Property 2: all chunks have length ≤ 1000', () => {
    fc.assert(
      fc.property(fc.string({ minLength: 100 }), (content) => {
        const chunks = parse(content, 'txt', 'doc-2');
        return chunks.every((c) => c.content.length <= CHUNK_SIZE);
      }),
      { numRuns: 100 },
    );
  });

  it('Property 2: adjacent chunks share 100-char overlap when document is long enough', () => {
    fc.assert(
      fc.property(
        // Generate content long enough to produce at least 2 chunks
        fc.string({ minLength: CHUNK_SIZE + OVERLAP + 1, maxLength: 5000 }),
        (content) => {
          const chunks = parse(content, 'txt', 'doc-3');
          if (chunks.length < 2) return true; // not enough chunks to check overlap

          for (let i = 0; i < chunks.length - 1; i++) {
            const tail = chunks[i].content.slice(-OVERLAP);
            const head = chunks[i + 1].content.slice(0, OVERLAP);
            if (tail !== head) return false;
          }
          return true;
        },
      ),
      { numRuns: 100 },
    );
  });
});

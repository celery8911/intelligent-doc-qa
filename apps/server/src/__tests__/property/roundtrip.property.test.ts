// Feature: intelligent-doc-qa, Property 3: 解析往返属性
// Validates: Requirements 1.6, 1.7
import { describe, it } from 'vitest';
import * as fc from 'fast-check';
import { parse } from '@intelligent-doc-qa/api/modules/parser';
import { prettyPrint } from '@intelligent-doc-qa/api/modules/prettyPrinter';

function normalise(s: string): string {
  return s.replace(/\s+/g, ' ').trim();
}

function chunksEquivalent(a: ReturnType<typeof parse>, b: ReturnType<typeof parse>): boolean {
  if (a.length !== b.length) return false;
  return a.every((chunk, i) => normalise(chunk.content) === normalise(b[i]!.content));
}

describe('Parser + PrettyPrinter roundtrip property tests', () => {
  // Property 3: parse(prettyPrint(parse(doc))) ≡ parse(doc)
  it('Property 3: parse roundtrip is idempotent (ignoring whitespace)', () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1 }), (content) => {
        const first = parse(content, 'txt', 'doc-rt');
        const restored = prettyPrint(first);
        const second = parse(restored, 'txt', 'doc-rt');
        return chunksEquivalent(first, second);
      }),
      { numRuns: 100 },
    );
  });
});
